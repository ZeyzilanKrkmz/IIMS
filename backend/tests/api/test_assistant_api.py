"""HTTP contract tests for POST /api/v1/assistant/query (ADR-0007)."""

from __future__ import annotations

import logging
import os
import unittest
from unittest import mock

from demo_corpus import DEMO_CHUNKS, DEMO_CORPUS_NAME
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import create_app
from app.modules.assistant.adapters.bm25_retriever import Bm25Retriever
from app.modules.assistant.adapters.mock_generator import MockExtractiveGenerator
from app.modules.assistant.application.service import DISCLAIMER, AssistantService

URL = "/api/v1/assistant/query"
STUDENT = {"X-Demo-Actor": "stu-1:STUDENT"}
ADMIN = {"X-Demo-Actor": "admin-1:SYSTEM_ADMIN"}


def _service() -> AssistantService:
    return AssistantService(Bm25Retriever(DEMO_CHUNKS), MockExtractiveGenerator(), DEMO_CORPUS_NAME)


class _Capture(logging.Handler):
    def __init__(self) -> None:
        super().__init__(logging.DEBUG)
        self.messages: list[str] = []

    def emit(self, record: logging.LogRecord) -> None:
        self.messages.append(record.getMessage())


class AssistantApiTest(unittest.TestCase):
    def setUp(self) -> None:
        self.client = TestClient(create_app(assistant_service=_service()))

    def _ask(self, question: str, headers: dict[str, str] | None = STUDENT):
        return self.client.post(URL, json={"question": question}, headers=headers or {})

    def test_missing_actor_is_401_even_for_an_invalid_body(self) -> None:
        response = self.client.post(URL, json={"question": ""})
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json()["detail"]["reason_code"], "AUTH_REQUIRED")

    def test_known_question_returns_a_sourced_answer(self) -> None:
        response = self._ask("Telefon numarası nasıl yazılmalı?")
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertFalse(body["refused"])
        self.assertIsNone(body["refusal_reason"])
        self.assertEqual(body["sources"], [{"id": "demo-telefon", "label": "DEMO, parça 1"}])
        self.assertEqual(body["generator"], "MOCK_EXTRACTIVE")
        self.assertEqual(body["corpus"], DEMO_CORPUS_NAME)
        self.assertEqual(body["disclaimer"], DISCLAIMER)
        self.assertLessEqual(len(body["answer"]), 600)

    def test_unknown_question_is_a_no_source_refusal(self) -> None:
        body = self._ask("bugün hava nasıl").json()
        self.assertTrue(body["refused"])
        self.assertEqual(body["refusal_reason"], "NO_SOURCE")
        self.assertEqual(body["sources"], [])
        self.assertEqual(body["disclaimer"], DISCLAIMER)

    def test_personal_question_is_an_out_of_scope_refusal(self) -> None:
        body = self._ask("Başvurum ne durumda?").json()
        self.assertTrue(body["refused"])
        self.assertEqual(body["refusal_reason"], "OUT_OF_SCOPE")

    def test_any_role_may_ask_including_system_admin(self) -> None:
        self.assertEqual(self._ask("Telefon numarası nasıl yazılmalı?", ADMIN).status_code, 200)

    def test_invalid_questions_are_422(self) -> None:
        for question in ("", "   ", "a" * 501):
            self.assertEqual(self._ask(question).status_code, 422, repr(question[:10]))

    def test_exactly_500_characters_is_accepted(self) -> None:
        response = self._ask("a" * 500)
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["refused"])

    def test_question_is_neither_logged_nor_echoed(self) -> None:
        sentinel = "ZZ-BENZERSIZ-ISARETCI-91"
        capture, root = _Capture(), logging.getLogger()
        old_level = root.level
        root.addHandler(capture)
        root.setLevel(logging.DEBUG)
        try:
            response = self._ask(f"telefon {sentinel}")
        finally:
            root.removeHandler(capture)
            root.setLevel(old_level)
        self.assertEqual(response.status_code, 200)
        self.assertNotIn(sentinel, response.text)
        self.assertFalse([m for m in capture.messages if sentinel in m])


class AssistantUnavailableTest(unittest.TestCase):
    def setUp(self) -> None:
        get_settings.cache_clear()
        self.addCleanup(get_settings.cache_clear)

    def _client(self) -> TestClient:
        with mock.patch.dict(os.environ):
            os.environ.pop("IIMS_ASSISTANT_CORPUS_PATH", None)
            get_settings.cache_clear()
            return TestClient(create_app())

    def test_no_corpus_is_503_for_an_authenticated_caller(self) -> None:
        response = self._client().post(URL, json={"question": "telefon"}, headers=STUDENT)
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["detail"]["reason_code"], "corpus_unavailable")

    def test_no_corpus_is_503_before_body_validation(self) -> None:
        response = self._client().post(URL, json={"question": ""}, headers=STUDENT)
        self.assertEqual(response.status_code, 503)

    def test_unauthenticated_caller_gets_401_before_503(self) -> None:
        response = self._client().post(URL, json={"question": "telefon"})
        self.assertEqual(response.status_code, 401)


if __name__ == "__main__":
    unittest.main()
