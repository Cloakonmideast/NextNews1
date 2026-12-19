const key = "nextnews-anchor-settings";
const defaults = { speed: 1, volume: 80 };

export function getAnchorSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return {
      speed: saved?.speed >= 0.7 && saved.speed <= 1.2 ? Number(saved.speed) : defaults.speed,
      volume: saved?.volume >= 0 && saved.volume <= 100 ? Number(saved.volume) : defaults.volume,
    };
  } catch {
    return defaults;
  }
}

export function saveAnchorSettings(settings) {
  localStorage.setItem(key, JSON.stringify(settings));
}
