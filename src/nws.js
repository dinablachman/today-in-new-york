const POINT_URL = "https://api.weather.gov/points/40.7128,-74.006";
const TIME_ZONE = "America/New_York";

const zonedHour = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});

export function codeFromForecast(text) {
  const phrase = String(text || "").toLowerCase();
  if (!phrase) return null;
  if (phrase.includes("thunder")) return phrase.includes("heavy") ? 99 : 95;
  if (phrase.includes("sleet") || phrase.includes("ice pellet")) return 67;
  if (phrase.includes("freezing")) return phrase.includes("drizzle") ? 56 : 66;
  if (phrase.includes("snow") || phrase.includes("flurr")) {
    if (phrase.includes("heavy")) return 75;
    if (phrase.includes("light") || phrase.includes("slight")) return 71;
    return 73;
  }
  if (phrase.includes("drizzle")) return phrase.includes("heavy") ? 55 : 51;
  if (phrase.includes("shower")) {
    if (phrase.includes("heavy")) return 82;
    if (phrase.includes("light") || phrase.includes("slight")) return 80;
    return 81;
  }
  if (phrase.includes("rain")) {
    if (phrase.includes("heavy")) return 65;
    if (phrase.includes("light") || phrase.includes("slight") || phrase.includes("chance")) return 61;
    return 63;
  }
  if (phrase.includes("fog") || phrase.includes("mist")) return 45;
  if (phrase.includes("mostly cloudy")) return 3;
  if (phrase.includes("partly")) return 2;
  if (phrase.includes("cloudy") || phrase.includes("overcast")) return 3;
  if (phrase.includes("sunny") || phrase.includes("clear")) return 1;
  return 2;
}

function codeFromSky(percent) {
  if (percent <= 30) return 1;
  if (percent <= 70) return 2;
  return 3;
}

function codeFromWeather(entry) {
  if (!entry || !entry.weather) return null;
  const coverage = entry.coverage || "";
  if (coverage === "slight_chance" || coverage === "chance") return null;
  const name = String(entry.weather).replaceAll("_", " ");
  const intensity = entry.intensity ? `${entry.intensity} ` : "";
  return codeFromForecast(`${intensity}${name}`);
}

function durationHours(duration) {
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(duration || "");
  if (!match) return 0;
  return Number(match[1] || 0) * 24 + Number(match[2] || 0) + (Number(match[3] || 0) >= 30 ? 1 : 0);
}

function localStamp(date) {
  const bag = {};
  for (const part of zonedHour.formatToParts(date)) bag[part.type] = part.value;
  let hour = Number(bag.hour);
  if (hour === 24) hour = 0;
  return {
    key: `${bag.year}-${bag.month}-${bag.day}`,
    hour,
  };
}

function hoursOf(validTime) {
  const [startIso, duration] = String(validTime || "").split("/");
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) return [];
  const count = Math.min(durationHours(duration), 24 * 8);
  const stamps = [];
  for (let i = 0; i < count; i += 1) {
    stamps.push(localStamp(new Date(start.getTime() + i * 60 * 60 * 1000)));
  }
  return stamps;
}

function fill(slots, key, values, apply) {
  for (const sample of values ?? []) {
    if (sample?.value == null) continue;
    for (const stamp of hoursOf(sample.validTime)) {
      if (stamp.key !== key) continue;
      const slot = slots[stamp.hour] ?? { hour: stamp.hour };
      apply(slot, sample.value);
      slots[stamp.hour] = slot;
    }
  }
}

function celsiusToFahrenheit(celsius) {
  return (celsius * 9) / 5 + 32;
}

function kmhToMph(speed) {
  return speed * 0.621371;
}

export function forecastFromNws(grid, hourly, key) {
  const props = grid?.properties ?? {};
  const slots = Array.from({ length: 24 }, () => null);
  const temps = [];

  fill(slots, key, props.skyCover?.values, (slot, value) => {
    if (slot.code == null) slot.code = codeFromSky(value);
  });
  fill(slots, key, props.weather?.values, (slot, value) => {
    const entry = Array.isArray(value) ? value.find((item) => item?.weather) : null;
    const code = codeFromWeather(entry);
    if (code != null) slot.code = code;
  });
  fill(slots, key, props.windSpeed?.values, (slot, value) => {
    slot.wind = kmhToMph(value);
  });
  fill(slots, key, props.windGust?.values, (slot, value) => {
    slot.gust = kmhToMph(value);
  });
  fill(slots, key, props.temperature?.values, (slot, value) => {
    temps.push(celsiusToFahrenheit(value));
  });

  for (const period of hourly?.properties?.periods ?? []) {
    const stamp = localStamp(new Date(period.startTime));
    if (stamp.key !== key) continue;
    const code = codeFromForecast(period.shortForecast);
    if (code == null) continue;
    const slot = slots[stamp.hour] ?? { hour: stamp.hour };
    slot.hour = stamp.hour;
    slot.code = code;
    if (!Number.isFinite(slot.wind)) {
      const speed = Number(String(period.windSpeed || "").match(/\d+(\.\d+)?/g)?.at(-1));
      if (Number.isFinite(speed)) slot.wind = speed;
    }
    slots[stamp.hour] = slot;
  }

  const hours = slots.filter((slot) => slot && Number.isFinite(slot.code));
  if (!temps.length) {
    for (const period of hourly?.properties?.periods ?? []) {
      const stamp = localStamp(new Date(period.startTime));
      if (stamp.key !== key || typeof period.temperature !== "number") continue;
      temps.push(period.temperature);
    }
  }
  if (!temps.length) return { hours, temps: null };

  return {
    hours,
    temps: {
      max: Math.round(Math.max(...temps)),
      min: Math.round(Math.min(...temps)),
    },
  };
}

async function readJson(url) {
  const response = await fetch(url, {
    headers: { Accept: "application/geo+json" },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Weather request failed (${response.status}).`);
  return response.json();
}

export async function loadNwsForecast(key) {
  const point = await readJson(POINT_URL);
  const gridUrl = point?.properties?.forecastGridData;
  const hourlyUrl = point?.properties?.forecastHourly;
  if (!gridUrl || !hourlyUrl) throw new Error("Weather office lookup failed.");
  const [grid, hourly] = await Promise.all([readJson(gridUrl), readJson(hourlyUrl)]);
  return forecastFromNws(grid, hourly, key);
}
