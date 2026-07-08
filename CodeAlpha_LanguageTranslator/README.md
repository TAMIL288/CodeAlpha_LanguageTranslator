# 🌐 CodeAlpha Language Translator

A modern, full-stack **language translation web application** inspired by Google Translate — built with **Flask**, **vanilla JavaScript**, and a **glassmorphism UI**. Translate text between 13 languages, hear it spoken aloud, and manage your translation history, all in a single responsive page.

> Built as part of the **CodeAlpha Internship Program**.

---

## ✨ Features

### Core
- 🔤 Translate text between **13 languages** (Auto Detect, English, Tamil, Hindi, Telugu, Malayalam, Kannada, French, German, Spanish, Japanese, Korean, Chinese, Arabic)
- 🧠 **Automatic language detection** for the input text
- 🔄 **Swap languages** (and the text) with one click
- 📋 **Copy to clipboard** with a "Copied Successfully!" toast
- 🧹 **Clear** both text boxes instantly
- 📥 **Download translation** as a `.txt` file
- 🔊 **Text-to-speech** playback of the translated text (play / pause / volume / download MP3) powered by **gTTS**
- 🌙 **Dark mode** with preference saved in `localStorage`
- 🔢 Live **character counter** (max 5,000 characters) and translation **statistics** (characters, words, sentences)
- ⏳ Animated **loading spinner** while a translation request is in flight
- 🚫 Friendly **error handling** for empty input, offline connections, and API failures

### Bonus
- 🎙️ **Speech-to-text** input using the browser's Web Speech API
- 🕘 **Recent translation history** (stored locally, last 20 entries)
- ⭐ **Favorite translations** you can revisit any time
- ⌨️ **Keyboard shortcuts**: `Ctrl+Enter` to translate, `Ctrl+Shift+C` to copy
- 📋 **Clipboard paste button**
- 🚩 **Flag icons** next to each language in the dropdowns
- 📶 **Offline detection banner**
- ↕️ **Auto-resizing textarea**
- 💫 **Animated toast notifications** and **button ripple effects**

---

## 🛠️ Technologies Used

| Layer      | Technology                                              |
|------------|----------------------------------------------------------|
| Backend    | Python 3, Flask                                          |
| Translation| [`deep-translator`](https://pypi.org/project/deep-translator/) (Google Translate engine) |
| Speech     | [`gTTS`](https://pypi.org/project/gTTS/) (Google Text-to-Speech) |
| Detection  | [`langdetect`](https://pypi.org/project/langdetect/)     |
| Frontend   | HTML5, CSS3 (Glassmorphism, Flexbox, Grid, animations)   |
| Scripting  | Vanilla JavaScript (Fetch API, no frameworks)             |
| Icons      | Font Awesome                                              |
| Fonts      | Google Fonts (Poppins, Inter)                             |

---

## 📁 Folder Structure

```
CodeAlpha_LanguageTranslator/
│
├── app.py                 # Flask application & API routes
├── requirements.txt        # Python dependencies
├── README.md                # This file
├── .gitignore
│
├── templates/
│   └── index.html          # Main UI template
│
├── static/
│   ├── style.css            # Glassmorphism styling, animations, responsive layout
│   └── script.js             # All frontend logic (Fetch API, no reloads)
│
├── audio/                   # Generated speech (.mp3) files land here at runtime
├── screenshots/             # App screenshots for documentation
└── assets/
    └── logo.svg              # App logo
```

---

## ⚙️ Installation

### 1. Clone or download the project
```bash
git clone https://github.com/your-username/CodeAlpha_LanguageTranslator.git
cd CodeAlpha_LanguageTranslator
```

### 2. Create a virtual environment (recommended)
```bash
python -m venv venv

# Activate it
# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

---

## 📦 Requirements

- Python 3.8+
- An active internet connection (the translation and speech engines call external services)
- A modern browser (Chrome/Edge recommended for the Speech-to-Text bonus feature)

---

## ▶️ How to Run

```bash
python app.py
```

Then open your browser and go to:

```
http://127.0.0.1:5000
```

The app runs in debug mode by default during development. For production, set `debug=False` in `app.py` and serve it behind a proper WSGI server (e.g. Gunicorn).

---

## 🔌 API Endpoints

| Method | Route         | Description                                  |
|--------|---------------|-----------------------------------------------|
| GET    | `/`             | Renders the main translator page              |
| POST   | `/translate`    | Body: `{ text, source, target }` → returns translated text + detected language |
| POST   | `/speak`        | Body: `{ text, lang }` → returns an MP3 audio stream |

---

## 📸 Screenshots

<img width="1917" height="1027" alt="image" src="https://github.com/user-attachments/assets/ebfbc1a5-5ae7-40af-a471-3ad6bc450bb8" />
<img width="1918" height="971" alt="image" src="https://github.com/user-attachments/assets/ae65e464-4c2b-4329-943b-5758de37e777" />
  
```

---

## 🚀 Future Improvements

- User accounts with cloud-synced history and favorites
- Document / file translation (upload a `.docx` or `.pdf` and translate it)
- Support for many more languages and regional dialects
- Translation confidence scores and alternative translations
- Progressive Web App (PWA) support for offline caching of the UI
- Rate limiting and caching layer to reduce repeated API calls
- Deploy to a cloud platform (Render, Railway, or Heroku) with CI/CD

---

## 🙌 Acknowledgements

Built with ❤️ using Flask, Deep Translator, and gTTS as part of the **CodeAlpha Internship**.
