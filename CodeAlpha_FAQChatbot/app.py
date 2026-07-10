"""
app.py
------
Flask application entry point for the CodeAlpha FAQ Chatbot.

Routes:
    GET  /       -> Renders the chatbot landing/chat page
    POST /chat   -> Accepts a user message (JSON) and returns the chatbot's
                     best-matching answer (JSON) using the FAQChatbot NLP engine
"""

from flask import Flask, render_template, request, jsonify
from chatbot import FAQChatbot

app = Flask(__name__)

# Instantiate the chatbot once at startup so the FAQ dataset and TF-IDF
# vectorizer are only built a single time, not on every request.
bot = FAQChatbot(csv_path="faq.csv")


@app.route("/")
def index():
    """Render the main chatbot interface."""
    sample_questions = bot.get_sample_questions(8)
    return render_template("index.html", sample_questions=sample_questions)


@app.route("/chat", methods=["POST"])
def chat():
    """
    Receive a user's message, run it through the NLP matching pipeline,
    and return the best FAQ answer as JSON.
    """
    data = request.get_json(silent=True) or {}
    user_message = data.get("message", "").strip()

    if not user_message:
        return jsonify({
            "answer": "Please type a question so I can help you.",
            "matched_question": None,
            "confidence": 0.0,
            "matched": False,
        }), 400

    result = bot.get_response(user_message)
    return jsonify(result)


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
