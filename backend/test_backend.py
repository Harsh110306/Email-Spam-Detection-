import os
import unittest
from backend.predict import SpamPredictor

class TestSpamPredictor(unittest.TestCase):
    def setUp(self):
        self.predictor = SpamPredictor()

    def test_ham_prediction(self):
        result = self.predictor.predict("Hey, what are you doing tonight? Let's catch up.")
        self.assertEqual(result["prediction"], "Ham")
        self.assertGreater(result["ham_probability"], 50.0)

    def test_spam_prediction(self):
        result = self.predictor.predict("WINNER! You won a brand new free car! Call now 08000930705.")
        self.assertEqual(result["prediction"], "Spam")
        self.assertGreater(result["spam_probability"], 50.0)

    def test_empty_string(self):
        with self.assertRaises(ValueError):
            self.predictor.predict("")

    def test_spaces(self):
        with self.assertRaises(ValueError):
            self.predictor.predict("     ")

if __name__ == "__main__":
    unittest.main()
