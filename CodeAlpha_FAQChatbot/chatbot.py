"""
chatbot.py
-----------
Core NLP engine for the CodeAlpha FAQ Chatbot.

Responsibilities:
    * Load the FAQ dataset (faq.csv)
    * Preprocess text (lowercase, remove punctuation, tokenize, remove stopwords)
    * Vectorize questions using TF-IDF
    * Match a user's question to the closest FAQ entry using Cosine Similarity
    * Return the best matching answer along with a confidence score
"""

import os
import string
import pandas as pd
import nltk
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# --------------------------------------------------------------------------
# NLTK setup
# --------------------------------------------------------------------------
# Download the required NLTK resources quietly if they are not already present.
# This makes the project runnable immediately after `pip install -r requirements.txt`
# without requiring a manual nltk.download() step.
REQUIRED_NLTK_RESOURCES = {
    "punkt": "tokenizers/punkt",
    "punkt_tab": "tokenizers/punkt_tab",
    "stopwords": "corpora/stopwords",
}

for resource_name, resource_path in REQUIRED_NLTK_RESOURCES.items():
    try:
        nltk.data.find(resource_path)
    except Exception:
        # Covers LookupError (resource missing) as well as the OSError /
        # version-mismatch quirks some NLTK releases raise when probing for
        # optional resources like punkt_tab. Either way we attempt a download
        # and otherwise fall back gracefully to the simple .split() tokenizer
        # inside preprocess().
        try:
            nltk.download(resource_name, quiet=True)
        except Exception:
            pass

STOPWORDS = set(stopwords.words("english"))

# Minimum cosine similarity score required to trust a match.
# Anything below this threshold is treated as "no confident answer found".
SIMILARITY_THRESHOLD = 0.25


class FAQChatbot:
    """Encapsulates the FAQ dataset, TF-IDF vectorizer, and matching logic."""

    def __init__(self, csv_path="faq.csv"):
        self.csv_path = csv_path
        self.questions = []
        self.answers = []
        self.vectorizer = None
        self.question_vectors = None
        self._load_data()
        self._build_vectorizer()

    # ----------------------------------------------------------------
    # Data loading
    # ----------------------------------------------------------------
    def _load_data(self):
        """Load FAQ questions and answers from the CSV dataset."""
        if not os.path.exists(self.csv_path):
            raise FileNotFoundError(f"FAQ dataset not found at: {self.csv_path}")

        df = pd.read_csv(self.csv_path)
        df = df.dropna(subset=["question", "answer"])

        self.questions = df["question"].astype(str).tolist()
        self.answers = df["answer"].astype(str).tolist()

    # ----------------------------------------------------------------
    # Preprocessing
    # ----------------------------------------------------------------
    def preprocess(self, text):
        """
        Clean and normalize input text:
            1. Lowercase
            2. Remove punctuation
            3. Tokenize
            4. Remove English stopwords
        Returns a single cleaned string ready for TF-IDF vectorization.
        """
        text = text.lower()
        text = text.translate(str.maketrans("", "", string.punctuation))

        try:
            tokens = word_tokenize(text)
        except Exception:
            # Fallback simple tokenizer in case NLTK punkt/punkt_tab data is
            # unavailable or incompatible with the installed NLTK version.
            tokens = text.split()

        filtered_tokens = [word for word in tokens if word not in STOPWORDS and word.strip()]
        return " ".join(filtered_tokens)

    # ----------------------------------------------------------------
    # Vectorization
    # ----------------------------------------------------------------
    def _build_vectorizer(self):
        """Fit a TF-IDF vectorizer on the preprocessed FAQ questions."""
        processed_questions = [self.preprocess(q) for q in self.questions]
        self.vectorizer = TfidfVectorizer()
        self.question_vectors = self.vectorizer.fit_transform(processed_questions)

    # ----------------------------------------------------------------
    # Matching
    # ----------------------------------------------------------------
    def get_response(self, user_input):
        """
        Compare the user's input against all FAQ questions using cosine
        similarity on TF-IDF vectors, and return the best matching answer.

        Returns a dict:
            {
                "answer": str,
                "matched_question": str or None,
                "confidence": float (0-100),
                "matched": bool
            }
        """
        if not user_input or not user_input.strip():
            return {
                "answer": "Please type a question so I can help you.",
                "matched_question": None,
                "confidence": 0.0,
                "matched": False,
            }

        cleaned_input = self.preprocess(user_input)

        if not cleaned_input:
            return {
                "answer": "Sorry, I couldn't find a matching answer. Please try asking in a different way.",
                "matched_question": None,
                "confidence": 0.0,
                "matched": False,
            }

        input_vector = self.vectorizer.transform([cleaned_input])
        similarities = cosine_similarity(input_vector, self.question_vectors).flatten()

        best_index = similarities.argmax()
        best_score = float(similarities[best_index])

        if best_score < SIMILARITY_THRESHOLD:
            return {
                "answer": "Sorry, I couldn't find a matching answer. Please try asking in a different way.",
                "matched_question": None,
                "confidence": round(best_score * 100, 1),
                "matched": False,
            }

        return {
            "answer": self.answers[best_index],
            "matched_question": self.questions[best_index],
            "confidence": round(best_score * 100, 1),
            "matched": True,
        }

    # ----------------------------------------------------------------
    # Utility
    # ----------------------------------------------------------------
    def get_sample_questions(self, n=8):
        """Return a small sample of FAQ questions, useful for a UI sidebar."""
        return self.questions[:n]
