const $ = (selector) => document.querySelector(selector);

const messagesEl = $("#messages");
const welcomeBlock = $("#welcomeBlock");
const messageInput = $("#messageInput");
const typingIndicator = $("#typingIndicator");
const voiceStatus = $("#voiceStatus");

let conversation = [];
let recognition = null;
let voiceEnabled = false;
let assistantActive = false;
let isSpeaking = false;
let currentView = "chat";

function setTheme(theme) {
  document.body.dataset.theme = theme;
  localStorage.setItem("mikey-theme", theme);
  $("#themeButton").textContent = theme === "light" ? "☾" : "☼";
  $("#themeButton").setAttribute("aria-label", theme === "light" ? "Switch to dark theme" : "Switch to light theme");
}
setTheme(localStorage.getItem("mikey-theme") || "light");

function toggleTheme() {
  setTheme(document.body.dataset.theme === "light" ? "dark" : "light");
}
$("#themeButton").addEventListener("click", toggleTheme);
$("#accessibilityThemeButton").addEventListener("click", toggleTheme);
$("#dialogThemeButton").addEventListener("click", toggleTheme);

function showView(view) {
  currentView = view;
  $("#chatView").classList.toggle("hidden", view !== "chat");
  $("#searchView").classList.toggle("hidden", view !== "search");
  $("#accessibilityView").classList.toggle("hidden", view !== "accessibility");
  $("#headerTitle").textContent = view === "chat" ? "AI Assistant" : view === "search" ? "Web search" : "Accessibility";
  document.querySelectorAll(".nav-item[data-view]").forEach(button => {
    button.classList.toggle("active", button.dataset.view === view);
  });
  $("#sidebar").classList.remove("open");
}
document.querySelectorAll(".nav-item[data-view]").forEach(button => {
  button.addEventListener("click", () => showView(button.dataset.view));
});
$("#menuButton").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
document.addEventListener("keydown", event => {
  if (event.key === "Escape") $("#sidebar").classList.remove("open");
});
$("#settingsButton").addEventListener("click", () => $("#settingsDialog").showModal());

function addMessage(role, text) {
  welcomeBlock.classList.add("hidden");
  const article = document.createElement("article");
  article.className = `message ${role}`;
  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "Y" : "M";
  const body = document.createElement("div");
  body.className = "message-body";
  const name = document.createElement("p");
  name.className = "message-name";
  name.textContent = role === "user" ? "You" : "Mikey";
  const content = document.createElement("div");
  content.className = "message-text";
  content.textContent = text;
  body.append(name, content);
  article.append(avatar, body);
  messagesEl.append(article);
  article.scrollIntoView({ behavior: "smooth", block: "end" });
}

function setVoiceStatus(message, active = false) {
  voiceStatus.textContent = message;
  voiceStatus.classList.toggle("active", active);
  $("#micButton").classList.toggle("listening", active);
}

function speak(text) {
  if (!("speechSynthesis" in window) || !assistantActive) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1;
  utterance.pitch = 1;
  utterance.onstart = () => { isSpeaking = true; };
  utterance.onend = () => { isSpeaking = false; };
  window.speechSynthesis.speak(utterance);
}

function demoReply(prompt) {
  const lower = prompt.toLowerCase();
  if (lower.includes("who are you") || lower.includes("your name")) {
    return "I'm Mikey, the assistant for Mikey's Place. I can help answer questions, explore ideas and guide you around the platform. Connect an AI API key on Vercel to enable full AI conversations.";
  }
  if (lower.includes("help")) {
    return "I can help with questions, learning, brainstorming and finding information. This project is currently in demo mode. Add the required API keys in Vercel to activate the live AI and web search features.";
  }
  if (lower.includes("time") || lower.includes("date")) {
    return `Your device reports: ${new Date().toLocaleString()}.`;
  }
  return "Thanks for your message. The interface is working, but live AI is not connected yet. To give Mikey intelligent answers, add OPENAI_API_KEY in your Vercel environment variables and deploy again.";
}

async function askMikey(prompt) {
  const clean = prompt.trim();
  if (!clean) return;
  addMessage("user", clean);
  conversation.push({ role: "user", content: clean });
  messageInput.value = "";
  messageInput.style.height = "auto";
  typingIndicator.classList.remove("hidden");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: conversation.slice(-12) })
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      if (response.status === 404 || response.status === 405) throw new Error("DEMO_MODE");
      throw new Error(error.error || "The AI service could not respond.");
    }
    const data = await response.json();
    const answer = data.reply || "I couldn't generate a response. Please try again.";
    conversation.push({ role: "assistant", content: answer });
    addMessage("assistant", answer);
    speak(answer);
  } catch (error) {
    const answer = error.message === "DEMO_MODE" ? demoReply(clean) :
      `I couldn't reach the AI service. ${error.message} You can still use the interface, or check your Vercel API settings.`;
    conversation.push({ role: "assistant", content: answer });
    addMessage("assistant", answer);
    speak(answer);
  } finally {
    typingIndicator.classList.add("hidden");
  }
}

$("#chatForm").addEventListener("submit", event => {
  event.preventDefault();
  askMikey(messageInput.value);
});
messageInput.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    $("#chatForm").requestSubmit();
  }
});
messageInput.addEventListener("input", () => {
  messageInput.style.height = "auto";
  messageInput.style.height = `${Math.min(messageInput.scrollHeight, 140)}px`;
});
document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => askMikey(button.dataset.prompt));
});
$("#newChatButton").addEventListener("click", () => {
  conversation = [];
  messagesEl.replaceChildren();
  welcomeBlock.classList.remove("hidden");
  showView("chat");
  messageInput.focus();
});

async function runSearch(query) {
  const resultsEl = $("#searchResults");
  resultsEl.replaceChildren();
  const loading = document.createElement("p");
  loading.textContent = "Searching...";
  resultsEl.append(loading);
  try {
    const response = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query })
    });
    if (!response.ok) throw new Error("Search is not configured yet. Add TAVILY_API_KEY in Vercel environment variables.");
    const data = await response.json();
    resultsEl.replaceChildren();
    if (!data.results || !data.results.length) {
      resultsEl.textContent = "No results found.";
      return;
    }
    data.results.forEach(result => {
      const card = document.createElement("article");
      card.className = "result-card";
      const source = document.createElement("small");
      source.textContent = result.url || "";
      const link = document.createElement("a");
      link.href = result.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = result.title || result.url;
      const description = document.createElement("p");
      description.textContent = result.content || "";
      card.append(source, link, description);
      resultsEl.append(card);
    });
  } catch (error) {
    resultsEl.replaceChildren();
    const message = document.createElement("p");
    message.className = "result-card";
    message.textContent = error.message;
    resultsEl.append(message);
  }
}
$("#searchForm").addEventListener("submit", event => {
  event.preventDefault();
  const query = $("#searchInput").value.trim();
  if (query) runSearch(query);
});

function handleVoiceCommand(transcript) {
  const text = transcript.trim();
  const lower = text.toLowerCase();
  if (lower.includes("mikey stop listening")) {
    assistantActive = false;
    window.speechSynthesis?.cancel();
    setVoiceStatus('Voice replies paused. Say "Mikey listen" to activate again.', false);
    return;
  }
  if (lower.includes("mikey listen")) {
    assistantActive = true;
    setVoiceStatus('Mikey is active. You can speak your request.', true);
    const remainder = text.replace(/mikey listen/i, "").trim();
    if (remainder) askMikey(remainder);
    else speak("I'm listening. What would you like to do?");
    return;
  }
  if (!assistantActive) return;
  if (lower.includes("change to dark theme") || lower.includes("dark mode")) {
    setTheme("dark"); speak("Dark theme enabled."); return;
  }
  if (lower.includes("change to light theme") || lower.includes("light mode")) {
    setTheme("light"); speak("Light theme enabled."); return;
  }
  if (lower.includes("read the page")) {
    const readable = document.querySelector(".content:not(.hidden)")?.innerText || "Nothing to read.";
    speak(readable.slice(0, 1800)); return;
  }
  if (lower.startsWith("search the web for ")) {
    const query = text.slice("search the web for ".length);
    showView("search"); $("#searchInput").value = query; runSearch(query); speak(`Searching the web for ${query}`); return;
  }
  askMikey(text);
}

function startRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    setVoiceStatus("Voice recognition is not supported in this browser. Try desktop Chrome or Edge.");
    return;
  }
  if (!recognition) {
    recognition = new SpeechRecognition();
    recognition.lang = "en-NG";
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = event => {
      const result = event.results[event.results.length - 1];
      if (result.isFinal) handleVoiceCommand(result[0].transcript);
    };
    recognition.onerror = event => {
      if (event.error === "not-allowed") {
        voiceEnabled = false;
        setVoiceStatus("Microphone permission was denied. Allow microphone access in your browser settings.");
      } else if (event.error !== "no-speech" && event.error !== "aborted") {
        setVoiceStatus(`Voice recognition issue: ${event.error}.`);
      }
    };
    recognition.onend = () => {
      if (voiceEnabled) {
        try { recognition.start(); } catch (_) { /* Browser may already be restarting. */ }
      }
    };
  }
  voiceEnabled = true;
  assistantActive = false;
  try {
    recognition.start();
    setVoiceStatus('Microphone ready. Say "Mikey listen" to activate voice commands.', true);
  } catch (_) {
    setVoiceStatus("Voice is already enabled. Say “Mikey listen” when you're ready.", true);
  }
}

function enableVoice() {
  startRecognition();
}
$("#micButton").addEventListener("click", enableVoice);
$("#accessibilityMicButton").addEventListener("click", enableVoice);
$("#dialogMicButton").addEventListener("click", enableVoice);

// Explain connection status without exposing secret keys to the browser.
fetch("/api/status").then(response => response.ok ? response.json() : null).then(data => {
  if (data?.aiConfigured) {
    $("#connectionTitle").textContent = "AI connected";
    $("#connectionText").textContent = "Live assistant available";
    $("#connectionDot").classList.add("connected");
  }
}).catch(() => {});
