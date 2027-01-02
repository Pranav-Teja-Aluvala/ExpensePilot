import { mountLayout } from "./_layout.js";
    import { get, KEYS } from "../utils/storage.js";
    import { monthStats, byCategory, monthlyTrend } from "../utils/stats.js";
    import { inr } from "../utils/format.js";
    import { getSettings } from "../utils/storage.js";
    import { AnalyticsEngine } from "../utils/analyticsEngine.js";

    await mountLayout("insights");
    const txs = (await get(KEYS.TRANSACTIONS, [])) || [];

    const s = monthStats(txs);
    const cats = byCategory(s.transactions);
    const top = cats[0];
    const trend = monthlyTrend(txs, 3);
    const prev = trend.spendVals[trend.spendVals.length - 2] || 0;
    const cur = trend.spendVals[trend.spendVals.length - 1] || 0;
    const pct = prev ? Math.round(((cur - prev) / prev) * 100) : 0;
    const settings = await getSettings();
    const engine = new AnalyticsEngine(txs, settings);
    const budget = engine.getBudgetProgress();
    const recurring = engine.getRecurringMerchants()
      .filter((item) => item.frequency === "monthly")
      .slice(0, 3);
    const recurringTotal = recurring.reduce((sum, item) => sum + item.avgAmount, 0);

    const items = [
      { icon: "🍔", title: top ? `${top[0]} is your biggest spend` : "No expenses yet", body: top ? `You've spent ${inr(top[1])} on ${top[0]} this month — that's ${Math.round((top[1] / s.spent) * 100)}% of total spending.` : "Add transactions to see insights." },
      { icon: pct >= 0 ? "📈" : "📉", title: prev === 0 ? "No prior spending baseline" : `Spending is ${pct >= 0 ? "up" : "down"} ${Math.abs(pct)}% vs last month`, body: `You spent ${inr(cur)} this month compared to ${inr(prev)} last month.` },
      { icon: "💡", title: "Savings tip", body: s.savings >= 0 ? `You saved ${inr(s.savings)} so far. Automate a recurring transfer to a savings account.` : `You've overspent by ${inr(-s.savings)} this month. Review your top 3 categories.` },
      { icon: "🎯", title: budget.onTrack ? "You're on pace" : "Budget needs attention", body: budget.onTrack ? `At your current pace, this month should finish near ${inr(budget.projectedTotal)} — inside your ${inr(budget.budget)} budget.` : `Your projected spend is ${inr(budget.projectedTotal)}, which is ${inr(budget.projectedTotal - budget.budget)} above budget.` },
      { icon: "🔁", title: recurring.length ? `${recurring.length} monthly subscriptions found` : "No monthly subscriptions detected", body: recurring.length ? `${recurring.map((item) => item.merchant).join(", ")} account for about ${inr(recurringTotal)} in recurring spend.` : "More transaction history will help detect regular payments." },
    ];

    document.getElementById("insights").innerHTML = items.map((i) => `
      <div class="card">
        <div class="insight">
          <div class="insight-badge">${i.icon}</div>
          <div>
            <h4>${i.title}</h4>
            <p>${i.body}</p>
          </div>
        </div>
      </div>`).join("");
