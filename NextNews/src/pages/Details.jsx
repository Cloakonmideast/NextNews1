// src/pages/Details.jsx
import { useLocation, Link } from "react-router-dom";
import React from "react";
import { useLanguage } from "../LanguageContext";

const NewsDetail = () => {
  const location = useLocation();
  const news = location.state?.news;

  // ── FIX: use translation + RTL for Urdu ──────────────────────────────────
  const { t, language } = useLanguage();
  const isRTL = language === "urdu";

  if (!news) {
    return (
      <div className="text-white text-center mt-20">
        Click the link to refer to source.
      </div>
    );
  }

  const { title, thumbnail, description, link, bias_label, rating } = news;

  return (
    <div
      className="min-h-screen bg-[#1E1B4B] p-6 text-white"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <div className="max-w-4xl mx-auto">
        {/* Title */}
        <h1 className="text-4xl font-bold text-center mb-6">{title}</h1>

        {/* Bias / rating badges */}
        {(bias_label || rating) && (
          <div className="flex justify-center gap-3 mb-4 flex-wrap">
            {bias_label && bias_label !== "Unknown" && (
              <span className="px-3 py-1 text-sm rounded-full bg-white/10 border border-white/20">
                Bias: {bias_label}
              </span>
            )}
            {rating && rating !== "N/A" && (
              <span className="px-3 py-1 text-sm rounded-full bg-yellow-500/20 border border-yellow-400/30 text-yellow-300">
                ⭐ {rating} / 5
              </span>
            )}
          </div>
        )}

        <hr className="border-t-2 border-white/30 mb-4" />

        {/* Thumbnail */}
        {thumbnail && (
          <div className="bg-[#5B2A89] p-2 rounded-xl shadow-lg mx-auto max-w-md mb-6">
            <img
              src={thumbnail}
              alt={title}
              className="w-full h-96 object-cover rounded-lg"
            />
          </div>
        )}

        <hr className="border-t-2 border-white/30 mb-4" />

        {/* Description */}
        <p className="mt-4 text-lg text-center">
          {description || "Click the link to refer to the source."}
        </p>

        {/* Read full article */}
        {link && (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 mt-4 block text-center hover:underline"
          >
            Read Full Article →
          </a>
        )}

        {/* Go Back — uses translation */}
        <Link
          to="/demo"
          className="block mt-6 bg-blue-600 hover:bg-blue-700 text-white text-center py-2 rounded transition"
        >
          {t("goBack")}
        </Link>
      </div>
    </div>
  );
};

export default NewsDetail;