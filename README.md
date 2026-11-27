# MarketSense NG

Know the real price before you enter the market.

MarketSense NG tracks weekly prices for everyday Nigerian market items and turns them into clear buying decisions. It forecasts the next two weeks, scores every price, flags unusual spikes, and plans the best shopping mix for your budget. Everything runs on your device. No account, no data cost, no paid services.

Built by Ibrahim Yahaya, Bida, Niger State, Nigeria, for the Build Beyond Hackathon.

## The problem

Food prices in Nigerian markets change week to week. A basket of tomatoes can be 3,500 naira one month and 2,400 the next. Most families buy from memory and guesswork, so they overpay when prices are high and miss the weeks when prices drop. There is no simple, free tool that helps an ordinary shopper answer three questions: what is the real price, is today a good day to buy, and how do I spend this budget best?

## What it does

- Market board: weekly price history for 10 common items (garri, rice, beans, yam, tomatoes, pepper, onions, palm oil, eggs, dried fish) with trend charts.
- Price forecast: a linear regression model fitted to each item history predicts the next two weeks, shown as a dashed line on every chart.
- Deal score: every price is scored 0 to 100 against its own history and forecast, with a plain verdict: good time to buy, fair price, or wait if you can.
- Spike warning: a z-score check flags prices that look unusual compared with past weeks.
- Log a price: saw a new price at the market today? Add it in seconds and every forecast and score updates instantly.
- Smart shopping planner: set a budget and the quantities you need. The planner picks the best value mix that fits the budget, favouring the most important items per naira.

## How the smart parts work

All intelligence is local JavaScript in `src/lib/priceEngine.js`:

- `linearRegression` and `forecastNext` fit a trend line per item and project it forward, floored so prices stay sane.
- `dealScore` blends how the latest price compares with the historical average and with the forecast.
- `isAnomaly` uses a z-score against earlier weeks to catch wild spikes.
- `planBudget` is a greedy value-density optimiser: items are ranked by priority per naira and filled until the budget runs out.

23 unit tests cover the engine (`tests/priceEngine.test.js`), all passing.

## Tech stack

React, Vite, Tailwind CSS, Vitest. No backend, no API keys.

## Run locally

```bash
npm install
npm run dev
npm test
npm run build
```

## Roadmap

- Community price reports per market and town, starting with Bida and Minna.
- Price drop alerts by SMS and WhatsApp for watched items.
- Shared family shopping lists with one combined budget plan.
- Seasonal guidance: buy and store staples ahead of known seasonal rises.
