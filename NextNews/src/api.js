const apiBase = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");

export const apiUrl = (path) => `${apiBase}${path}`;

export async function apiRequest(path, { body, signal } = {}) {
  const response = await fetch(apiUrl(path), {
    signal,
    ...(body && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new Error(data?.error || "NextNews could not complete the request.");
  }
  return data;
}

export const searchId = () => sessionStorage.getItem("nextnews-search");
export const rememberSearch = (id) => sessionStorage.setItem("nextnews-search", id);

export async function requestFramingReviews(articles, { feed = false, signal } = {}) {
  const { reviews } = await apiRequest(feed ? "/analyze_feed_framing" : "/analyze_framing", {
    body: {
      articles: articles.map(({ title, link }) => ({ title: title || "", link })),
      search_id: searchId(),
    },
    signal,
  });
  if (!Array.isArray(reviews)) throw new Error("Could not complete framing analysis.");
  return reviews;
}
