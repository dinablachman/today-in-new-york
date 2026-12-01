// Daytime wind only. A breeze stays out of the sentence.
const DAY_START = 6;
const DAY_END = 20;

export function describeWind(hours) {
  const daytime = (hours ?? []).filter(
    (hour) => hour.hour >= DAY_START && hour.hour <= DAY_END && Number.isFinite(hour.wind),
  );
  if (daytime.length < 4) return null;

  const speeds = daytime.map((hour) => hour.wind);
  const gusts = daytime.map((hour) => (Number.isFinite(hour.gust) ? hour.gust : hour.wind));
  const peak = Math.max(...speeds);
  const peakGust = Math.max(...gusts);
  const hoursAt20 = speeds.filter((speed) => speed >= 20).length;
  const gustyHours = gusts.filter((gust) => gust >= 35).length;
  const significant = hoursAt20 >= 3 || peak >= 25 || gustyHours >= 3 || peakGust >= 45;
  if (!significant) return null;
  if (peak >= 30 || peakGust >= 50) return "and very windy";
  if (peak < 20) return "and gusty";
  return "and windy";
}
