import { get, KEYS } from "../utils/storage.js";
    import { monthStats } from "../utils/stats.js";
    import { inr } from "../utils/format.js";
    import { getSettings } from "../utils/storage.js";
    import { AnalyticsEngine } from "../utils/analyticsEngine.js";

    (async () => {
      const txs = (await get(KEYS.TRANSACTIONS, [])) || [];
      const connected = await get(KEYS.GMAIL_CONNECTED, false);
      document.getElementById("statusLabel").textContent = connected ? "Gmail connected" : "Demo mode";
      const s = monthStats(txs);
      document.getElementById("spent").textContent = inr(s.spent);
      document.getElementById("income").textContent = inr(s.income);
      document.getElementById("savings").textContent = inr(s.savings);
      const settings = await getSettings();
      const budget = new AnalyticsEngine(txs, settings).getBudgetProgress();
      const cls = budget.percentUsed >= 100 ? "danger" : budget.percentUsed >= 80 ? "warning" : "";
      document.getElementById("popupProgress").innerHTML = `
        <div class="budget-row">
          <span class="budget-label">${budget.percentUsed}% of budget</span>
          <span class="budget-percent">${budget.remaining >= 0 ? `${inr(budget.remaining)} left` : `${inr(-budget.remaining)} over`}</span>
        </div>
        <div class="progress-track" style="margin-bottom:0">
          <div class="progress-fill ${cls}" style="width:${Math.min(100, budget.percentUsed)}%"></div>
        </div>
      `;
    })();

    function openPage(p) {
      const url = chrome.runtime.getURL("pages/" + p);
      chrome.tabs.create({ url });
    }
    document.getElementById("openDash").onclick = () => openPage("dashboard.html");
    document.getElementById("openSettings").onclick = () => openPage("settings.html");