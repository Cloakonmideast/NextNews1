import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { requestFramingReviews } from "../api";

export default function PrepareFeedReviews({ articles }) {
  const request = useRef(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [complete, setComplete] = useState(false);

  useEffect(() => () => request.current?.abort(), []);

  async function prepare() {
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setMessage("");
    try {
      const reviews = await requestFramingReviews(articles, { feed: true, signal: controller.signal });
      const ready = reviews.filter(({ status }) => status === "reviewed").length;
      const unreadable = reviews.filter(({ status }) => status === "insufficient_text").length;
      const rateLimited = reviews.some(({ status }) => status === "rate_limited");
      const unavailable = reviews.length - ready - unreadable;
      setComplete(ready === articles.length);
      const details = [`${ready} of ${articles.length} reviews ready. Open an article to view its review.`];
      if (unreadable) details.push(`Couldn't read enough text for ${unreadable}.`);
      if (rateLimited) details.push("Gemini's quota was reached. Try again when quota is available.");
      else if (unavailable) details.push(`${unavailable} couldn't be reviewed. Try again later.`);
      setMessage(details.join(" "));
    } catch (error) {
      if (!controller.signal.aborted) setMessage(error.message);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      {!complete && (
        <button
          type="button"
          disabled={busy}
          onClick={prepare}
          className="rounded-lg border border-blue-500/25 bg-blue-500/10 px-4 py-2 text-sm font-medium text-blue-300 hover:bg-blue-500/20 disabled:opacity-60"
        >
          {busy ? "Preparing reviews…" : `Prepare reviews for all ${articles.length} stories`}
        </button>
      )}
      <p role="status" className="text-sm text-white/60">{message}</p>
    </div>
  );
}

PrepareFeedReviews.propTypes = {
  articles: PropTypes.arrayOf(PropTypes.shape({
    title: PropTypes.string,
    link: PropTypes.string.isRequired,
  })).isRequired,
};
