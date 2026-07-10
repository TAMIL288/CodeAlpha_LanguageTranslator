# 🤖 NeuraFAQ — AI-Powered FAQ Chatbot

> Built for the **CodeAlpha Artificial Intelligence Internship — Task 2: Chatbot for FAQs**

NeuraFAQ is a full-stack AI chatbot that answers user questions by comparing them against a curated FAQ knowledge base using classic NLP techniques — **TF-IDF vectorization** and **Cosine Similarity** — wrapped in a polished, responsive, glassmorphism-styled web interface.

---

## ✨ Features

### Core (Task Requirements)
- ✅ NLP preprocessing pipeline: lowercasing, punctuation removal, tokenization, stopword removal (NLTK)
- ✅ TF-IDF vectorization of the FAQ dataset with Scikit-learn
- ✅ Cosine similarity matching against 60+ curated FAQ entries
- ✅ Confidence threshold with a graceful fallback message when no good match is found
- ✅ Flask backend with `GET /` and `POST /chat` routes
- ✅ Asynchronous chat via the Fetch API — no page reloads

### UI / UX
- 🎨 Distinctive glassmorphism interface with an ambient animated neural-network background
- 💬 User & bot chat bubbles with avatars, timestamps, and confidence scores
- ⌨️ Press **Enter** to send, dedicated send button, live character counter
- ⏳ Typing indicator + subtle loading animation while the bot "thinks"
- 📱 Fully responsive, mobile-friendly layout
- 🧹 Clear Chat button
- 🔊 Smooth animations throughout (message entry, orb pulse, hover states)

### Bonus Features
- 🌗 Dark / Light mode toggle (persisted with `localStorage`)
- 📊 Confidence percentage shown for every bot answer
- 🎙️ Voice input via the browser's Web Speech Recognition API
- 🔈 Text-to-Speech playback of bot replies
- 💾 Download full chat history as a `.txt` file
- 📋 "Try asking" FAQ suggestion sidebar
- 🧠 Chat history persisted locally between sessions

---

## 🛠️ Technologies Used

| Layer      | Stack                                                              |
|------------|---------------------------------------------------------------------|
| Backend    | Python 3, Flask                                                     |
| AI / NLP   | NLTK, Scikit-learn (TF-IDF, Cosine Similarity), Pandas, NumPy        |
| Frontend   | HTML5, CSS3 (custom design system), Vanilla JavaScript (Fetch API)  |
| Data       | CSV-based FAQ dataset (`faq.csv`)                                    |

---

## 📁 Folder Structure

```
CodeAlpha_FAQChatbot/
├── app.py                  # Flask application & routes
├── chatbot.py               # NLP engine: preprocessing, TF-IDF, cosine similarity
├── faq.csv                  # 60+ FAQ question/answer dataset
├── requirements.txt          # Python dependencies
├── README.md
├── .gitignore
├── templates/
│   └── index.html           # Landing page + chat interface
├── static/
│   ├── css/
│   │   └── style.css        # Design system & responsive styling
│   ├── js/
│   │   └── script.js        # Chat logic, voice input, TTS, theming
│   └── images/
│       └── bot.png          # Bot avatar
└── screenshots/              # Add your screenshots here
```

---

## 🚀 Installation & Setup

### 1. Clone or unzip the project
```bash
cd CodeAlpha_FAQChatbot
```

### 2. Create a virtual environment (recommended)
```bash
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# macOS / Linux:
source venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

> NLTK's required data (`punkt`, `stopwords`) is downloaded automatically the first time you run the app.

### 4. Run the application
```bash
python app.py
```

### 5. Open in your browser
```
http://127.0.0.1:5000
```

---

## 🧠 How It Works

1. **Load data** — `faq.csv` is loaded into a Pandas DataFrame at startup.
2. **Preprocess** — Every FAQ question (and every user message) is lowercased, stripped of punctuation, tokenized, and filtered of English stopwords using NLTK.
3. **Vectorize** — All cleaned FAQ questions are converted into TF-IDF vectors using Scikit-learn's `TfidfVectorizer`.
4. **Match** — When a user sends a message, it's cleaned and vectorized the same way, then compared to every FAQ vector using **cosine similarity**.
5. **Respond** — The highest-scoring FAQ answer is returned along with a confidence percentage. If the best score falls below the similarity threshold, the bot responds with:
   > "Sorry, I couldn't find a matching answer. Please try asking in a different way."

---

## 📸 Screenshots

Add your own screenshots of the landing page, chat interface, and dark/light modes to the `screenshots/` folder and reference them here, e.g.:

```markdown
![Landing Page](screenshots/landing.png)
![Chat Interface](screenshots/chat.png)
```

---

## 🔮 Future Improvements

- Swap TF-IDF for sentence embeddings (e.g. `sentence-transformers`) for deeper semantic matching
- Add a feedback mechanism ("Was this helpful?") to continuously improve match quality
- Support multi-turn context so the bot can handle follow-up questions
- Admin dashboard to add/edit FAQ entries without touching the CSV directly
- Deploy to a cloud platform (Render, Railway, or PythonAnywhere) with a live demo link

---

## 👤 Author

**Tamilarasu**
Built as part of the **CodeAlpha Artificial Intelligence Internship** — Task 2: Chatbot for FAQs.

---

*If you found this project useful, consider giving it a ⭐ on GitHub!*
