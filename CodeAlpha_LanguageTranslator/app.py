"""
CodeAlpha Language Translator
------------------------------
A Flask backend that powers a Google-Translate-style web app.

Routes
------
GET  /            -> Renders the main UI (index.html)
POST /translate    -> Accepts JSON {text, source, target} and returns translated text + detected language
POST /speak         -> Accepts JSON {text, lang} and returns an MP3 audio file (gTTS)

Author: CodeAlpha Internship Project
"""

import os
import uuid
import traceback

from flask import Flask, render_template, request, jsonify, send_from_directory

from deep_translator import GoogleTranslator
from langdetect import detect, DetectorFactory, LangDetectException
from gtts import gTTS

# Make langdetect deterministic across runs
DetectorFactory.seed = 0

# ---------------------------------------------------------------------------
# App configuration
# ---------------------------------------------------------------------------
BASE_DIR = os.path.abspath(os.path.dirname(__file__))
AUDIO_DIR = os.path.join(BASE_DIR, "audio")
os.makedirs(AUDIO_DIR, exist_ok=True)

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 1 * 1024 * 1024  # 1 MB max request size

MAX_CHARACTERS = 5000

# ---------------------------------------------------------------------------
# Supported languages
# Maps a language code (used by deep_translator / gTTS) to a display name.
# These also drive the dropdowns rendered in index.html.
# ---------------------------------------------------------------------------
LANGUAGES = {
    "auto": "Auto Detect",
    "en": "English",
    "ta": "Tamil",
    "hi": "Hindi",
    "te": "Telugu",
    "ml": "Malayalam",
    "kn": "Kannada",
    "fr": "French",
    "de": "German",
    "es": "Spanish",
    "ja": "Japanese",
    "ko": "Korean",
    "zh-CN": "Chinese",
    "ar": "Arabic",
}

# gTTS uses slightly different codes for some languages than deep_translator.
# This maps our LANGUAGES codes -> gTTS-compatible codes.
GTTS_LANG_MAP = {
    "zh-CN": "zh-CN",
    "auto": "en",  # gTTS cannot speak "auto"; fall back to English if unknown
}

# Flag emoji per language, used purely for a nicer UI (also duplicated in JS,
# kept here in case a future endpoint wants to serve it server-side).
LANGUAGE_FLAGS = {
    "auto": "🌐",
    "en": "🇬🇧",
    "ta": "🇮🇳",
    "hi": "🇮🇳",
    "te": "🇮🇳",
    "ml": "🇮🇳",
    "kn": "🇮🇳",
    "fr": "🇫🇷",
    "de": "🇩🇪",
    "es": "🇪🇸",
    "ja": "🇯🇵",
    "ko": "🇰🇷",
    "zh-CN": "🇨🇳",
    "ar": "🇸🇦",
}


def gtts_code_for(lang_code: str) -> str:
    """Translate our internal language code into a gTTS-friendly code."""
    return GTTS_LANG_MAP.get(lang_code, lang_code)


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.route("/")
def index():
    """Render the main translator page."""
    return render_template(
        "index.html",
        languages=LANGUAGES,
        flags=LANGUAGE_FLAGS,
        max_characters=MAX_CHARACTERS,
    )


@app.route("/translate", methods=["POST"])
def translate():
    """
    Translate text from a source language to a target language.

    Expected JSON body:
        {
            "text": "Hello world",
            "source": "auto" | "en" | ...,
            "target": "ta" | "hi" | ...
        }

    Returns JSON:
        {
            "success": true,
            "translated_text": "...",
            "detected_language": "en",
            "detected_language_name": "English"
        }
    """
    try:
        data = request.get_json(silent=True) or {}
        text = (data.get("text") or "").strip()
        source = data.get("source", "auto")
        target = data.get("target", "en")

        # ---- Validation -------------------------------------------------
        if not text:
            return jsonify(success=False, error="Please enter some text to translate."), 400

        if len(text) > MAX_CHARACTERS:
            return jsonify(
                success=False,
                error=f"Text exceeds the maximum of {MAX_CHARACTERS} characters."
            ), 400

        if target not in LANGUAGES or target == "auto":
            return jsonify(success=False, error="Unsupported target language."), 400

        if source != "auto" and source not in LANGUAGES:
            return jsonify(success=False, error="Unsupported source language."), 400

        if source == target and source != "auto":
            # Nothing to translate, echo back the text.
            return jsonify(
                success=True,
                translated_text=text,
                detected_language=source,
                detected_language_name=LANGUAGES.get(source, source),
            )

        # ---- Language detection (only needed when source == "auto") ----
        detected_code = source
        if source == "auto":
            try:
                detected_code = detect(text)
                # langdetect returns "zh-cn"/"zh-tw" lowercase; normalize
                if detected_code.lower().startswith("zh"):
                    detected_code = "zh-CN"
            except LangDetectException:
                detected_code = "en"

        # ---- Translation --------------------------------------------------
        translator = GoogleTranslator(source=source, target=target)
        translated_text = translator.translate(text)

        detected_name = LANGUAGES.get(detected_code, detected_code)

        return jsonify(
            success=True,
            translated_text=translated_text,
            detected_language=detected_code,
            detected_language_name=detected_name,
        )

    except Exception as exc:  # noqa: BLE001
        # Log full traceback server-side, but return a friendly message.
        traceback.print_exc()
        return jsonify(
            success=False,
            error="Something went wrong while translating. Please try again."
        ), 500


@app.route("/speak", methods=["POST"])
def speak():
    """
    Generate speech audio (MP3) for the given text using gTTS.

    Expected JSON body:
        { "text": "Hello", "lang": "en" }

    Returns:
        The generated MP3 file as a downloadable/streamable response.
    """
    try:
        data = request.get_json(silent=True) or {}
        text = (data.get("text") or "").strip()
        lang = data.get("lang", "en")

        if not text:
            return jsonify(success=False, error="No text provided for speech."), 400

        if len(text) > MAX_CHARACTERS:
            return jsonify(success=False, error="Text is too long for speech generation."), 400

        speech_lang = gtts_code_for(lang)

        filename = f"speech_{uuid.uuid4().hex}.mp3"
        filepath = os.path.join(AUDIO_DIR, filename)

        try:
            tts = gTTS(text=text, lang=speech_lang)
        except ValueError:
            # Unsupported language for gTTS -> fall back to English
            tts = gTTS(text=text, lang="en")

        tts.save(filepath)

        return send_from_directory(AUDIO_DIR, filename, mimetype="audio/mpeg")

    except Exception as exc:  # noqa: BLE001
        traceback.print_exc()
        return jsonify(
            success=False,
            error="Could not generate speech right now. Please try again."
        ), 500


@app.errorhandler(404)
def not_found(_):
    return jsonify(success=False, error="Route not found."), 404


@app.errorhandler(500)
def server_error(_):
    return jsonify(success=False, error="Internal server error."), 500


if __name__ == "__main__":
    # debug=True is convenient during development; set to False in production.
    app.run(debug=True, host="0.0.0.0", port=5000)
