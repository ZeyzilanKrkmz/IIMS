"""Turkish folding and tokenisation used by retrieval and the scope check."""

import unittest

from app.modules.assistant.application.text import STEM_LENGTH, fold, fold_words, tokenize


class TextTest(unittest.TestCase):
    def test_fold_handles_turkish_dotted_and_dotless_i(self) -> None:
        self.assertEqual(fold("İSTANBUL ışık ÇĞÖŞÜ"), "istanbul isik cgosu")

    def test_fold_words_keeps_words_and_digits_only(self) -> None:
        self.assertEqual(fold_words("Telefon, no: 5!"), ("telefon", "no", "5"))

    def test_tokenize_stems_and_drops_stopwords(self) -> None:
        tokens = tokenize("Telefon numarası nasıl yazılmalı?")
        self.assertIn("telef", tokens)
        self.assertIn("numar", tokens)
        self.assertNotIn("nasil", tokens)

    def test_tokenize_of_punctuation_and_emoji_is_empty(self) -> None:
        self.assertEqual(tokenize("???!! \U0001f600"), ())

    def test_stopwords_are_dropped(self) -> None:
        for word in ("mi", "mu", "ne", "nedir", "nasil", "icin", "bir", "ve", "ile", "de", "da"):
            self.assertEqual(tokenize(word), (), word)
        for word in ("bu", "su", "o", "midir", "mudur"):
            self.assertEqual(tokenize(word), (), word)

    def test_long_tokens_are_cut_to_stem_length_digits_stay_whole(self) -> None:
        self.assertEqual(STEM_LENGTH, 5)
        self.assertEqual(tokenize("yazilmali"), ("yazil",))
        self.assertEqual(tokenize("202313709045"), ("202313709045",))


if __name__ == "__main__":
    unittest.main()
