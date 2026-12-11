export const API_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.PROD ? "/api" : "http://localhost:5000");

export const AUTH_CHANGE_EVENT = "yummigo-auth-change";
export const SETTINGS_CHANGE_EVENT = "yummigo-settings-change";
export const FAV_CHANGE_EVENT = "yummigo-fav-change";

export const DIFFICULTY_OPTIONS = ["Easy", "Medium", "Difficult"];
export const MEAL_TYPE_OPTIONS = ["Breakfast", "Lunch", "Dinner", "Snack", "Dessert"];

export const DEFAULT_SETTINGS = {
  defaultSort: "trending",
  preferredDifficulty: "all",
  quickCookOnly: false,
};

export const getSettings = () => {
  try {
    const raw = localStorage.getItem("yummigo_settings");
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
};

export const saveSettings = (next) => {
  const merged = { ...DEFAULT_SETTINGS, ...next };
  localStorage.setItem("yummigo_settings", JSON.stringify(merged));
  window.dispatchEvent(new Event(SETTINGS_CHANGE_EVENT));
  return merged;
};

export const parseCookMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== "string") return null;
  const text = timeStr.toLowerCase();
  let total = 0;
  const hrMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:hr|hrs|hour|hours|h)\b/);
  const minMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:min|mins|minute|minutes|m)\b/);
  if (hrMatch) total += parseFloat(hrMatch[1]) * 60;
  if (minMatch) total += parseFloat(minMatch[1]);
  if (!hrMatch && !minMatch) {
    const num = parseFloat(text);
    if (!Number.isNaN(num)) total = num;
  }
  return total > 0 ? total : null;
};

export const getImageUrl = (coverImage, fallbackImg) => {
  if (!coverImage || typeof coverImage !== "string") {
    return fallbackImg;
  }
  const trimmed = coverImage.trim();
  if (!trimmed) {
    return fallbackImg;
  }
  if (
    trimmed.startsWith("data:") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    return trimmed;
  }
  return `${API_URL}/images/${trimmed}`;
};

export const getAuthToken = () => localStorage.getItem("token") || "";

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setAuthSession = (token, user) => {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
};

export const clearAuthSession = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
};

export const getStoredFavourites = () => {
  try {
    const raw = localStorage.getItem("fav");
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveStoredFavourites = (items) => {
  localStorage.setItem("fav", JSON.stringify(items));
  window.dispatchEvent(new Event(FAV_CHANGE_EVENT));
};

export const extractApiError = (err, fallback = "Something went wrong. Please try again.") => {
  return (
    err?.response?.data?.error ||
    err?.response?.data?.message ||
    (err?.code === "ERR_NETWORK" ? "Cannot reach the server. Please check your connection." : null) ||
    fallback
  );
};
