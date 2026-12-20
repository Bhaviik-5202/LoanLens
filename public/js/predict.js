/**
 * LoanLens — Borrower Risk Assessment Controller
 * Live derived ratios, validation, presets, inline error handling, and explainable result UI.
 */

(function () {
  const form = document.getElementById("assessmentForm");
  const formLayout = document.getElementById("formLayout");
  const runBtn = document.getElementById("runAssessmentBtn");
  const resetBtn = document.getElementById("resetBtn");
  const loadingView = document.getElementById("loadingView");
  const resultView = document.getElementById("resultView");
  const errorBanner = document.getElementById("formErrorBanner");
  const errorText = document.getElementById("formErrorText");
  const dismissErrorBtn = document.getElementById("dismissErrorBtn");

  if (!form) return;

  const presets = {
    prime: {
      Name: "Eleanor Vance",
      Age: 42,
      Education: "Master's",
      MaritalStatus: "Married",
      HasDependents: "No",
      EmploymentType: "Full-time",
      MonthsEmployed: 64,
      Income: 115000,
      CreditScore: 780,
      NumCreditLines: 3,
      DTIRatio: 0.22,
      LoanAmount: 25000,
      InterestRate: 6.8,
      LoanTerm: 36,
      LoanPurpose: "Home",
      HasMortgage: "Yes",
      HasCoSigner: "No",
    },
    moderate: {
      Name: "Marcus Sterling",
      Age: 32,
      Education: "Bachelor's",
      MaritalStatus: "Single",
      HasDependents: "Yes",
      EmploymentType: "Full-time",
      MonthsEmployed: 26,
      Income: 58000,
      CreditScore: 660,
      NumCreditLines: 2,
      DTIRatio: 0.38,
      LoanAmount: 18000,
      InterestRate: 13.5,
      LoanTerm: 48,
      LoanPurpose: "Auto",
      HasMortgage: "No",
      HasCoSigner: "No",
    },
    subprime: {
      Name: "Jordan Hayes",
      Age: 23,
      Education: "High School",
      MaritalStatus: "Divorced",
      HasDependents: "Yes",
      EmploymentType: "Part-time",
      MonthsEmployed: 8,
      Income: 28000,
      CreditScore: 540,
      NumCreditLines: 4,
      DTIRatio: 0.62,
      LoanAmount: 35000,
      InterestRate: 21.5,
      LoanTerm: 60,
      LoanPurpose: "Business",
      HasMortgage: "No",
      HasCoSigner: "No",
    },
  };

  function showError(msg) {
    if (errorBanner && errorText) {
      errorText.textContent = msg;
      errorBanner.classList.add("visible");
      errorBanner.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function hideError() {
    if (errorBanner) errorBanner.classList.remove("visible");
  }

  if (dismissErrorBtn) dismissErrorBtn.addEventListener("click", hideError);

  function calcMonthlyPayment(principal, aprPct, months) {
    if (!principal || !months || months <= 0) return 0;
    const r = (aprPct / 100) / 12;
    if (r === 0) return principal / months;
    return (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  }

  function updateSnapshot() {
    const data = Object.fromEntries(new FormData(form).entries());
    const name = (data.Name || "").trim() || "Unnamed Applicant";
    const income = Number(data.Income) || 0;
    const loan = Number(data.LoanAmount) || 0;
    const apr = Number(data.InterestRate) || 0;
    const term = Number(data.LoanTerm) || 36;
    const score = Number(data.CreditScore) || 0;
    const dti = Number(data.DTIRatio) || 0;

    const monthly = calcMonthlyPayment(loan, apr, term);
    const totalInterest = Math.max(0, monthly * term - loan);
    const lti = income > 0 ? (loan / income).toFixed(2) + "x" : "—";
    const pti = income > 0 ? ((monthly / (income / 12)) * 100).toFixed(1) + "%" : "—";

    let band = "Subprime";
    let bandClass = "high";
    if (score >= 740) { band = "Prime"; bandClass = "low"; }
    else if (score >= 670) { band = "Good"; bandClass = "low"; }
    else if (score >= 600) { band = "Near Prime"; bandClass = "med"; }

    const mitigants = [];
    if (data.HasMortgage === "Yes") mitigants.push("Mortgage");
    if (data.HasCoSigner === "Yes") mitigants.push("Co-Signer");

    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setText("snapName", name);
    setText("snapMonthly", monthly > 0 ? "$" + Math.round(monthly).toLocaleString() : "—");
    setText("snapInterest", totalInterest > 0 ? "$" + Math.round(totalInterest).toLocaleString() : "$0");
    setText("snapLti", lti);
    setText("snapPti", pti);
    setText("snapScore", score > 0 ? score + " / 850" : "—");
    setText("snapDti", dti.toFixed(2));
    setText("snapMitigants", mitigants.length ? mitigants.join(", ") : "None");

    const bandEl = document.getElementById("snapCreditBand");
    if (bandEl) {
      bandEl.textContent = band;
      bandEl.className = "badge " + bandClass;
    }
  }

  form.addEventListener("input", updateSnapshot);
  form.addEventListener("change", updateSnapshot);

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const data = presets[btn.dataset.preset];
      if (!data) return;

      document.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("active", b === btn));

      Object.entries(data).forEach(([field, val]) => {
        const input = form.elements[field];
        if (!input) return;
        if (input instanceof RadioNodeList || input.type === "radio") {
          const radio = form.querySelector(`input[name="${field}"][value="${val}"]`);
          if (radio) radio.checked = true;
        } else {
          input.value = val;
        }
      });

      form.querySelectorAll(".field.err").forEach((el) => el.classList.remove("err"));
      hideError();
      updateSnapshot();
    });
  });

  function validateForm() {
    let isValid = true;
    form.querySelectorAll("input[required], select[required]").forEach((el) => {
      const field = el.closest(".field");
      if (!el.value || el.value.trim() === "") {
        if (field) field.classList.add("err");
        isValid = false;
      } else {
        if (field) field.classList.remove("err");
      }
    });
    return isValid;
  }

  const loadingSteps = [
    "Validating borrower attributes and bounds",
    "Applying StandardScaler normalization (μ = 0, σ = 1)",
    "Encoding categorical fields into 24D feature vector",
    "Running L2 Logistic Regression probability estimate",
    "Computing standardized log-odds factor attribution",
  ];

  function runAssessment() {
    hideError();
    if (!validateForm()) {
      const firstErr = form.querySelector(".field.err");
      if (firstErr) firstErr.scrollIntoView({ behavior: "smooth", block: "center" });
      showError("Please complete all required borrower attributes highlighted below.");
      return;
    }

    const payload = Object.fromEntries(new FormData(form).entries());

    if (formLayout) formLayout.style.display = "none";
    resultView.style.display = "none";
    loadingView.style.display = "block";
    loadingView.scrollIntoView({ behavior: "smooth", block: "start" });

    loadingView.innerHTML = `
      <div class="analysis-box">
        <div class="spinner" aria-hidden="true"></div>
        <h3 style="font-size:1rem;font-weight:650;margin:0 0 4px;">Scoring borrower profile</h3>
        <p style="font-size:0.8rem;color:var(--muted);margin:0;">Evaluating against 255,347 baseline credit records</p>
        <div class="analysis-lines">
          ${loadingSteps.map((txt, i) => `<div class="analysis-line" id="load-step-${i}"><span class="chk"></span><span>${txt}</span></div>`).join("")}
        </div>
      </div>
    `;

    let stepIdx = 0;
    const interval = setInterval(() => {
      if (stepIdx > 0) {
        const prev = document.getElementById(`load-step-${stepIdx - 1}`);
        if (prev) prev.classList.add("done");
      }
      if (stepIdx >= loadingSteps.length) {
        clearInterval(interval);
        submitPayload(payload);
        return;
      }
      stepIdx++;
    }, 200);
  }

  function submitPayload(payload) {
    fetch("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || data.error || "Assessment failed");
        return data;
      })
      .then(renderResultUI)
      .catch((err) => {
        loadingView.style.display = "none";
        if (formLayout) formLayout.style.display = "";
        showError("Assessment error: " + err.message);
      });
  }

  function renderResultUI(res) {
    loadingView.style.display = "none";
    resultView.style.display = "block";
    resultView.scrollIntoView({ behavior: "smooth", block: "start" });

    const isHigh = res.risk_level === "High";
    const isMed = res.risk_level === "Medium";
    const badgeClass = isHigh ? "high" : isMed ? "med" : "low";
    const probPct = typeof res.probability === "number" && res.probability <= 1.0
      ? Math.round(res.probability * 1000) / 10
      : (typeof res.probability === "number" ? res.probability : 0);
    const markerPos = Math.max(0, Math.min(100, probPct));
    const predTitle = typeof res.prediction === "number"
      ? (res.prediction === 1 ? "Elevated Default Risk" : "Likely to Repay")
      : (res.prediction || "Assessment Complete");
    const factors = Array.isArray(res.factors) ? res.factors : [];

    resultView.innerHTML = `
      <div class="panel section-gap">
        <div class="panel-head">
          <div>
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
              <span class="badge ${badgeClass}">${res.risk_level} Risk</span>
              <span class="mono" style="font-size:0.74rem;color:var(--muted);">Model: ${res.model_used}</span>
            </div>
            <h2 style="font-size:1.4rem;font-weight:700;margin:0;letter-spacing:-0.02em;">${predTitle}</h2>
            <p style="font-size:0.82rem;color:var(--muted);margin:4px 0 0;">
              Label: <strong style="color:var(--text);">${res.label}</strong> &middot;
              Confidence: <strong class="mono" style="color:var(--text);">${Math.round(res.confidence * 100)}%</strong>
            </p>
          </div>

          <div style="display:flex;gap:28px;align-items:baseline;">
            <div style="text-align:right;">
              <div style="font-size:0.68rem;text-transform:uppercase;letter-spacing:0.05em;color:var(--muted);">Default Prob.</div>
              <div class="mono" style="font-size:2rem;font-weight:700;line-height:1.1;color:var(--text);">${probPct}%</div>
            </div>
            <div style="text-align:right;padding-left:24px;border-left:1px solid var(--border);">
              <div style="font-size:0.68rem;text-transform:uppercase;letter-spacing:0.05em;color:var(--muted);">Risk Score</div>
              <div class="mono" style="font-size:2rem;font-weight:700;line-height:1.1;color:var(--text);">${res.risk_score}<span style="font-size:0.95rem;color:var(--muted);font-weight:500;">/100</span></div>
            </div>
          </div>
        </div>

        <div class="panel-body">
          <div class="section-gap">
            <div class="section-label">Default Probability Scale</div>
            <div class="risk-scale-wrap">
              <div class="risk-scale-track">
                <div class="risk-zone-low"></div>
                <div class="risk-zone-med"></div>
                <div class="risk-zone-high"></div>
                <div class="risk-marker" style="left:${markerPos}%;"></div>
              </div>
              <div class="risk-scale-ticks">
                <span>0% Low</span>
                <span>28% Threshold</span>
                <span>50% Default Cutoff</span>
                <span>100% High</span>
              </div>
            </div>
          </div>

          <div class="section-gap" style="padding-top:16px;border-top:1px solid var(--border);">
            <div class="section-label">Key Attribution Signals</div>
            <div class="factor-grid">
              ${factors.map((f) => `
                <div class="factor-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <span style="font-size:0.8rem;font-weight:600;color:var(--text);">${f.label}</span>
                    <span style="font-size:0.7rem;font-weight:600;color:${f.direction === "up" ? "var(--high)" : "var(--low)"};">
                      ${f.direction === "up" ? "Risk Driver" : "Protective"}
                    </span>
                  </div>
                  <div class="factor-track">
                    <div class="factor-fill" style="width:${f.impact}%;background:${f.direction === "up" ? "var(--high)" : "var(--low)"};"></div>
                  </div>
                  <div style="display:flex;justify-content:space-between;font-size:0.7rem;color:var(--muted);">
                    <span>Recorded: <strong class="mono" style="color:var(--text);">${f.value}</strong></span>
                    <span>Benchmark: <strong class="mono" style="color:var(--text);">${f.benchmark}</strong></span>
                  </div>
                  ${f.desc ? `<div style="font-size:0.7rem;color:var(--muted);margin-top:5px;">${f.desc}</div>` : ""}
                </div>
              `).join("")}
            </div>
          </div>

          <div class="callout section-gap">
            <div style="font-size:0.86rem;font-weight:650;color:var(--text);margin-bottom:6px;">${res.recommendation.action}</div>
            <ul style="margin:0;padding-left:18px;font-size:0.8rem;color:var(--text-secondary);line-height:1.65;">
              ${res.recommendation.points.map((p) => `<li>${p}</li>`).join("")}
            </ul>
            <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border);font-size:0.72rem;color:var(--muted);">
              Educational ML simulation based on public Kaggle benchmark data — not commercial underwriting advice.
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <a href="/predictions" class="btn-secondary">View Assessment History &rarr;</a>
            <button type="button" class="btn-primary" id="anotherAssessmentBtn">Run Another Assessment</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById("anotherAssessmentBtn").addEventListener("click", window.resetAssessmentForm);
  }

  window.resetAssessmentForm = function () {
    resultView.style.display = "none";
    loadingView.style.display = "none";
    if (formLayout) formLayout.style.display = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (runBtn) runBtn.addEventListener("click", runAssessment);
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      form.reset();
      form.querySelectorAll(".field.err").forEach((el) => el.classList.remove("err"));
      hideError();
      updateSnapshot();
    });
  }

  updateSnapshot();
})();
