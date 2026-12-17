(() => {
  const readWindowPrefs = () => {
    try {
      if (window.name && window.name.startsWith("book-prefs:")) {
        return JSON.parse(window.name.slice("book-prefs:".length)) || {};
      }
    } catch (error) {
      // повреждённое значение в window.name — игнорируем
    }
    return {};
  };

  const readPref = (key) => {
    try {
      const value = localStorage.getItem(key);
      if (value) return value;
    } catch (error) {
      // localStorage может быть недоступен при открытии file://
    }
    try {
      const value = sessionStorage.getItem(key);
      if (value) return value;
    } catch (error) {
      // sessionStorage тоже может быть недоступен
    }
    const windowPrefs = readWindowPrefs();
    if (windowPrefs[key]) return windowPrefs[key];
    try {
      const match = document.cookie.match(new RegExp(`(?:^|; )${key}=([^;]*)`));
      if (match) return decodeURIComponent(match[1]);
    } catch (error) {
      // cookies могут быть недоступны
    }
    return null;
  };

  const themes = [
    "paper", "sea", "plum", "terracotta", "slate",
    "everforest", "miasma", "nord", "gruvbox", "kanagawa",
  ];
  const styles = ["classic", "brutalist", "soft-brutalist"];

  const params = new URLSearchParams(window.location.search);
  const pick = (key, allowed, fallback) => {
    const fromUrl = params.get(key);
    if (fromUrl && allowed.includes(fromUrl)) return fromUrl;
    const fromStorage = readPref(key);
    if (fromStorage && allowed.includes(fromStorage)) return fromStorage;
    return fallback;
  };

  document.documentElement.dataset.style = pick("style", styles, "classic");
  document.documentElement.dataset.theme = pick("theme", themes, "paper");
})();
