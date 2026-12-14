const storageKey = "nextnews-search-results";

export function getSavedSearchResults() {
  try {
    const results = JSON.parse(sessionStorage.getItem(storageKey));
    return Array.isArray(results?.summaries) ? results : null;
  } catch {
    return null;
  }
}

export function saveSearchResults(results) {
  try {
    if (results) sessionStorage.setItem(storageKey, JSON.stringify(results));
    else sessionStorage.removeItem(storageKey);
  } catch {
    // The current search still works when browser storage is unavailable.
  }
}

export function saveBatchReviews(searchId, reviews) {
  const results = getSavedSearchResults();
  if (results?.id === searchId) saveSearchResults({ ...results, reviews });
}
