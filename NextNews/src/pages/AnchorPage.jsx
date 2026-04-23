// src/pages/AnchorPage.jsx
import React, { useState, useRef, useEffect } from "react";
import {
  Mic, MessageSquare, Volume2, VolumeX,
  Maximize2, Minimize2, ArrowLeft, Send,
  Loader2, Radio, BarChart2, ChevronDown, ChevronUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "../LanguageContext";

const BASE = "http://localhost:5000";

const SPEECH_LANG_MAP = {
  english: "en-US", hindi: "hi-IN", tamil: "ta-IN", telugu: "te-IN",
  kannada: "kn-IN", malayalam: "ml-IN", bengali: "bn-IN", marathi: "mr-IN",
  punjabi: "pa-IN", gujarati: "gu-IN", odia: "or-IN", urdu: "ur-PK",
};

const BIAS_COLORS = {
  "Left":         "bg-blue-600 text-white",
  "Center-Left":  "bg-blue-400 text-white",
  "Center":       "bg-green-500 text-white",
  "Center-Right": "bg-orange-400 text-white",
  "Right":        "bg-red-500 text-white",
  "Unknown":      "bg-gray-500 text-white",
};

const biasScoreToPercent = (score) => ((score + 2) / 4) * 100;

const AnchorPage = () => {
  const { language } = useLanguage();
  const isRTL = language === "urdu";

  const [isMicActive, setIsMicActive]           = useState(false);
  const [isChatOpen, setIsChatOpen]             = useState(true);
  const [chatMessage, setChatMessage]           = useState("");
  const [isSending, setIsSending]               = useState(false);
  const [chatHistory, setChatHistory]           = useState([
    { type: "bot", text: "Ping me for live updates." },
  ]);
  const [isMuted, setIsMuted]                   = useState(false);
  const [isFullScreen, setIsFullScreen]         = useState(false);

  // Audio
  const [audioUrl, setAudioUrl]                 = useState(null);
  const [loadingAudio, setLoadingAudio]         = useState(false);
  const [audioError, setAudioError]             = useState("");
  const audioRef                                = useRef(null);

  // Bias / summaries
  const [summaries, setSummaries]               = useState([]);
  const [loadingSummaries, setLoadingSummaries] = useState(false);
  const [showBias, setShowBias]                 = useState(false);

  const videoRef   = useRef(null);
  const chatEndRef = useRef(null);

  // Try to load existing summaries on mount (from the last search)
  useEffect(() => {
    fetchSummaries();
  }, []);

  const fetchSummaries = async () => {
    setLoadingSummaries(true);
    try {
      const res  = await fetch(`${BASE}/summarize_news`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ language }),
      });
      const data = await res.json();
      if (data.summaries) setSummaries(data.summaries);
    } catch {
      // silently fail — user may not have searched yet
    } finally {
      setLoadingSummaries(false);
    }
  };

  // ── Generate & play audio ─────────────────────────────────────────────────
  const handleGenerateAudio = async () => {
    setLoadingAudio(true);
    setAudioError("");
    setAudioUrl(null);
    try {
      const res  = await fetch(`${BASE}/generate_voice`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate audio");
      // Cache-bust so browser fetches the new file
      setAudioUrl(`${BASE}${data.audio_url}?t=${Date.now()}`);
    } catch (e) {
      setAudioError(e.message);
    } finally {
      setLoadingAudio(false);
    }
  };

  // ── Chat ──────────────────────────────────────────────────────────────────
  const handleSendMessage = async () => {
    if (!chatMessage.trim() || isSending) return;
    const userMsg = chatMessage.trim();
    setChatHistory((prev) => [...prev, { type: "user", text: userMsg }]);
    setChatMessage("");
    setIsSending(true);
    try {
      const response = await fetch(`${BASE}/ask_question`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ question: userMsg, language }),
      });
      const data = await response.json();
      setChatHistory((prev) => [
        ...prev,
        { type: "bot", text: data.answer || data.error || "No response." },
      ]);
    } catch {
      setChatHistory((prev) => [
        ...prev,
        { type: "bot", text: "Connection error. Please try again." },
      ]);
    } finally {
      setIsSending(false);
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    }
  };

  const handleKeyDown = (e) => { if (e.key === "Enter") handleSendMessage(); };

  const handleMicClick = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert("Speech recognition not supported in this browser."); return; }
    const recognition    = new SR();
    recognition.lang     = SPEECH_LANG_MAP[language] || "en-US";
    recognition.start();
    setIsMicActive(true);
    recognition.onresult = (e) => { setChatMessage(e.results[0][0].transcript); setIsMicActive(false); };
    recognition.onerror  = () => setIsMicActive(false);
    recognition.onend    = () => setIsMicActive(false);
  };

  const handleFullScreenToggle = () => {
    if (!document.fullscreenElement) { videoRef.current?.requestFullscreen(); setIsFullScreen(true); }
    else { document.exitFullscreen(); setIsFullScreen(false); }
  };

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white" dir={isRTL ? "rtl" : "ltr"}>

      {/* ── Nav ── */}
      <nav className="bg-white/10 backdrop-blur-lg p-4 flex items-center justify-between border-b border-white/10 shadow-md">
        <div className="flex items-center space-x-4">
          <Link to="/demo" className="p-2 rounded-full hover:bg-white/20 transition">
            <ArrowLeft className="text-white w-6 h-6" />
          </Link>
          <h1 className="text-lg font-semibold">AI News Anchor</h1>
        </div>
        <Link to="/demo/anchor/customize">
          <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm font-semibold transition">
            Customize Avatar
          </button>
        </Link>
      </nav>

      <div className="max-w-6xl mx-auto p-4 flex gap-6 flex-wrap lg:flex-nowrap">

        {/* ── Left column ── */}
        <div className="flex-1 min-w-0 space-y-4">

          {/* Video */}
          <div className="bg-white/10 rounded-xl overflow-hidden shadow-lg relative" ref={videoRef}>
            <div className="aspect-video bg-gray-800 overflow-hidden flex items-center justify-center">
              <img
                src="../public/assests/PFPs/avat.jpeg"
                alt="AI Avatar"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/60 flex justify-between">
              <button className="p-3 rounded-full bg-white/20 hover:bg-white/30" onClick={() => setIsMuted(!isMuted)}>
                {isMuted ? <VolumeX className="w-6 h-6 text-red-400" /> : <Volume2 className="w-6 h-6 text-white" />}
              </button>
              <button className="p-3 rounded-full bg-white/20 hover:bg-white/30" onClick={handleFullScreenToggle}>
                {isFullScreen ? <Minimize2 className="w-6 h-6 text-white" /> : <Maximize2 className="w-6 h-6 text-white" />}
              </button>
            </div>
          </div>

          {/* ══ AUDIO PLAYER ══════════════════════════════════════════════════ */}
          <div className="bg-[#1E1B4B] rounded-xl p-5 shadow-lg border border-white/10">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Radio className="w-5 h-5 text-purple-400" />
                <h2 className="font-semibold">AI Audio Broadcast</h2>
              </div>
              <button
                onClick={handleGenerateAudio}
                disabled={loadingAudio}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-sm font-semibold transition"
              >
                {loadingAudio
                  ? <><Loader2 className="w-4 h-4 animate-spin" />Generating…</>
                  : <><Radio className="w-4 h-4" />Generate Audio</>
                }
              </button>
            </div>

            {audioError && (
              <p className="text-red-400 text-sm mb-3">⚠ {audioError}</p>
            )}

            {audioUrl ? (
              <div className="space-y-2">
                <audio
                  ref={audioRef}
                  controls
                  src={audioUrl}
                  className="w-full rounded-lg"
                />
                <a
                  href={audioUrl}
                  download="news-summary.mp3"
                  className="inline-block text-xs text-purple-400 hover:text-purple-300 hover:underline"
                >
                  ⬇ Download MP3
                </a>
              </div>
            ) : !loadingAudio && (
              <p className="text-white/40 text-sm">
                Click "Generate Audio" to hear the latest news summary read aloud.
                Search for news on the Home page first.
              </p>
            )}
          </div>

          {/* ══ BIAS ANALYSIS ═════════════════════════════════════════════════ */}
          <div className="bg-[#1E1B4B] rounded-xl shadow-lg border border-white/10 overflow-hidden">
            {/* Collapsible header */}
            <button
              className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition"
              onClick={() => setShowBias(!showBias)}
            >
              <div className="flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-orange-400" />
                <h2 className="font-semibold">Bias Analysis</h2>
                {summaries.length > 0 && (
                  <span className="ml-2 px-2 py-0.5 text-xs bg-white/10 rounded-full text-white/60">
                    {summaries.length} articles
                  </span>
                )}
              </div>
              {showBias
                ? <ChevronUp className="w-4 h-4 text-white/50" />
                : <ChevronDown className="w-4 h-4 text-white/50" />
              }
            </button>

            {showBias && (
              <div className="px-5 pb-5 space-y-5">
                {loadingSummaries ? (
                  <div className="flex items-center gap-2 text-white/50 text-sm py-4">
                    <Loader2 className="w-4 h-4 animate-spin" /> Loading bias data…
                  </div>
                ) : summaries.length === 0 ? (
                  <p className="text-white/40 text-sm py-4">
                    No summaries yet. Search for news on the Home page first, then come back here.
                  </p>
                ) : (
                  summaries.map((item, i) => (
                    <div key={i} className="border border-white/10 rounded-lg p-4 space-y-3">

                      {/* Title */}
                      <p className="text-sm font-medium text-white/90 leading-snug line-clamp-2">
                        {item.title}
                      </p>

                      {/* Badge + score */}
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className={`px-3 py-1 text-xs font-semibold rounded-full ${BIAS_COLORS[item.bias_label] || BIAS_COLORS["Unknown"]}`}>
                          {item.bias_label || "Unknown"}
                        </span>
                        <span className="text-xs text-white/50">
                          Score: {item.bias_score > 0 ? "+" : ""}{item.bias_score ?? 0}
                        </span>
                      </div>

                      {/* Spectrum bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-white/30">
                          <span>Left</span>
                          <span>Center</span>
                          <span>Right</span>
                        </div>
                        <div className="relative h-2 bg-white/10 rounded-full overflow-visible">
                          <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-green-500 to-red-500 opacity-30 rounded-full" />
                          <div
                            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-white bg-white shadow"
                            style={{ left: `calc(${biasScoreToPercent(item.bias_score ?? 0)}% - 6px)` }}
                          />
                        </div>
                      </div>

                      {/* Reasoning */}
                      {item.bias_reason && (
                        <p className="text-xs text-white/40 italic leading-relaxed">
                          {item.bias_reason}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Mic + chat toggle */}
          <div className="flex items-center justify-center space-x-6 py-2">
            <button
              className={`p-4 rounded-full transition ${isMicActive ? "bg-red-500 animate-pulse" : "bg-white/10 hover:bg-white/20"}`}
              onClick={handleMicClick}
              title="Voice input"
            >
              <Mic className="w-6 h-6 text-white" />
            </button>
            <button
              className={`p-4 rounded-full transition ${isChatOpen ? "bg-[#4A044E]" : "bg-white/10 hover:bg-white/20"}`}
              onClick={() => setIsChatOpen(!isChatOpen)}
              title="Toggle chat"
            >
              <MessageSquare className="w-6 h-6 text-white" />
            </button>
          </div>
        </div>

        {/* ── Right column: chat ── */}
        {isChatOpen && (
          <div className="w-full lg:max-w-md bg-[#3B0764] rounded-xl p-4 flex flex-col shadow-lg">
            <p className="text-xs text-white/40 text-center mb-3">Ask anything about the latest news</p>

            <div className="flex-1 min-h-[450px] max-h-[600px] bg-[#1E1B4B] rounded-lg mb-4 p-4 overflow-y-auto flex flex-col gap-3">
              {chatHistory.map((msg, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-lg max-w-[85%] text-sm leading-relaxed ${
                    msg.type === "user" ? "bg-blue-600 ml-auto text-white" : "bg-[#4A044E] text-white/90"
                  }`}
                >
                  {msg.text}
                </div>
              ))}
              {isSending && (
                <div className="bg-[#4A044E] p-3 rounded-lg max-w-[85%] flex items-center gap-2 text-white/60 text-sm">
                  <Loader2 className="w-4 h-4 animate-spin" /> Thinking…
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about the news…"
                className="flex-1 bg-white/10 p-3 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                onClick={handleSendMessage}
                disabled={isSending}
                className="p-3 bg-white/10 rounded-lg hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {isSending
                  ? <Loader2 className="w-5 h-5 text-white animate-spin" />
                  : <Send className="w-5 h-5 text-white" />
                }
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnchorPage;