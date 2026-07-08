/* =========================================================
   CodeAlpha Language Translator — Frontend Logic
   Vanilla JS, no page reloads, Fetch API based.
   ========================================================= */

(function () {
  "use strict";

  // ---------------------------------------------------------------
  // Element references
  // ---------------------------------------------------------------
  const inputText = document.getElementById("inputText");
  const outputText = document.getElementById("outputText");
  const sourceLang = document.getElementById("sourceLang");
  const targetLang = document.getElementById("targetLang");
  const swapBtn = document.getElementById("swapBtn");
  const translateBtn = document.getElementById("translateBtn");
  const clearBtn = document.getElementById("clearBtn");
  const copyBtn = document.getElementById("copyBtn");
  const pasteBtn = document.getElementById("pasteBtn");
  const micBtn = document.getElementById("micBtn");
  const downloadTxtBtn = document.getElementById("downloadTxtBtn");
  const favoriteBtn = document.getElementById("favoriteBtn");
  const speakBtn = document.getElementById("speakBtn");
  const charCount = document.getElementById("charCount");
  const detectedLangEl = document.getElementById("detectedLang");
  const outputStats = document.getElementById("outputStats");
  const loaderOverlay = document.getElementById("loaderOverlay");
  const toast = document.getElementById("toast");
  const darkModeToggle = document.getElementById("darkModeToggle");

  const audioPlayer = document.getElementById("audioPlayer");
  const audioElement = document.getElementById("audioElement");
  const playPauseBtn = document.getElementById("playPauseBtn");
  const volumeSlider = document.getElementById("volumeSlider");
  const downloadAudioBtn = document.getElementById("downloadAudioBtn");

  const MAX_CHARACTERS = parseInt(inputText.getAttribute("maxlength"), 10) || 5000;
  const HISTORY_KEY = "ca_translator_history";
  const FAVORITES_KEY = "ca_translator_favorites";
  const THEME_KEY = "ca_translator_theme";
  const MAX_HISTORY_ITEMS = 20;

  let currentTranslation = null; // Cache of the last successful translation
  let autoResizeBound = false;

  // ---------------------------------------------------------------
  // Utility: Toast notifications
  // ---------------------------------------------------------------
  function showToast(message, isError = false) {
    toast.textContent = message;
    toast.classList.toggle("error", isError);
    toast.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  // ---------------------------------------------------------------
  // Utility: Error banner
  // ---------------------------------------------------------------
  function showError(message) {
    showToast(message, true);
  }

  function hideError() {
    // No-op: error banner removed from the UI.
  }

  // ---------------------------------------------------------------
  // Dark mode (persisted via localStorage)
  // ---------------------------------------------------------------
  function applyTheme(theme) {
    if (theme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
      darkModeToggle.checked = true;
    } else {
      document.documentElement.removeAttribute("data-theme");
      darkModeToggle.checked = false;
    }
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) {
      applyTheme(saved);
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      applyTheme("dark");
    }
  }

  darkModeToggle.addEventListener("change", () => {
    const theme = darkModeToggle.checked ? "dark" : "light";
    applyTheme(theme);
    localStorage.setItem(THEME_KEY, theme);
  });

  // ---------------------------------------------------------------
  // Character counter + auto-resize
  // ---------------------------------------------------------------
  function updateCharCount() {
    const len = inputText.value.length;
    charCount.textContent = len;
    charCount.style.color = len >= MAX_CHARACTERS ? "var(--error)" : "";
  }

  function autoResize(el) {
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 320) + "px";
  }

  inputText.addEventListener("input", () => {
    updateCharCount();
    autoResize(inputText);
    hideError();
  });

  // ---------------------------------------------------------------
  // Word / sentence / character stats for the output box
  // ---------------------------------------------------------------
  function computeStats(text) {
    const characters = text.length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const sentences = text.trim()
      ? (text.match(/[^.!?]+[.!?]*/g) || []).filter((s) => s.trim().length).length
      : 0;
    return { characters, words, sentences };
  }

  function renderStats(text) {
    const { characters, words, sentences } = computeStats(text);
    outputStats.textContent = text
      ? `${characters} chars • ${words} words • ${sentences} sentences`
      : "";
  }

  // ---------------------------------------------------------------
  // Swap languages (and text)
  // ---------------------------------------------------------------
  swapBtn.addEventListener("click", () => {
    if (sourceLang.value === "auto") {
      showToast("Cannot swap while source is Auto Detect", true);
      return;
    }
    const tempLang = sourceLang.value;
    sourceLang.value = targetLang.value;
    targetLang.value = tempLang;

    const tempText = inputText.value;
    inputText.value = outputText.value;
    outputText.value = tempText;

    updateCharCount();
    autoResize(inputText);
    renderStats(outputText.value);
  });

  // ---------------------------------------------------------------
  // Clear button
  // ---------------------------------------------------------------
  clearBtn.addEventListener("click", () => {
    inputText.value = "";
    outputText.value = "";
    detectedLangEl.textContent = "";
    outputStats.textContent = "";
    updateCharCount();
    autoResize(inputText);
    hideError();
    audioPlayer.hidden = true;
    currentTranslation = null;
    inputText.focus();
  });

  // ---------------------------------------------------------------
  // Paste from clipboard
  // ---------------------------------------------------------------
  pasteBtn.addEventListener("click", async () => {
    try {
      const text = await navigator.clipboard.readText();
      inputText.value = (inputText.value + text).slice(0, MAX_CHARACTERS);
      updateCharCount();
      autoResize(inputText);
      showToast("Pasted from clipboard");
    } catch (err) {
      showToast("Clipboard access denied", true);
    }
  });

  // ---------------------------------------------------------------
  // Copy translation
  // ---------------------------------------------------------------
  function copyTranslation() {
    if (!outputText.value.trim()) {
      showToast("Nothing to copy yet", true);
      return;
    }
    navigator.clipboard
      .writeText(outputText.value)
      .then(() => showToast("Copied Successfully!"))
      .catch(() => showToast("Could not copy text", true));
  }
  copyBtn.addEventListener("click", copyTranslation);

  // ---------------------------------------------------------------
  // Download translation as TXT
  // ---------------------------------------------------------------
  downloadTxtBtn.addEventListener("click", () => {
    if (!outputText.value.trim()) {
      showToast("Nothing to download yet", true);
      return;
    }
    const blob = new Blob([outputText.value], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "translation.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Downloaded as TXT");
  });

  // ---------------------------------------------------------------
  // Favorites
  // ---------------------------------------------------------------
  function getFavorites() {
    try {
      return JSON.parse(localStorage.getItem(FAVORITES_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveFavorite(entry) {
    const favorites = getFavorites();
    favorites.unshift(entry);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites.slice(0, 50)));
  }

  favoriteBtn.addEventListener("click", () => {
    if (!currentTranslation) {
      showToast("Translate something first", true);
      return;
    }
    saveFavorite(currentTranslation);
    favoriteBtn.classList.add("active");
    favoriteBtn.innerHTML = '<i class="fa-solid fa-star"></i>';
    showToast("Saved to favorites");
  });

  // ---------------------------------------------------------------
  // Recent history
  // ---------------------------------------------------------------
  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveToHistory(entry) {
    const history = getHistory();
    history.unshift(entry);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY_ITEMS)));
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str || "";
    return div.innerHTML;
  }

  // ---------------------------------------------------------------
  // Translate action
  // ---------------------------------------------------------------
  async function translateText() {
    const text = inputText.value.trim();
    hideError();

    if (!text) {
      showError("Please enter some text to translate.");
      return;
    }

    if (!navigator.onLine) {
      showError("You appear to be offline. Please check your internet connection.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          source: sourceLang.value,
          target: targetLang.value,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        showError(data.error || "Translation failed. Please try again.");
        return;
      }

      outputText.value = data.translated_text;
      renderStats(data.translated_text);

      if (sourceLang.value === "auto" && data.detected_language_name) {
        detectedLangEl.textContent = `Detected Language: ${data.detected_language_name}`;
      } else {
        detectedLangEl.textContent = "";
      }

      favoriteBtn.classList.remove("active");
      favoriteBtn.innerHTML = '<i class="fa-regular fa-star"></i>';
      audioPlayer.hidden = true;

      currentTranslation = {
        sourceText: text,
        translatedText: data.translated_text,
        source: sourceLang.options[sourceLang.selectedIndex].text.trim(),
        target: targetLang.options[targetLang.selectedIndex].text.trim(),
        sourceCode: data.detected_language || sourceLang.value,
        targetCode: targetLang.value,
        timestamp: Date.now(),
      };

      saveToHistory(currentTranslation);
    } catch (err) {
      showError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function setLoading(isLoading) {
    translateBtn.classList.toggle("loading", isLoading);
    translateBtn.disabled = isLoading;
    loaderOverlay.classList.toggle("show", isLoading);
  }

  translateBtn.addEventListener("click", (e) => {
    createRipple(e, translateBtn);
    translateText();
  });

  // ---------------------------------------------------------------
  // Button ripple effect
  // ---------------------------------------------------------------
  function createRipple(event, button) {
    const rect = button.getBoundingClientRect();
    const ripple = document.createElement("span");
    const size = Math.max(rect.width, rect.height);
    ripple.className = "ripple";
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
    button.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  }

  // ---------------------------------------------------------------
  // Text-to-Speech (gTTS via backend /speak endpoint)
  // ---------------------------------------------------------------
  speakBtn.addEventListener("click", async () => {
    const text = outputText.value.trim();
    if (!text) {
      showToast("Translate something first", true);
      return;
    }

    try {
      speakBtn.disabled = true;
      const response = await fetch("/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, lang: targetLang.value }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        showToast(data.error || "Could not generate speech", true);
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      audioElement.src = url;
      downloadAudioBtn.href = url;
      downloadAudioBtn.download = "translation_speech.mp3";
      audioPlayer.hidden = false;

      audioElement.play();
      playPauseBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
    } catch (err) {
      showToast("Speech generation failed", true);
    } finally {
      speakBtn.disabled = false;
    }
  });

  playPauseBtn.addEventListener("click", () => {
    if (audioElement.paused) {
      audioElement.play();
      playPauseBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
    } else {
      audioElement.pause();
      playPauseBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
    }
  });

  audioElement.addEventListener("ended", () => {
    playPauseBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
  });

  volumeSlider.addEventListener("input", () => {
    audioElement.volume = parseFloat(volumeSlider.value);
  });

  // ---------------------------------------------------------------
  // Speech-to-Text (Web Speech API) — bonus feature
  // ---------------------------------------------------------------
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let isRecording = false;

  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      inputText.value = (inputText.value + " " + transcript).trim().slice(0, MAX_CHARACTERS);
      updateCharCount();
      autoResize(inputText);
    };

    recognition.onerror = () => {
      showToast("Speech recognition error", true);
      stopRecording();
    };

    recognition.onend = () => stopRecording();
  }

  function startRecording() {
    if (!recognition) {
      showToast("Speech recognition not supported in this browser", true);
      return;
    }
    const langMap = {
      en: "en-US", ta: "ta-IN", hi: "hi-IN", te: "te-IN", ml: "ml-IN",
      kn: "kn-IN", fr: "fr-FR", de: "de-DE", es: "es-ES", ja: "ja-JP",
      ko: "ko-KR", "zh-CN": "zh-CN", ar: "ar-SA",
    };
    recognition.lang = langMap[sourceLang.value] || "en-US";
    recognition.start();
    isRecording = true;
    micBtn.classList.add("active");
    showToast("Listening...");
  }

  function stopRecording() {
    isRecording = false;
    micBtn.classList.remove("active");
  }

  micBtn.addEventListener("click", () => {
    if (isRecording) {
      recognition.stop();
      stopRecording();
    } else {
      startRecording();
    }
  });

  // ---------------------------------------------------------------
  // Keyboard shortcuts
  // ---------------------------------------------------------------
  document.addEventListener("keydown", (e) => {
    // Ctrl + Enter -> Translate
    if (e.ctrlKey && e.key === "Enter") {
      e.preventDefault();
      translateText();
    }
    // Ctrl + Shift + C -> Copy
    if (e.ctrlKey && e.shiftKey && (e.key === "C" || e.key === "c")) {
      e.preventDefault();
      copyTranslation();
    }
  });

  // ---------------------------------------------------------------
  // Init
  // ---------------------------------------------------------------
  function init() {
    initTheme();
    updateCharCount();
    autoResize(inputText);
    document.getElementById("year").textContent = new Date().getFullYear();
  }

  init();
})();
