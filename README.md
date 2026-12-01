# Today in New York

A thin page for a Notion embed. It shows today's date in New York and a one-sentence forecast for New York, NY, in Fahrenheit.

The date is bold. The forecast is a plain sentence, with a small black-and-white icon for the day's weather. Conditions are written out (raining all day, sunny all day, rainy in the morning and clearing up by the afternoon). High and low are the day's forecast. The page uses New York time, so the date flips at midnight Eastern.

Wind is left out on a calm or breezy day. It is added when the daytime wind is strong enough to matter: about 20 mph for a few hours, a peak near 25 mph, or gusts around 35 mph for a few hours (or a single gust near 45 mph). On those days the sentence adds and windy, and gusty, or and very windy.

Forecast data is from [Open-Meteo](https://open-meteo.com/) for New York, NY. If that service does not answer, the page uses the [National Weather Service](https://www.weather.gov/) hourly forecast for the same point. It refreshes when the page loads, and again every 15 minutes while the page stays open. A forecast that already loaded for today stays on screen if a later refresh fails.

## Run it locally

```bash
npm install
npm run dev
```

Vite prints a local address. The page is meant to sit in a short, wide frame.

`npm test` checks the date formatting and the forecast sentences.

## Embed it in Notion

Publish the app and choose public when you confirm. Notion loads the page in an iframe. A private link asks for a Cursor sign-in, which the embed cannot complete.

In Notion, type `/embed` and paste the public address. Drag the bottom of the embed until the frame is just tall enough for the two lines.
