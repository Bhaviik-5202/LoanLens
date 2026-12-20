(function () {
  const PAGE_SIZE = 10;
  let page = 1;
  const search = document.getElementById("searchInput");
  const riskFilter = document.getElementById("riskFilter");
  const sortSelect = document.getElementById("sortSelect");
  const body = document.getElementById("tableBody");
  const pag = document.getElementById("pagination");
  const exportBtn = document.getElementById("exportCsvBtn");

  if (!body || !window.APPLICATIONS) return;

  function badgeClass(level) {
    return level === "Low" ? "low" : level === "Medium" ? "med" : "high";
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
    ));
  }

  function getFiltered() {
    let rows = window.APPLICATIONS.slice();
    const q = search.value.trim().toLowerCase();
    if (q) rows = rows.filter((a) => a.name.toLowerCase().includes(q) || a.id.toLowerCase().includes(q));
    if (riskFilter.value) rows = rows.filter((a) => a.risk_level === riskFilter.value);

    const sort = sortSelect.value;
    rows.sort((a, b) => {
      if (sort === "date-desc") return a.date < b.date ? 1 : -1;
      if (sort === "date-asc") return a.date > b.date ? 1 : -1;
      if (sort === "prob-desc") return b.probability - a.probability;
      if (sort === "prob-asc") return a.probability - b.probability;
      if (sort === "credit-desc") return b.credit_score - a.credit_score;
      return 0;
    });
    return rows;
  }

  function updateSummary(rows) {
    const low = rows.filter((r) => r.risk_level === "Low").length;
    const elevated = rows.length - low;
    const avg = rows.length
      ? (rows.reduce((sum, r) => sum + Number(r.probability || 0), 0) / rows.length).toFixed(1) + "%"
      : "—";

    const set = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    set("histTotal", rows.length);
    set("histLow", low);
    set("histElevated", elevated);
    set("histAvg", avg);
  }

  function render() {
    const rows = getFiltered();
    updateSummary(rows);

    const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    page = Math.min(page, totalPages);
    const start = (page - 1) * PAGE_SIZE;
    const slice = rows.slice(start, start + PAGE_SIZE);

    const rangeEl = document.getElementById("histRange");
    if (rangeEl) {
      rangeEl.textContent = rows.length
        ? `Showing ${start + 1}–${start + slice.length} of ${rows.length} record${rows.length === 1 ? "" : "s"}`
        : "Showing 0 records";
    }

    if (slice.length === 0) {
      body.innerHTML = '<tr><td colspan="9"><div class="empty-state">No applications match your filters.</div></td></tr>';
    } else {
      body.innerHTML = slice.map((a) => `
        <tr>
          <td><code>${escapeHtml(a.id)}</code></td>
          <td style="font-weight:550;color:var(--text);">${escapeHtml(a.name)}</td>
          <td class="num">${a.credit_score}</td>
          <td class="num">$${Number(a.loan_amount).toLocaleString()}</td>
          <td class="num">${Number(a.dti).toFixed(2)}</td>
          <td><span class="badge ${badgeClass(a.risk_level)}">${escapeHtml(a.risk_level)}</span></td>
          <td class="num" style="font-weight:600;color:var(--text);">${a.probability}%</td>
          <td>${escapeHtml(a.prediction)}</td>
          <td class="num" style="color:var(--muted);">${escapeHtml(a.date)}</td>
        </tr>`).join("");
    }

    let pagHTML = "";
    for (let i = 1; i <= totalPages; i++) {
      pagHTML += `<button type="button" data-p="${i}" class="${i === page ? "on" : ""}">${i}</button>`;
    }
    pag.innerHTML = pagHTML;
    pag.querySelectorAll("button").forEach((b) =>
      b.addEventListener("click", () => {
        page = Number(b.dataset.p);
        render();
      })
    );
  }

  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      const rows = getFiltered();
      const headers = ["ID", "Applicant", "CreditScore", "LoanAmount", "DTI", "RiskLevel", "DefaultProbabilityPct", "Prediction", "Date"];
      const csvLines = [headers.join(",")];
      rows.forEach((a) => {
        csvLines.push([
          a.id,
          `"${String(a.name).replace(/"/g, '""')}"`,
          a.credit_score,
          a.loan_amount,
          a.dti,
          a.risk_level,
          a.probability,
          `"${String(a.prediction).replace(/"/g, '""')}"`,
          a.date,
        ].join(","));
      });
      const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "loanlens-assessments.csv";
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  [search, riskFilter, sortSelect].forEach((el) =>
    el.addEventListener("input", () => {
      page = 1;
      render();
    })
  );
  render();
})();
