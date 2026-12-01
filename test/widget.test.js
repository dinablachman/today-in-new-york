import assert from "node:assert/strict";
import test from "node:test";
import { dateKey, formatToday } from "../src/date.js";
import { forecastSentence, parseForecast } from "../src/forecast.js";
import { codeFromForecast, forecastFromNws } from "../src/nws.js";
import { describeDay } from "../src/phrase.js";
import { describeWind } from "../src/wind.js";

function day(code) {
  return Array.from({ length: 24 }, (_, hour) => ({ hour, code }));
}

function setHours(hours, start, end, code) {
  return hours.map((hour) =>
    hour.hour >= start && hour.hour <= end ? { hour: hour.hour, code } : hour,
  );
}

test("formats the new york date in lowercase with an ordinal", () => {
  assert.equal(formatToday(new Date("2026-11-30T17:00:00Z")), "monday, november 30th, 2026");
  assert.equal(formatToday(new Date("2026-12-01T04:30:00Z")), "monday, november 30th, 2026");
  assert.equal(formatToday(new Date("2026-12-01T05:00:00Z")), "tuesday, december 1st, 2026");
  assert.match(formatToday(new Date("2026-03-02T17:00:00Z")), /march 2nd/);
  assert.match(formatToday(new Date("2026-03-03T17:00:00Z")), /march 3rd/);
  assert.match(formatToday(new Date("2026-03-04T17:00:00Z")), /march 4th/);
  assert.match(formatToday(new Date("2026-03-11T17:00:00Z")), /march 11th/);
  assert.match(formatToday(new Date("2026-03-12T17:00:00Z")), /march 12th/);
  assert.match(formatToday(new Date("2026-03-13T17:00:00Z")), /march 13th/);
  assert.match(formatToday(new Date("2026-03-21T17:00:00Z")), /march 21st/);
  assert.match(formatToday(new Date("2026-03-22T17:00:00Z")), /march 22nd/);
  assert.match(formatToday(new Date("2026-03-23T17:00:00Z")), /march 23rd/);
});

test("builds the new york date key", () => {
  assert.equal(dateKey(new Date("2026-11-30T17:00:00Z")), "2026-11-30");
  assert.equal(dateKey(new Date("2026-12-01T04:30:00Z")), "2026-11-30");
});

test("writes the forecast sentence in the widget's voice", () => {
  assert.equal(
    forecastSentence("raining all day", 56, 45),
    "it is raining all day, with a high of 56° and a low of 45°",
  );
});

test("parses an open-meteo day and rounds the high and low", () => {
  const parsed = parseForecast(
    {
      hourly: {
        time: ["2026-11-30T00:00", "2026-11-30T01:00", "2026-12-01T00:00"],
        weather_code: [3, 61, 0],
      },
      daily: {
        time: ["2026-11-30", "2026-12-01"],
        temperature_2m_max: [57.7, 45.3],
        temperature_2m_min: [38.6, 33.5],
      },
    },
    "2026-11-30",
  );
  assert.deepEqual(parsed.hours, [
    { hour: 0, code: 3 },
    { hour: 1, code: 61 },
  ]);
  assert.deepEqual(parsed.temps, { max: 58, min: 39 });
});

test("describes a full day of one kind of weather", () => {
  assert.deepEqual(describeDay(day(63)), { phrase: "raining all day", icon: "rain" });
  assert.deepEqual(describeDay(day(61)), { phrase: "light rain all day", icon: "rain" });
  assert.deepEqual(describeDay(day(65)), { phrase: "heavy rain all day", icon: "rain" });
  assert.deepEqual(describeDay(day(0)), { phrase: "sunny all day", icon: "sun" });
  assert.deepEqual(describeDay(day(1)), { phrase: "sunny all day", icon: "sun" });
  assert.deepEqual(describeDay(day(2)), { phrase: "partly cloudy all day", icon: "partly" });
  assert.deepEqual(describeDay(day(3)), { phrase: "cloudy all day", icon: "cloud" });
  assert.deepEqual(describeDay(day(45)), { phrase: "foggy all day", icon: "fog" });
  assert.deepEqual(describeDay(day(51)), { phrase: "a light drizzle all day", icon: "drizzle" });
  assert.deepEqual(describeDay(day(53)), { phrase: "drizzling all day", icon: "drizzle" });
  assert.deepEqual(describeDay(day(71)), { phrase: "light snow all day", icon: "snow" });
  assert.deepEqual(describeDay(day(73)), { phrase: "snowing all day", icon: "snow" });
  assert.deepEqual(describeDay(day(75)), { phrase: "heavy snow all day", icon: "snow" });
  assert.deepEqual(describeDay(day(95)), { phrase: "thunderstorms all day", icon: "storm" });
  assert.deepEqual(describeDay(day(66)), { phrase: "freezing rain all day", icon: "rain" });
  assert.deepEqual(describeDay(day(80)), { phrase: "showery all day", icon: "rain" });
});

test("describes a rainy morning that clears", () => {
  let hours = day(0);
  hours = setHours(hours, 0, 9, 63);
  hours = setHours(hours, 10, 12, 3);
  assert.deepEqual(describeDay(hours), {
    phrase: "rainy in the morning, clearing up by the afternoon",
    icon: "partly",
  });
});

test("describes rain early, then a cloudy day", () => {
  const codes = [3, 3, 61, 61, 63, 61, 51, 61, 3, 3, 3, 3, 3, 3, 0, 1, 3, 3, 3, 2, 0, 0, 0, 0];
  const hours = codes.map((code, hour) => ({ hour, code }));
  assert.deepEqual(describeDay(hours), {
    phrase: "rainy in the morning, then mostly cloudy",
    icon: "cloud",
  });
  assert.equal(
    forecastSentence("rainy in the morning, then mostly cloudy", 58, 39),
    "it is rainy in the morning, then mostly cloudy, with a high of 58° and a low of 39°",
  );
});

test("describes a dry morning and a wet afternoon or evening", () => {
  let rainyAfternoon = day(0);
  rainyAfternoon = setHours(rainyAfternoon, 12, 20, 63);
  assert.deepEqual(describeDay(rainyAfternoon), {
    phrase: "sunny in the morning, and rainy by the afternoon",
    icon: "rain",
  });

  let stormyEvening = day(0);
  stormyEvening = setHours(stormyEvening, 18, 22, 95);
  assert.deepEqual(describeDay(stormyEvening), {
    phrase: "sunny most of the day, and stormy this evening",
    icon: "storm",
  });
});

test("describes sky changes with no precipitation", () => {
  let clearing = day(0);
  clearing = setHours(clearing, 0, 11, 3);
  assert.deepEqual(describeDay(clearing), {
    phrase: "cloudy in the morning, clearing up by the afternoon",
    icon: "partly",
  });

  let clouding = day(3);
  clouding = setHours(clouding, 0, 11, 0);
  assert.deepEqual(describeDay(clouding), {
    phrase: "sunny in the morning, clouding over by the afternoon",
    icon: "partly",
  });

  let fogThenSun = day(0);
  fogThenSun = setHours(fogThenSun, 0, 10, 45);
  assert.deepEqual(describeDay(fogThenSun), {
    phrase: "foggy in the morning, clearing up by the afternoon",
    icon: "partly",
  });
});

test("describes showers, brief rain, and a change from snow to rain", () => {
  const scattered = day(1).map((hour) =>
    hour.hour >= 8 && hour.hour <= 18 && hour.hour % 2 === 0 ? { hour: hour.hour, code: 80 } : hour,
  );
  assert.deepEqual(describeDay(scattered), { phrase: "scattered showers", icon: "rain" });

  let brief = day(0);
  brief = setHours(brief, 15, 15, 80);
  assert.deepEqual(describeDay(brief), {
    phrase: "mostly sunny aside from a brief shower in the afternoon",
    icon: "sun",
  });

  let changing = day(3);
  changing = setHours(changing, 6, 10, 73);
  changing = setHours(changing, 12, 16, 63);
  assert.deepEqual(describeDay(changing), {
    phrase: "snow in the morning, changing to rain by the afternoon",
    icon: "rain",
  });
});

function windDay(speed, gust) {
  return Array.from({ length: 24 }, (_, hour) => ({ hour, wind: speed, gust }));
}

test("mentions wind only when the daytime wind is significant", () => {
  assert.equal(describeWind(windDay(8, 14)), null);
  assert.equal(describeWind(windDay(16, 28)), null);

  const today = [
    [6, 21],
    [9, 20],
    [9, 24],
    [12, 35],
    [6, 18],
    [12, 31],
    [12, 31],
    [12, 35],
    [11, 33],
    [11, 26],
    [10, 26],
    [11, 25],
    [14, 27],
    [17, 30],
    [19, 31],
    [17, 31],
    [11, 27],
    [13, 26],
    [13, 29],
    [16, 30],
    [7, 26],
    [5, 21],
    [7, 21],
    [6, 21],
  ].map(([wind, gust], hour) => ({ hour, wind, gust }));
  assert.equal(describeWind(today), null);

  let windy = windDay(10, 18);
  windy = windy.map((hour) =>
    hour.hour >= 11 && hour.hour <= 16 ? { ...hour, wind: 22, gust: 32 } : hour,
  );
  assert.equal(describeWind(windy), "and windy");
  assert.equal(describeWind(windDay(32, 48)), "and very windy");

  let gusty = windDay(12, 20);
  gusty = gusty.map((hour) =>
    hour.hour >= 12 && hour.hour <= 16 ? { ...hour, wind: 14, gust: 40 } : hour,
  );
  assert.equal(describeWind(gusty), "and gusty");

  const overnight = windDay(8, 14).map((hour) =>
    hour.hour <= 4 ? { ...hour, wind: 40, gust: 55 } : hour,
  );
  assert.equal(describeWind(overnight), null);

  const sunnyAndWindy = day(0).map((hour) => ({ ...hour, wind: 24, gust: 36 }));
  assert.equal(describeDay(sunnyAndWindy).phrase, "sunny all day");
  assert.equal(
    forecastSentence("sunny all day", 60, 48, describeWind(sunnyAndWindy)),
    "it is sunny all day, and windy, with a high of 60° and a low of 48°",
  );
});

test("reads a weather service forecast when the primary feed is down", () => {
  assert.equal(codeFromForecast("Mostly Sunny"), 1);
  assert.equal(codeFromForecast("Partly Cloudy"), 2);
  assert.equal(codeFromForecast("Mostly Cloudy"), 3);
  assert.equal(codeFromForecast("Slight Chance Light Rain"), 61);
  assert.equal(codeFromForecast("Chance Showers And Thunderstorms"), 95);

  const grid = {
    properties: {
      temperature: {
        values: [
          { validTime: "2026-12-01T05:00:00+00:00/PT8H", value: 6.111111111111111 },
          { validTime: "2026-12-01T13:00:00+00:00/PT8H", value: 10.555555555555555 },
          { validTime: "2026-12-01T21:00:00+00:00/PT8H", value: 7.222222222222222 },
        ],
      },
      skyCover: {
        values: [{ validTime: "2026-12-01T05:00:00+00:00/PT24H", value: 20 }],
      },
      windSpeed: {
        values: [{ validTime: "2026-12-01T05:00:00+00:00/PT24H", value: 16 }],
      },
      windGust: {
        values: [{ validTime: "2026-12-01T05:00:00+00:00/PT24H", value: 24 }],
      },
      weather: { values: [] },
    },
  };
  const hourly = {
    properties: {
      periods: [
        { startTime: "2026-12-01T08:00:00-05:00", shortForecast: "Mostly Sunny", windSpeed: "12 mph" },
        { startTime: "2026-12-01T11:00:00-05:00", shortForecast: "Sunny", windSpeed: "9 mph" },
        { startTime: "2026-12-01T16:00:00-05:00", shortForecast: "Mostly Sunny", windSpeed: "6 mph" },
        { startTime: "2026-12-01T17:00:00-05:00", shortForecast: "Partly Cloudy", windSpeed: "5 mph" },
        { startTime: "2026-12-01T19:00:00-05:00", shortForecast: "Mostly Cloudy", windSpeed: "5 mph" },
        { startTime: "2026-12-01T20:00:00-05:00", shortForecast: "Mostly Cloudy", windSpeed: "5 mph" },
      ],
    },
  };

  const parsed = forecastFromNws(grid, hourly, "2026-12-01");
  assert.equal(parsed.temps.max, 51);
  assert.equal(parsed.temps.min, 43);
  assert.ok(parsed.hours.length >= 8);
  assert.equal(parsed.hours.find((hour) => hour.hour === 11).code, 1);
  assert.equal(parsed.hours.find((hour) => hour.hour === 19).code, 3);
  const described = describeDay(parsed.hours);
  assert.match(described.phrase, /sunny/);
  assert.equal(describeWind(parsed.hours), null);
  assert.match(
    forecastSentence(described.phrase, parsed.temps.max, parsed.temps.min, null),
    /^it is .+ with a high of 51° and a low of 43°$/,
  );
});

test("describes rain that returns in the evening", () => {
  let hours = day(0);
  hours = setHours(hours, 6, 9, 63);
  hours = setHours(hours, 18, 21, 63);
  assert.deepEqual(describeDay(hours), {
    phrase: "rainy in the morning and again this evening",
    icon: "rain",
  });
});
