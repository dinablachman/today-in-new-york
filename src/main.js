import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "./style.css";
import { dateKey, formatToday } from "./date.js";
import { FORECAST_URL, forecastSentence, parseForecast } from "./forecast.js";
import { iconSvg } from "./icons.js";
import { loadNwsForecast } from "./nws.js";
import { describeDay } from "./phrase.js";
import { describeWind } from "./wind.js";

const dateEl = document.querySelector("#date");
const reportEl = document.querySelector("#report");
const markEl = document.querySelector("#mark");

let shown = false;
let currentIcon = "";

function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

function setIcon(name) {
  if (name === currentIcon) return;
  currentIcon = name;
  markEl.innerHTML = iconSvg(name);
}

const CACHE_KEY = "ny-forecast";

function readCache(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    if (saved?.key === key && saved.temps && saved.hours?.length >= 8) return saved;
  } catch {
    return null;
  }
  return null;
}

function writeCache(key, parsed) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ key, hours: parsed.hours, temps: parsed.temps }));
  } catch {
    // The page still works for this visit if storage is blocked.
  }
}

async function fetchForecast() {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch(FORECAST_URL, {
        signal: controller.signal,
        cache: "no-store",
        referrerPolicy: "no-referrer",
      });
      if (!response.ok) throw new Error(`Forecast request failed (${response.status}).`);
      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 400));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

async function loadParsed(key) {
  try {
    const parsed = parseForecast(await fetchForecast(), key);
    if (parsed.temps && parsed.hours.length >= 8) return parsed;
  } catch {
    // Open-Meteo is down often enough that the weather service is the backup.
  }
  const backup = await loadNwsForecast(key);
  if (!backup.temps || backup.hours.length < 8) {
    throw new Error("The forecast for today is incomplete.");
  }
  return backup;
}

async function load() {
  const now = new Date();
  setText(dateEl, formatToday(now));

  const key = dateKey(now);
  try {
    const parsed = await loadParsed(key);
    const described = describeDay(parsed.hours);
    const wind = describeWind(parsed.hours);
    setText(reportEl, forecastSentence(described.phrase, parsed.temps.max, parsed.temps.min, wind));
    setIcon(described.icon);
    writeCache(key, parsed);
    shown = true;
  } catch {
    const cached = readCache(key);
    if (cached && !shown) {
      try {
        const described = describeDay(cached.hours);
        const wind = describeWind(cached.hours);
        setText(reportEl, forecastSentence(described.phrase, cached.temps.max, cached.temps.min, wind));
        setIcon(described.icon);
        shown = true;
        return;
      } catch {
        // A bad cache should not replace the error line.
      }
    }
    if (!shown) {
      setText(reportEl, "the forecast for new york didn't load");
      setIcon("");
    }
  }
}

load();
setInterval(load, 15 * 60 * 1000);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") load();
});
