import { mountLayout } from "./_layout.js";
    import { get, KEYS } from "../utils/storage.js";
    import { monthStats, byCategory } from "../utils/stats.js";
    import { inr, fmtDate, animateNumber } from "../utils/format.js";
    import { AnalyticsEngine } from "../utils/analyticsEngine.js";
    import { getSettings } from "../utils/storage.js";

    await mountLayout("dashboard");

    const txs = (await get(KEYS.TRANSACTIONS, [])) || [];
    const s = monthStats(txs);

    document.getElementById("subLine").textContent =
      `${new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" })} · ${s.count} transactions`;

    const now = new Date();
    const previous = monthStats(txs, new Date(now.getFullYear(), now.getMonth() - 1, 1));
    function change(current, prior) {
      if (!prior) return { delta: "No prior-month baseline", cls: "" };
      const percent = Math.round(100 * (current - prior) / prior);
      return { delta: `${percent > 0 ? "+" : ""}${percent}% vs last month`, cls: "" };
    }
    const spentChange = change(s.spent, previous.spent);
    animateNumber(document.getElementById("pulseValue"), s.spent, 900, (v) => inr(v));
    document.getElementById("pulseMeta").innerHTML =
      `<strong>${s.savings >= 0 ? "₹" : "−₹"}${Math.abs(s.savings).toLocaleString("en-IN")}</strong>
       ${s.savings >= 0 ? "saved" : "over income"} · ${spentChange.delta}`;

    const settings = await getSettings();
    const engine = new AnalyticsEngine(txs, settings);
    const budget = engine.getBudgetProgress();
    const progressClass = budget.percentUsed >= 100 ? "danger" : budget.percentUsed >= 80 ? "warning" : "";
    document.getElementById("budgetCard").innerHTML = `
      <div>
        <div class="budget-label">Monthly budget</div>
        <div class="budget-row">
          <div>
            <div class="budget-used currency">${inr(budget.spent)}</div>
            <div class="budget-limit">of ${inr(budget.budget)}</div>
          </div>
          <div class="budget-percent">${budget.percentUsed}% used</div>
        </div>
        <div class="progress-track"><div class="progress-fill ${progressClass}" style="width:${Math.min(100, budget.percentUsed)}%"></div></div>
      </div>
      <div class="budget-foot">
        <span>${budget.remaining >= 0 ? `${inr(budget.remaining)} left` : `${inr(-budget.remaining)} over`}</span>
        <span>${budget.daysLeft} days left</span>
      </div>
    `;

    document.getElementById("forecastStrip").innerHTML = `
      <div class="forecast-item"><span>Projected month</span><strong class="currency">${inr(budget.projectedTotal)}</strong></div>
      <div class="forecast-item"><span>Daily pace</span><strong class="currency">${inr(engine.getAverageDailySpend())}</strong></div>
      <div class="forecast-item"><span>Savings goal</span><strong class="currency">${inr(Math.max(0, s.savings))} / ${inr(settings.savingsGoal)}</strong></div>
    `;

    // Recent
    const recent = txs.slice(0, 6);
    document.getElementById("recent").innerHTML = recent.length ? recent.map((t) => `
      <div class="activity-row">
        <div class="merchant-mark">${t.merchant[0] || "?"}</div>
        <div>
          <div class="merchant-name">${t.merchant}</div>
          <div class="merchant-meta">${fmtDate(t.date)} · ${t.category} · ${t.bank}</div>
        </div>
        <div class="activity-amount ${t.type === "Credit" ? "credit" : ""}">${t.type === "Credit" ? "+" : "-"}${inr(t.amount)}</div>
      </div>
    `).join("") : `<div class="empty"><h3>No transactions yet</h3><p>Connect Gmail or import a demo dataset.</p></div>`;

    // Category chart
    const cats = byCategory(s.transactions).slice(0, 6);
    const ctx = document.getElementById("catChart");
    if (cats.length) {
      new Chart(ctx, {
        type: "doughnut",
        data: {
          labels: cats.map((c) => c[0]),
          datasets: [{
            data: cats.map((c) => c[1]),
            backgroundColor: ["#7c5cff","#22d3ee","#33e0a3","#ffb547","#ff5c7a","#a78bfa","#60a5fa"],
            borderWidth: 0, borderRadius: 6,
          }],
        },
        options: {
          plugins: { legend: { position: "right", labels: { color: "#9aa0b4", boxWidth: 10 } } },
          cutout: "62%", maintainAspectRatio: false,
        },
      });
    }

    document.getElementById("refreshBtn").onclick = () => {
      document.getElementById("refreshBtn").textContent = "Scanning...";
      chrome.runtime.sendMessage({ type: "ep_force_sync" }, () => {
        location.reload();
      });
    };