// MarketSense NG price engine.
// All smart features run locally in the browser. No network calls, no API keys.

/** Simple linear regression over points [{x, y}]. Returns {slope, intercept}. */
export function linearRegression(points) {
  const n = points.length;
  if (n === 0) return { slope: 0, intercept: 0 };
  if (n === 1) return { slope: 0, intercept: points[0].y };
  let sx = 0, sy = 0, sxy = 0, sxx = 0;
  for (const p of points) {
    sx += p.x; sy += p.y; sxy += p.x * p.y; sxx += p.x * p.x;
  }
  const denom = n * sxx - sx * sx;
  if (denom === 0) return { slope: 0, intercept: sy / n };
  const slope = (n * sxy - sx * sy) / denom;
  const intercept = (sy - slope * sx) / n;
  return { slope, intercept };
}

/** Moving average of the last `window` values. */
export function movingAverage(values, window = 3) {
  if (!values.length) return 0;
  const slice = values.slice(-window);
  return slice.reduce((a, b) => a + b, 0) / slice.length;
}

/**
 * Forecast the next `steps` prices from a history of numbers.
 * Uses linear regression on the full history, floored at 1 so prices stay sane.
 */
export function forecastNext(history, steps = 2) {
  if (!history.length) return [];
  const points = history.map((y, x) => ({ x, y }));
  const { slope, intercept } = linearRegression(points);
  const out = [];
  for (let i = 1; i <= steps; i++) {
    const x = history.length - 1 + i;
    out.push(Math.max(1, Math.round(intercept + slope * x)));
  }
  return out;
}

/** Percentage change between first and last value. */
export function percentChange(history) {
  if (history.length < 2) return 0;
  const first = history[0];
  const last = history[history.length - 1];
  if (first === 0) return 0;
  return ((last - first) / first) * 100;
}

/** Trend label from regression slope relative to average price. */
export function trendLabel(history) {
  if (history.length < 2) return "steady";
  const points = history.map((y, x) => ({ x, y }));
  const { slope } = linearRegression(points);
  const avg = history.reduce((a, b) => a + b, 0) / history.length;
  if (avg === 0) return "steady";
  const rel = slope / avg;
  if (rel > 0.02) return "rising";
  if (rel < -0.02) return "falling";
  return "steady";
}

/**
 * Deal score 0 to 100 for the latest price.
 * Compares latest price against the historical average and the forecast.
 * A price below average and below forecast scores high (good time to buy).
 */
export function dealScore(history) {
  if (!history.length) return 50;
  const latest = history[history.length - 1];
  const avg = history.reduce((a, b) => a + b, 0) / history.length;
  const [next] = forecastNext(history, 1);
  const vsAvg = avg ? (avg - latest) / avg : 0; // positive when latest is cheap
  const vsForecast = next ? (next - latest) / next : 0;
  const raw = 50 + vsAvg * 200 + vsForecast * 150;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

/** Verdict text for a deal score. */
export function dealVerdict(score) {
  if (score >= 70) return "Good time to buy";
  if (score >= 45) return "Fair price";
  return "Wait if you can";
}

/**
 * Anomaly check: is the latest price an outlier vs the rest?
 * Uses z-score against the mean and standard deviation of earlier points.
 */
export function isAnomaly(history, threshold = 2) {
  if (history.length < 4) return false;
  const earlier = history.slice(0, -1);
  const latest = history[history.length - 1];
  const mean = earlier.reduce((a, b) => a + b, 0) / earlier.length;
  const variance = earlier.reduce((a, b) => a + (b - mean) ** 2, 0) / earlier.length;
  const sd = Math.sqrt(variance);
  if (sd === 0) return latest !== mean;
  return Math.abs(latest - mean) / sd > threshold;
}

/**
 * Smart budget planner.
 * Given items [{id, name, price, priority (1..5), qty}], pick quantities that
 * fit the budget, favouring high priority per naira (value density).
 * Returns { picks: [{...item, buyQty, cost}], total, left }.
 */
export function planBudget(items, budget) {
  const scored = items
    .filter((it) => it.price > 0 && it.qty > 0)
    .map((it) => ({ ...it, density: it.priority / it.price }))
    .sort((a, b) => b.density - a.density);
  const picks = [];
  let total = 0;
  for (const it of scored) {
    let buyQty = 0;
    while (buyQty < it.qty && total + it.price <= budget) {
      buyQty += 1;
      total += it.price;
    }
    if (buyQty > 0) picks.push({ ...it, buyQty, cost: buyQty * it.price });
  }
  return { picks, total, left: budget - total };
}

/** Format naira with thousands separators. */
export function formatNaira(n) {
  return "NGN " + Math.round(n).toLocaleString("en-NG");
}
