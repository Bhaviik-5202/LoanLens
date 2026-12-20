(function () {
  const ids = ["CreditScore", "Income", "LoanAmount", "InterestRate", "DTIRatio", "MonthsEmployed"];
  const baseline = {
    CreditScore: 650,
    Income: 60000,
    LoanAmount: 15000,
    InterestRate: 12.5,
    DTIRatio: 0.35,
    MonthsEmployed: 24,
  };
  const fmt = {
    Income: (v) => Number(v).toLocaleString(),
    LoanAmount: (v) => Number(v).toLocaleString(),
    InterestRate: (v) => v + "%",
  };
  let lastPct = null;
  let timer = null;

  function calcMonthly(principal, aprPct, months) {
    const r = (aprPct / 100) / 12;
    if (r === 0) return principal / months;
    return (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  }

  function syncLabels() {
    ids.forEach((id) => {
      const el = document.getElementById(id);
      const valEl = document.getElementById("v-" + id);
      if (el && valEl) valEl.textContent = fmt[id] ? fmt[id](el.value) : el.value;
    });

    const loan = Number(document.getElementById("LoanAmount").value);
    const apr = Number(document.getElementById("InterestRate").value);
    const inc = Number(document.getElementById("Income").value);
    const monthly = calcMonthly(loan, apr, 36);
    const mEl = document.getElementById("simMonthly");
    const ltiEl = document.getElementById("simLti");
    if (mEl) mEl.textContent = "$" + Math.round(monthly).toLocaleString();
    if (ltiEl) ltiEl.textContent = inc > 0 ? (loan / inc).toFixed(2) + "x" : "—";
  }

  ids.forEach((id) => {
    const input = document.getElementById(id);
    if (!input) return;
    input.addEventListener("input", () => {
      syncLabels();
      clearTimeout(timer);
      timer = setTimeout(run, 130);
    });
  });

  // Preset stress shocks
  document.querySelectorAll("[data-shock]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const shock = btn.dataset.shock;
      if (shock === "baseline") {
        Object.entries(baseline).forEach(([k, v]) => {
          document.getElementById(k).value = v;
        });
      } else if (shock === "rate") {
        const el = document.getElementById("InterestRate");
        el.value = Math.min(35, Number(el.value) + 4);
      } else if (shock === "income") {
        const el = document.getElementById("Income");
        el.value = Math.max(15000, Math.round((Number(el.value) * 0.8) / 1000) * 1000);
      } else if (shock === "credit") {
        const el = document.getElementById("CreditScore");
        el.value = Math.max(300, Number(el.value) - 80);
      } else if (shock === "dti") {
        const el = document.getElementById("DTIRatio");
        el.value = Math.min(0.8, (Number(el.value) + 0.15).toFixed(2));
      }
      syncLabels();
      run();
    });
  });

  function run() {
    const data = {};
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) data[id] = el.value;
    });

    fetch("/api/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error(body.message || body.error || "Simulation failed.");
        return body;
      })
      .then((res) => {
        const prob = Number(res.probability);
        const pctEl = document.getElementById("simPct");
        if (pctEl) pctEl.textContent = prob + "%";

        const marker = document.getElementById("simMarker");
        if (marker) marker.style.left = Math.max(0, Math.min(100, prob)) + "%";

        const scoreEl = document.getElementById("simScore");
        if (scoreEl) scoreEl.textContent = Math.max(0, Math.min(100, Math.round(100 - prob))) + " / 100";

        const tag = document.getElementById("simTag");
        if (tag) {
          tag.textContent = res.risk_level + " Risk";
          tag.className = "risk-tag " + (res.risk_level === "High" ? "high" : res.risk_level === "Medium" ? "med" : "low");
        }

        const deltaEl = document.getElementById("simDelta");
        if (deltaEl && lastPct !== null && lastPct !== prob) {
          const dir = prob > lastPct ? "up" : "down";
          const diff = Math.abs(prob - lastPct).toFixed(1);
          deltaEl.innerHTML = `Δ <span style="color:var(--${dir === "up" ? "high" : "low"});font-weight:650;">${dir === "up" ? "+" : "-"}${diff} pts</span><br><span style="font-size:0.7rem;color:var(--muted);">from ${lastPct}%</span>`;
        }
        lastPct = prob;
      })
      .catch((error) => {
        const deltaEl = document.getElementById("simDelta");
        if (deltaEl) deltaEl.textContent = error.message;
      });
  }

  syncLabels();
  run();
})();
