import { useMemo, useState } from "react";
import { SEED_ITEMS } from "./lib/seedData.js";
import {
  forecastNext,
  percentChange,
  trendLabel,
  dealScore,
  dealVerdict,
  isAnomaly,
  planBudget,
  formatNaira,
} from "./lib/priceEngine.js";

function Sparkline({ data, forecast }) {
  const all = [...data, ...forecast];
  const min = Math.min(...all);
  const max = Math.max(...all);
  const range = max - min || 1;
  const w = 160;
  const h = 44;
  const stepX = w / (all.length - 1);
  const pts = all.map((v, i) => [i * stepX, h - 4 - ((v - min) / range) * (h - 8)]);
  const solid = pts.slice(0, data.length).map((p) => p.join(",")).join(" ");
  const dashed = pts.slice(data.length - 1).map((p) => p.join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-11 w-full" role="img" aria-label="Price trend chart">
      <polyline points={solid} fill="none" stroke="#9a3412" strokeWidth="2.5" strokeLinejoin="round" />
      <polyline points={dashed} fill="none" stroke="#15803d" strokeWidth="2.5" strokeDasharray="4 3" strokeLinejoin="round" />
      <circle cx={pts[data.length - 1][0]} cy={pts[data.length - 1][1]} r="3.5" fill="#9a3412" />
    </svg>
  );
}

function ScoreBadge({ score }) {
  const color = score >= 70 ? "bg-green-700" : score >= 45 ? "bg-amber-600" : "bg-red-700";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full ${color} px-2.5 py-1 text-xs font-semibold text-white`}>
      Deal score {score}
    </span>
  );
}

export default function App() {
  const [items, setItems] = useState(SEED_ITEMS);
  const [selectedId, setSelectedId] = useState("tomatoes");
  const [newPrice, setNewPrice] = useState("");
  const [budget, setBudget] = useState(20000);
  const [wanted, setWanted] = useState({ garri: 2, rice: 1, beans: 1, tomatoes: 1, oil: 1, eggs: 1 });
  const [notice, setNotice] = useState("");

  const selected = items.find((i) => i.id === selectedId) || items[0];
  const forecast = forecastNext(selected.history, 2);
  const score = dealScore(selected.history);
  const anomaly = isAnomaly(selected.history);

  const plan = useMemo(() => {
    const list = items
      .filter((i) => (wanted[i.id] || 0) > 0)
      .map((i) => ({
        id: i.id,
        name: i.name,
        price: i.history[i.history.length - 1],
        priority: i.priority,
        qty: wanted[i.id],
      }));
    return planBudget(list, Number(budget) || 0);
  }, [items, wanted, budget]);

  const rising = items.filter((i) => trendLabel(i.history) === "rising").length;
  const goodDeals = items.filter((i) => dealScore(i.history) >= 70).length;

  function addPrice(e) {
    e.preventDefault();
    const value = Number(newPrice);
    if (!value || value <= 0) {
      setNotice("Enter a price above zero.");
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.id === selected.id ? { ...i, history: [...i.history, Math.round(value)] } : i))
    );
    setNewPrice("");
    setNotice(`Added ${formatNaira(value)} for ${selected.name}. Forecast updated.`);
  }

  function setQty(id, qty) {
    setWanted((prev) => ({ ...prev, [id]: Math.max(0, Math.min(10, qty)) }));
  }

  return (
    <div className="min-h-screen bg-[#fff7ed] text-stone-900">
      <header className="border-b-4 border-stone-900 bg-[#ffedd5]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#7c2d12]">MarketSense NG</h1>
            <p className="text-sm text-stone-700">Know the real price before you enter the market.</p>
          </div>
          <div className="flex gap-3 text-sm">
            <div className="rounded-lg border-2 border-stone-900 bg-white px-3 py-2 shadow-[3px_3px_0_#1c1917]">
              <span className="font-bold">{items.length}</span> items tracked
            </div>
            <div className="rounded-lg border-2 border-stone-900 bg-white px-3 py-2 shadow-[3px_3px_0_#1c1917]">
              <span className="font-bold">{rising}</span> rising
            </div>
            <div className="rounded-lg border-2 border-stone-900 bg-green-100 px-3 py-2 shadow-[3px_3px_0_#1c1917]">
              <span className="font-bold">{goodDeals}</span> good deals
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1fr_380px]">
        <section>
          <h2 className="font-display text-xl font-bold">Market board</h2>
          <p className="mb-4 text-sm text-stone-600">
            Prices logged week by week. Tap an item to see its forecast and deal score.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {items.map((item) => {
              const latest = item.history[item.history.length - 1];
              const change = percentChange(item.history);
              const s = dealScore(item.history);
              const active = item.id === selected.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`rounded-xl border-2 p-4 text-left transition ${
                    active
                      ? "border-[#9a3412] bg-white shadow-[5px_5px_0_#9a3412]"
                      : "border-stone-900 bg-white shadow-[5px_5px_0_#1c1917] hover:-translate-y-0.5"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display font-bold leading-tight">{item.name}</h3>
                      <p className="text-xs uppercase tracking-wide text-stone-500">{item.category}</p>
                    </div>
                    <ScoreBadge score={s} />
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold">{formatNaira(latest)}</span>
                    <span className={`text-sm font-semibold ${change > 0 ? "text-red-700" : change < 0 ? "text-green-700" : "text-stone-500"}`}>
                      {change > 0 ? "+" : ""}{change.toFixed(1)}% over {item.history.length} weeks
                    </span>
                  </div>
                  <Sparkline data={item.history} forecast={forecastNext(item.history, 2)} />
                  <p className="text-xs text-stone-500">Dashed green line is the forecast for the next 2 weeks.</p>
                </button>
              );
            })}
          </div>
        </section>

        <aside className="space-y-6">
          <section className="rounded-xl border-2 border-stone-900 bg-white p-5 shadow-[5px_5px_0_#1c1917]">
            <h2 className="font-display text-lg font-bold">{selected.name}</h2>
            <p className="text-sm text-stone-600">
              Trend: <strong>{trendLabel(selected.history)}</strong>. Latest:{" "}
              <strong>{formatNaira(selected.history[selected.history.length - 1])}</strong>
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-orange-50 p-3">
                <p className="text-xs uppercase tracking-wide text-stone-500">Next week forecast</p>
                <p className="text-lg font-bold text-[#9a3412]">{formatNaira(forecast[0] || 0)}</p>
              </div>
              <div className="rounded-lg bg-orange-50 p-3">
                <p className="text-xs uppercase tracking-wide text-stone-500">In 2 weeks</p>
                <p className="text-lg font-bold text-[#9a3412]">{formatNaira(forecast[1] || 0)}</p>
              </div>
            </div>
            <p className="mt-3 text-sm">
              <ScoreBadge score={score} /> <span className="ml-1 font-medium">{dealVerdict(score)}</span>
            </p>
            {anomaly && (
              <p className="mt-3 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                Heads up: the latest price looks unusual compared with past weeks. Double-check before you buy.
              </p>
            )}
            <form onSubmit={addPrice} className="mt-4">
              <label htmlFor="price" className="text-sm font-semibold">
                Log the price you saw today (NGN)
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="price"
                  type="number"
                  min="1"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="e.g. 2600"
                  className="w-full rounded-lg border-2 border-stone-900 px-3 py-2"
                />
                <button type="submit" className="rounded-lg border-2 border-stone-900 bg-[#9a3412] px-4 py-2 font-semibold text-white shadow-[3px_3px_0_#1c1917]">
                  Add
                </button>
              </div>
              {notice && <p className="mt-2 text-sm text-green-800">{notice}</p>}
            </form>
          </section>

          <section className="rounded-xl border-2 border-stone-900 bg-[#1c1917] p-5 text-white shadow-[5px_5px_0_#9a3412]">
            <h2 className="font-display text-lg font-bold">Smart shopping planner</h2>
            <p className="text-sm text-stone-300">
              Set your budget and what you need. The planner picks the best value mix that fits.
            </p>
            <label htmlFor="budget" className="mt-3 block text-sm font-semibold">
              Budget (NGN)
            </label>
            <input
              id="budget"
              type="number"
              min="0"
              step="500"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-white bg-stone-800 px-3 py-2 text-white"
            />
            <div className="mt-3 space-y-2">
              {items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex-1">{item.name}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.name}`}
                      onClick={() => setQty(item.id, (wanted[item.id] || 0) - 1)}
                      className="h-7 w-7 rounded border border-stone-500 font-bold"
                    >
                      -
                    </button>
                    <span className="w-6 text-center font-bold">{wanted[item.id] || 0}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${item.name}`}
                      onClick={() => setQty(item.id, (wanted[item.id] || 0) + 1)}
                      className="h-7 w-7 rounded border border-stone-500 font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-stone-600 pt-3">
              {plan.picks.length === 0 ? (
                <p className="text-sm text-stone-300">Nothing fits this budget yet. Raise the budget or add items.</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {plan.picks.map((p) => (
                    <li key={p.id} className="flex justify-between">
                      <span>{p.buyQty} x {p.name}</span>
                      <span className="font-semibold">{formatNaira(p.cost)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 flex justify-between font-bold">
                <span>Total</span>
                <span>{formatNaira(plan.total)}</span>
              </p>
              <p className="flex justify-between text-sm text-green-300">
                <span>Left over</span>
                <span>{formatNaira(plan.left)}</span>
              </p>
            </div>
          </section>
        </aside>
      </main>

      <footer className="border-t-2 border-stone-900 bg-[#ffedd5] py-4 text-center text-sm text-stone-700">
        MarketSense NG. Built by Ibrahim Yahaya, Bida, Niger State, Nigeria. All forecasts run on your device.
      </footer>
    </div>
  );
}
