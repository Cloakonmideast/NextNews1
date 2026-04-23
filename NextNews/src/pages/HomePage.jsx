// src/pages/HomePage.jsx
import React, { useEffect, useState } from "react";
import { Search, Star, StarHalf, StarOff, Globe, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useLanguage } from "../LanguageContext";

const BASE = "http://localhost:5000";

const Homepage = () => {
  const { language, setLanguage, t } = useLanguage();

  const [q, setQ]                   = useState("");
  const [featuredNews, setFeaturedNews] = useState([]);
  const [summaries, setSummaries]   = useState([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingTrending, setLoadingTrending] = useState(true);
  const [searchError, setSearchError] = useState("");

  // RTL support for Urdu
  const isRTL = language === "urdu";

  const renderStars = (rating) => {
    if (!rating || rating === 0 || rating === "N/A") {
      return <span className="text-gray-400 text-sm">N/A</span>;
    }
    const numericRating = parseFloat(rating);
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      if (i <= numericRating) {
        stars.push(<Star key={i} className="text-yellow-400 w-4 h-4" />);
      } else if (i - 0.5 <= numericRating) {
        stars.push(<StarHalf key={i} className="text-yellow-400 w-4 h-4" />);
      } else {
        stars.push(<StarOff key={i} className="text-gray-400 w-4 h-4" />);
      }
    }
    return stars;
  };

  const fetchTrendingNews = async (lang = language) => {
    setLoadingTrending(true);
    try {
      // ── FIX: pass language as query param ──────────────────────────────────
      const response = await axios.get(
        `${BASE}/extract_top_trending_news?language=${lang}`
      );
      setFeaturedNews(response.data);
    } catch (error) {
      console.error("Error fetching trending news:", error);
    } finally {
      setLoadingTrending(false);
    }
  };

  // Re-fetch trending news whenever language changes
  useEffect(() => {
    fetchTrendingNews(language);
  }, [language]);

  // ── FIX: full 4-step pipeline chained in order ────────────────────────────
  const handleSearch = async () => {
    if (!q.trim()) return;

    setLoadingSearch(true);
    setSearchError("");
    setSummaries([]);

    try {
      // Step 1 — Scrape (now also chains extract_titles + extract_content internally)
      await axios.post(`${BASE}/scrape`, { q, language });

      // Step 2 — Summarize (pass language for translated summaries)
      const res = await axios.post(`${BASE}/summarize_news`, { language });
      setSummaries(res.data.summaries || []);

      // Scroll to results
      setTimeout(() => {
        document.getElementById("summaries-section")?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (error) {
      console.error("Error in search pipeline:", error);
      setSearchError(
        error.response?.data?.error || "Something went wrong. Please try again."
      );
    } finally {
      setLoadingSearch(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSearch();
  };

  const newsCategories = [
    { name: t("politics"),      count: "24" },
    { name: t("sports"),        count: "18" },
    { name: t("entertainment"), count: "15" },
    { name: t("technology"),    count: "20" },
  ];

  const languages = [
    "English", "Hindi", "Tamil", "Telugu", "Kannada",
    "Malayalam", "Bengali", "Marathi", "Punjabi",
    "Gujarati", "Odia", "Urdu",
  ];

  return (
    <div
      className="min-h-screen bg-[#1A1A1A]"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* ── Header ── */}
      <div className="p-6 max-w-3xl mx-auto text-center">
        <h1 className="text-3xl font-bold mb-4">{t("title")}</h1>
        <p className="text-white/70 mb-6">{t("subtitle")}</p>
      </div>

      {/* ── Search Bar ── */}
      <div className="p-4">
        <div className="relative max-w-2xl mx-auto space-y-4">

          {/* Language Dropdown */}
          <div className="relative">
            <Globe className={`absolute ${isRTL ? "right-3" : "left-3"} top-3.5 text-white/60 w-5 h-5`} />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className={`w-full p-3 ${isRTL ? "pr-10" : "pl-10"} rounded-lg bg-white/10 text-white border border-white/20 appearance-none focus:outline-none focus:border-blue-500 cursor-pointer`}
            >
              {languages.map((lang) => (
                <option key={lang} value={lang.toLowerCase()} className="bg-[#1A1A1A] text-white">
                  {lang}
                </option>
              ))}
            </select>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className={`absolute ${isRTL ? "right-3" : "left-3"} top-3.5 text-white/60 w-5 h-5`} />
            <input
              type="text"
              placeholder={t("searchPlaceholder")}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={handleKeyDown}
              className={`w-full p-3 ${isRTL ? "pr-10" : "pl-10"} rounded-lg bg-white/10 text-white border border-white/20 focus:outline-none focus:border-blue-500`}
            />
          </div>

          <button
            onClick={handleSearch}
            disabled={loadingSearch}
            className="w-full p-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition duration-300 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loadingSearch ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Fetching & Summarizing…</span>
              </>
            ) : (
              t("searchBtn")
            )}
          </button>

          {searchError && (
            <p className="text-red-400 text-sm text-center">{searchError}</p>
          )}
        </div>
      </div>

      {/* ── Categories ── */}
      <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto mt-4">
        {newsCategories.map((category) => (
          <div key={category.name} className="bg-[#3B0764] p-4 rounded-lg text-white">
            <h3 className="font-bold">{category.name}</h3>
            <p className="text-sm text-white/60">{category.count} {t("stories")}</p>
          </div>
        ))}
      </div>

      {/* ── Search Summaries (appears after search) ── */}
      {summaries.length > 0 && (
        <div id="summaries-section" className="p-4 max-w-4xl mx-auto mt-6">
          <h2 className="text-white text-xl font-bold mb-4">
            📰 Summaries — {q}
          </h2>
          <div className="space-y-4">
            {summaries.map((item, index) => (
              <div
                key={index}
                className="bg-[#1E1B4B] border border-white/10 p-5 rounded-xl text-white shadow-md"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="font-semibold text-blue-300 text-base leading-snug">{item.title}</h3>
                  {item.bias_label && item.bias_label !== "Unknown" && (
                    <span className="shrink-0 px-2 py-0.5 text-xs rounded-full bg-white/10 border border-white/20 text-white/70">
                      {item.bias_label}
                    </span>
                  )}
                </div>
                <p className="text-white/80 text-sm leading-relaxed whitespace-pre-wrap">
                  {item.summary}
                </p>
                {item.bias_reason && (
                  <p className="mt-2 text-xs text-white/40 italic">{item.bias_reason}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Trending News ── */}
      <div className="p-4 max-w-4xl mx-auto mt-4">
        <h2 className="text-white text-xl font-bold mb-4">{t("trending")}</h2>
        <div className="space-y-4">
          {loadingTrending ? (
            <p className="text-white/60 text-center py-8">{t("loading")}</p>
          ) : featuredNews.length > 0 ? (
            featuredNews.map((news, index) => (
              <Link key={index} to={`/news/${index}`} state={{ news }}>
                <div className="bg-[#3B0764] p-4 rounded-lg text-white flex cursor-pointer hover:bg-[#5B2A89] transition shadow-md mb-3">
                  <img
                    src={news.thumbnail || "https://via.placeholder.com/150"}
                    alt={news.title}
                    className="w-24 h-24 object-cover rounded-lg mr-4 shrink-0"
                  />
                  <div className="flex-1 flex flex-col justify-center">
                    <h3 className="font-bold mb-2 line-clamp-2">{news.title}</h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center space-x-1">
                        {renderStars(news.rating)}
                      </div>
                      {news.rating && news.rating !== "N/A" && (
                        <span className="text-gray-300 text-sm">({news.rating})</span>
                      )}
                      {news.bias_label && news.bias_label !== "Unknown" && (
                        <span className="px-2 py-0.5 text-xs rounded-full bg-white/20 text-white border border-white/30">
                          Bias: {news.bias_label}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <p className="text-white/60 text-center py-8">No trending news available.</p>
          )}
        </div>
      </div>

      {/* ── Bottom Buttons ── */}
      <div className="flex justify-center space-x-4 mt-6 pb-10">
        <Link to="/demo/anchor">
          <button className="px-6 py-3 bg-[#4A044E] hover:bg-[#5B2A89] text-white font-semibold rounded-xl transition cursor-pointer">
            {t("meetAnchor")}
          </button>
        </Link>
        <Link to="/">
          <button className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl transition cursor-pointer">
            {t("goBack")}
          </button>
        </Link>
      </div>
    </div>
  );
};

export default Homepage;