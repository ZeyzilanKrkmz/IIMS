"""Out-of-scope (personal application/document) heuristic, ADR-0007 rule 4."""

import unittest

from app.modules.assistant.application.scope import is_out_of_scope


class ScopeTest(unittest.TestCase):
    def test_personal_questions_are_out_of_scope(self) -> None:
        for question in (
            "Başvurum ne durumda?",
            "basvurum ne durumda",
            "Belgemi yükledim, geçer mi?",
            "Benim başvurumun durumu",
            "TC kimlik numaram doğru mu?",
            "Formumu gönderdim",
        ):
            self.assertTrue(is_out_of_scope(question), question)

    def test_general_rule_questions_are_in_scope(self) -> None:
        for question in (
            "Telefon numarası nasıl yazılmalı?",
            "Başvuru ne zaman yapılır?",
            "Belge türü nedir?",
            "Belgeler nelerdir?",
            "Öğrenci numarası kaç haneli?",
        ):
            self.assertFalse(is_out_of_scope(question), question)


if __name__ == "__main__":
    unittest.main()
