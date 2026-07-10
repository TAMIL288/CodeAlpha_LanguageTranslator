/* =========================================================
   NeuraFAQ — Frontend logic
   ========================================================= */
(function () {
  "use strict";

  const messagesEl = document.getElementById("messages");
  const form = document.getElementById("chat-form");
  const input = document.getElementById("user-input");
  const charCounter = document.getElementById("char-counter");
  const typingIndicator = document.getElementById("typing-indicator");
  const clearBtn = document.getElementById("clear-btn");
  const downloadBtn = document.getElementById("download-btn");
  const themeToggle = document.getElementById("theme-toggle");
  const micBtn = document.getElementById("mic-btn");
  const statusText = document.getElementById("status-text");
  const suggestionList = document.getElementById("suggestion-list");

  const STORAGE_KEY = "neurafaq_history";
  const THEME_KEY = "neurafaq_theme";

  let chatHistory = [];

  /* -------------------- Utilities -------------------- */
  function formatTime(date) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function scrollToBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  /* -------------------- Rendering -------------------- */
  function renderMessage(entry) {
    const wrapper = document.createElement("div");
    wrapper.className = `msg msg--${entry.sender}`;

    const bubble = document.createElement("div");
    bubble.className = "msg__bubble" + (entry.matched === false ? " no-match" : "");
    bubble.innerHTML = escapeHTML(entry.text);

    const meta = document.createElement("div");
    meta.className = "msg__meta";

    const time = document.createElement("span");
    time.textContent = formatTime(new Date(entry.timestamp));
    meta.appendChild(time);

    if (entry.sender === "bot" && typeof entry.confidence === "number") {
      const conf = document.createElement("span");
      conf.className = "msg__confidence" + (entry.matched ? "" : " low");
      conf.textContent = `${entry.confidence}% match`;
      meta.appendChild(conf);
    }

    wrapper.appendChild(bubble);
    wrapper.appendChild(meta);
    messagesEl.appendChild(wrapper);
    scrollToBottom();
  }

  function addMessage(sender, text, extra = {}) {
    const entry = {
      sender,
      text,
      timestamp: Date.now(),
      ...extra,
    };
    chatHistory.push(entry);
    renderMessage(entry);
    persistHistory();
  }

  function persistHistory() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(chatHistory));
    } catch (e) {
      /* localStorage may be unavailable — chat still works in-session */
    }
  }

  function loadHistory() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        chatHistory = JSON.parse(saved);
        chatHistory.forEach(renderMessage);
        scrollToBottom();
        return;
      }
    } catch (e) { /* ignore corrupted storage */ }

    // Default greeting if no history exists yet
    addMessage("bot", "Hi! I'm NeuraFAQ 🤖 — ask me anything about AI, Machine Learning, Python, Flask, NLP, GitHub, Data Science, or the CodeAlpha internship.", { matched: true, confidence: 100 });
  }

  /* -------------------- Typing indicator -------------------- */
  function showTyping() {
    typingIndicator.hidden = false;
    statusText.textContent = "Typing…";
  }
  function hideTyping() {
    typingIndicator.hidden = true;
    statusText.textContent = "Online · ready to help";
  }

  /* -------------------- Sending messages -------------------- */
  async function sendMessage(text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    addMessage("user", trimmed);
    input.value = "";
    charCounter.textContent = "0/300";
    showTyping();

    try {
      const response = await fetch("/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });

      if (!response.ok && response.status !== 400) {
        throw new Error(`Server responded with ${response.status}`);
      }

      const data = await response.json();

      // Small delay so the typing indicator feels natural, not instantaneous
      await new Promise((resolve) => setTimeout(resolve, 450));

      addMessage("bot", data.answer, {
        matched: data.matched,
        confidence: data.confidence,
      });

      speak(data.answer);
    } catch (err) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      addMessage("bot", "⚠️ I couldn't reach the server right now. Please check your connection and try again.", { matched: false, confidence: 0 });
    } finally {
      hideTyping();
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    sendMessage(input.value);
  });

  input.addEventListener("input", () => {
    charCounter.textContent = `${input.value.length}/300`;
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input.value);
    }
  });

  /* -------------------- Suggestion chips -------------------- */
  if (suggestionList) {
    suggestionList.addEventListener("click", (e) => {
      const chip = e.target.closest(".suggestion-chip");
      if (!chip) return;
      sendMessage(chip.dataset.question);
    });
  }

  /* -------------------- Clear chat -------------------- */
  clearBtn.addEventListener("click", () => {
    chatHistory = [];
    messagesEl.innerHTML = "";
    localStorage.removeItem(STORAGE_KEY);
    addMessage("bot", "Chat cleared. Ask me something new!", { matched: true, confidence: 100 });
  });

  /* -------------------- Download chat -------------------- */
  downloadBtn.addEventListener("click", () => {
    if (chatHistory.length === 0) return;
    const lines = chatHistory.map((entry) => {
      const time = new Date(entry.timestamp).toLocaleString();
      const who = entry.sender === "user" ? "You" : "NeuraFAQ";
      return `[${time}] ${who}: ${entry.text}`;
    });
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "neurafaq_chat_history.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  /* -------------------- Theme toggle -------------------- */
  function applyTheme(theme) {
    document.body.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
  }

  themeToggle.addEventListener("click", () => {
    const current = document.body.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });

  (function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
      applyTheme("light");
    }
  })();

  /* -------------------- Voice input (Speech Recognition) -------------------- */
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    let listening = false;

    micBtn.addEventListener("click", () => {
      if (listening) {
        recognition.stop();
        return;
      }
      try {
        recognition.start();
        listening = true;
        micBtn.classList.add("listening");
        statusText.textContent = "Listening…";
      } catch (e) { /* recognition may already be active */ }
    });

    recognition.addEventListener("result", (event) => {
      const transcript = event.results[0][0].transcript;
      input.value = transcript;
      charCounter.textContent = `${transcript.length}/300`;
    });

    recognition.addEventListener("end", () => {
      listening = false;
      micBtn.classList.remove("listening");
      statusText.textContent = "Online · ready to help";
    });

    recognition.addEventListener("error", () => {
      listening = false;
      micBtn.classList.remove("listening");
      statusText.textContent = "Online · ready to help";
    });
  } else {
    micBtn.style.display = "none";
  }

  /* -------------------- Text-to-Speech -------------------- */
  function speak(text) {
    if (!("speechSynthesis" in window)) return;
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.02;
      utterance.pitch = 1.0;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch (e) { /* speech synthesis unsupported or blocked */ }
  }

  /* -------------------- Ambient neural background -------------------- */
  (function initNeuralBackground() {
    const canvas = document.getElementById("neural-bg");
    const ctx = canvas.getContext("2d");
    let width, height, nodes;
    const NODE_COUNT = 46;
    const MAX_DIST = 140;

    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }

    function createNodes() {
      nodes = Array.from({ length: NODE_COUNT }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
      }));
    }

    function isLight() {
      return document.body.getAttribute("data-theme") === "light";
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      const dotColor = isLight() ? "rgba(139,108,242,0.45)" : "rgba(139,108,242,0.55)";
      const lineColor = isLight() ? "rgba(139,108,242,0.10)" : "rgba(139,108,242,0.14)";

      for (const node of nodes) {
        node.x += node.vx;
        node.y += node.vy;
        if (node.x < 0 || node.x > width) node.vx *= -1;
        if (node.y < 0 || node.y > height) node.vy *= -1;
      }

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < MAX_DIST) {
            ctx.strokeStyle = lineColor;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }

      ctx.fillStyle = dotColor;
      for (const node of nodes) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame(draw);
    }

    window.addEventListener("resize", () => {
      resize();
      createNodes();
    });

    resize();
    createNodes();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw();
    }
  })();

  /* -------------------- Init -------------------- */
  loadHistory();
})();
