import { useState } from "react";
import PropTypes from "prop-types";
import { apiRequest } from "../api";

const labels = {
  loaded_language: "Loaded language",
  headline_body_mismatch: "Headline–body mismatch",
  unclear_attribution: "Unclear attribution",
};

const statusMessages = {
  insufficient_text: "Insufficient article text. The publisher may restrict access.",
  unavailable: "Analysis unavailable. Try again later.",
  rate_limited: "Gemini’s quota limit was reached. Try again when your quota is available.",
};

function ReviewResult({ review }) {
  if (review.status !== "reviewed") {
    return <p className="text-sm text-white/60">{statusMessages[review.status]}</p>;
  }

  return (
    <>
      {review.body_is_excerpt && (
        <p className="mb-3 text-sm text-white/60">Only the opening portion of this article was reviewed.</p>
      )}
      {review.partial && (
        <p className="mb-3 text-sm text-white/60">Some findings could not be verified against the article text.</p>
      )}
      {review.findings.length === 0 ? (
        <p className="text-sm text-white/60">No clear examples from the review criteria were found.</p>
      ) : (
        <ul className="space-y-4">
          {review.findings.map((finding, index) => (
            <li key={index}>
              <p className="text-sm font-medium text-white/90">{labels[finding.type]}</p>
              <p className="mt-1 text-sm text-white/65">{finding.explanation}</p>
              {finding.evidence.map(({ location, quote }, quoteIndex) => (
                <blockquote key={quoteIndex} dir="auto" className="mt-2 border-s-2 border-amber-400/35 ps-3 text-sm">
                  <span className="me-2 text-xs text-white/55">{location === "headline" ? "Headline" : "Article body"}</span>
                  <mark className="rounded bg-amber-400/15 px-1 text-amber-100">“{quote}”</mark>
                </blockquote>
              ))}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const reviewType = PropTypes.shape({
  status: PropTypes.string.isRequired,
  body_is_excerpt: PropTypes.bool,
  partial: PropTypes.bool,
  findings: PropTypes.arrayOf(PropTypes.shape({
    type: PropTypes.string.isRequired,
    explanation: PropTypes.string.isRequired,
    evidence: PropTypes.arrayOf(PropTypes.shape({
      location: PropTypes.string.isRequired,
      quote: PropTypes.string.isRequired,
    })).isRequired,
  })),
});

ReviewResult.propTypes = { review: reviewType.isRequired };

export default function FramingReview({ articles, batch = false, initialReviews = [], onReviewsChange }) {
  const [reviews, setReviews] = useState(initialReviews);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function analyze() {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/analyze_framing", {
        body: {
          articles: articles.map(({ title, link }) => ({ title: title || "", link })),
        },
      });
      if (!Array.isArray(data.reviews)) {
        throw new Error("Could not complete framing analysis.");
      }
      setReviews(data.reviews);
      onReviewsChange?.(data.reviews);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  const canReview = reviews.length === 0 || reviews.some(
    ({ status }) => status === "unavailable" || status === "rate_limited",
  );
  const buttonLabel = batch
    ? `Review ${articles.length} search result${articles.length === 1 ? "" : "s"}`
    : "Review article";

  return (
    <section className="glass-card mt-6 rounded-xl border border-white/10 p-5">
      <h2 className="text-base font-semibold text-white/90">Framing analysis</h2>
      <p className="mt-1 text-sm text-white/65">
        Checks for loaded language, headline–body mismatches, and unclear attribution.
      </p>
      {canReview && (
        <button
          type="button"
          disabled={loading}
          onClick={analyze}
          className="mt-4 rounded-lg border border-blue-500/25 bg-blue-500/10 px-4 py-2 text-sm font-medium text-blue-300 hover:bg-blue-500/20 disabled:opacity-60"
        >
          {loading ? "Reviewing…" : reviews.length > 0 ? "Retry review" : buttonLabel}
        </button>
      )}
      <div aria-live="polite" aria-busy={loading}>
        {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
        {reviews.map((review) => (
          <div key={review.id} className="mt-5 border-t border-white/10 pt-4">
            {batch && (
              <h3 className="mb-2 text-sm font-semibold text-white/90">
                {articles[review.id]?.title}
              </h3>
            )}
            <ReviewResult review={review} />
          </div>
        ))}
      </div>
    </section>
  );
}

FramingReview.propTypes = {
  articles: PropTypes.arrayOf(PropTypes.shape({
    title: PropTypes.string,
    link: PropTypes.string.isRequired,
  })).isRequired,
  batch: PropTypes.bool,
  initialReviews: PropTypes.arrayOf(reviewType.isRequired),
  onReviewsChange: PropTypes.func,
};
