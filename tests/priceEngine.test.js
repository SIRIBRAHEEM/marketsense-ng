import { describe, it, expect } from "vitest";
import {
  linearRegression,
  movingAverage,
  forecastNext,
  percentChange,
  trendLabel,
  dealScore,
  dealVerdict,
  isAnomaly,
  planBudget,
  formatNaira,
} from "../src/lib/priceEngine.js";

describe("linearRegression", () => {
  it("fits a rising line", () => {
    const { slope, intercept } = linearRegression([
      { x: 0, y: 10 },
      { x: 1, y: 20 },
      { x: 2, y: 30 },
    ]);
    expect(slope).toBeCloseTo(10);
    expect(intercept).toBeCloseTo(10);
  });
  it("handles empty input", () => {
    expect(linearRegression([])).toEqual({ slope: 0, intercept: 0 });
  });
});

describe("movingAverage", () => {
  it("averages the last window", () => {
    expect(movingAverage([10, 20, 30, 40], 2)).toBe(35);
  });
  it("returns 0 for empty", () => {
    expect(movingAverage([])).toBe(0);
  });
});

describe("forecastNext", () => {
  it("forecasts a rising series upward", () => {
    const [next] = forecastNext([100, 110, 120, 130], 1);
    expect(next).toBeGreaterThan(130);
  });
  it("never forecasts below 1", () => {
    const out = forecastNext([50, 30, 10], 3);
    out.forEach((v) => expect(v).toBeGreaterThanOrEqual(1));
  });
  it("returns empty for empty history", () => {
    expect(forecastNext([], 2)).toEqual([]);
  });
});

describe("percentChange", () => {
  it("computes growth", () => {
    expect(percentChange([100, 150])).toBeCloseTo(50);
  });
  it("returns 0 for short history", () => {
    expect(percentChange([100])).toBe(0);
  });
});

describe("trendLabel", () => {
  it("detects rising", () => {
    expect(trendLabel([100, 120, 140, 160])).toBe("rising");
  });
  it("detects falling", () => {
    expect(trendLabel([160, 140, 120, 100])).toBe("falling");
  });
  it("detects steady", () => {
    expect(trendLabel([100, 101, 100, 101])).toBe("steady");
  });
});

describe("dealScore", () => {
  it("scores a cheap latest price high", () => {
    const score = dealScore([200, 200, 200, 150]);
    expect(score).toBeGreaterThan(60);
  });
  it("scores an expensive latest price low", () => {
    const score = dealScore([100, 100, 100, 160]);
    expect(score).toBeLessThan(40);
  });
  it("stays within 0 and 100", () => {
    const score = dealScore([100, 500, 100, 500]);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});

describe("dealVerdict", () => {
  it("maps scores to words", () => {
    expect(dealVerdict(85)).toBe("Good time to buy");
    expect(dealVerdict(55)).toBe("Fair price");
    expect(dealVerdict(20)).toBe("Wait if you can");
  });
});

describe("isAnomaly", () => {
  it("flags a wild spike", () => {
    expect(isAnomaly([100, 102, 98, 101, 99, 300])).toBe(true);
  });
  it("does not flag normal movement", () => {
    expect(isAnomaly([100, 110, 90, 105, 95, 103])).toBe(false);
  });
  it("needs at least 4 points", () => {
    expect(isAnomaly([100, 500])).toBe(false);
  });
});

describe("planBudget", () => {
  const items = [
    { id: "a", name: "Garri", price: 1000, priority: 5, qty: 2 },
    { id: "b", name: "Fish", price: 3000, priority: 2, qty: 1 },
    { id: "c", name: "Eggs", price: 500, priority: 4, qty: 3 },
  ];
  it("stays within budget", () => {
    const plan = planBudget(items, 4000);
    expect(plan.total).toBeLessThanOrEqual(4000);
    expect(plan.left).toBe(4000 - plan.total);
  });
  it("favours high priority per naira", () => {
    const plan = planBudget(items, 1500);
    const ids = plan.picks.map((p) => p.id);
    expect(ids).toContain("c");
    expect(ids).not.toContain("b");
  });
  it("respects wanted quantities", () => {
    const plan = planBudget(items, 100000);
    const garri = plan.picks.find((p) => p.id === "a");
    expect(garri.buyQty).toBe(2);
  });
});

describe("formatNaira", () => {
  it("adds separators", () => {
    expect(formatNaira(12345)).toContain("12,345");
  });
});
