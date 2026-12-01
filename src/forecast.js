export const FORECAST_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=40.7128&longitude=-74.006&hourly=weather_code,wind_speed_10m,wind_gusts_10m&daily=temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FNew_York&forecast_days=2";

export function parseForecast(data, key) {
  const hours = [];
  const times = data?.hourly?.time ?? [];
  const codes = data?.hourly?.weather_code ?? [];
  const winds = data?.hourly?.wind_speed_10m ?? [];
  const gusts = data?.hourly?.wind_gusts_10m ?? [];

  for (let i = 0; i < times.length; i += 1) {
    const time = times[i];
    if (typeof time !== "string" || !time.startsWith(key)) continue;
    const code = codes[i];
    if (typeof code !== "number") continue;
    const hour = { hour: Number(time.slice(11, 13)), code };
    if (typeof winds[i] === "number") hour.wind = winds[i];
    if (typeof gusts[i] === "number") hour.gust = gusts[i];
    hours.push(hour);
  }

  const days = data?.daily?.time ?? [];
  const index = days.indexOf(key);
  if (index < 0) return { hours, temps: null };

  const max = data.daily.temperature_2m_max?.[index];
  const min = data.daily.temperature_2m_min?.[index];
  if (typeof max !== "number" || typeof min !== "number") return { hours, temps: null };

  return {
    hours,
    temps: { max: Math.round(max), min: Math.round(min) },
  };
}

export function forecastSentence(phrase, high, low, wind = null) {
  const windClause = wind ? `, ${wind}` : "";
  return `it is ${phrase}${windClause}, with a high of ${high}° and a low of ${low}°`;
}
