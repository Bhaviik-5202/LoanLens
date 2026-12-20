// LoanLens — Theme Manager, Mobile Drawer, Live API Status & Counters
(function () {
  const root = document.documentElement;
  let current = localStorage.getItem("loanlens-theme") || localStorage.getItem("loanml-theme");
  if (!current) {
    current = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  root.setAttribute("data-theme", current);

  function renderThemeIcon(btn, mode) {
    btn.setAttribute("aria-pressed", mode === "dark" ? "true" : "false");
    btn.setAttribute("title", mode === "dark" ? "Switch to light mode" : "Switch to dark mode");
    btn.innerHTML = mode === "dark"
      ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
      : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>';
  }

  document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("themeBtn");
    if (btn) {
      renderThemeIcon(btn, root.getAttribute("data-theme") || "light");
      btn.addEventListener("click", () => {
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        localStorage.setItem("loanlens-theme", next);
        renderThemeIcon(btn, next);
        window.dispatchEvent(new CustomEvent("loanlens:themechange", { detail: { theme: next } }));
      });
    }

    // Mobile slide-over navigation drawer
    const toggleBtn = document.getElementById("sbToggle");
    const closeBtn = document.getElementById("drawerClose");
    const drawer = document.getElementById("mobileDrawer");
    const backdrop = document.getElementById("sbBackdrop");

    if (toggleBtn && drawer) {
      function setOpen(open) {
        drawer.classList.toggle("open", open);
        drawer.setAttribute("aria-hidden", open ? "false" : "true");
        toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
        toggleBtn.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
        if (backdrop) {
          backdrop.hidden = !open;
          requestAnimationFrame(() => backdrop.classList.toggle("open", open));
        }
        document.body.style.overflow = open ? "hidden" : "";
      }

      toggleBtn.addEventListener("click", () => setOpen(!drawer.classList.contains("open")));
      if (closeBtn) closeBtn.addEventListener("click", () => setOpen(false));
      if (backdrop) backdrop.addEventListener("click", () => setOpen(false));
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && drawer.classList.contains("open")) {
          setOpen(false);
          toggleBtn.focus();
        }
      });
    }

    // Live health status indicator
    const statusText = document.getElementById("apiStatusText");
    if (statusText) {
      fetch("/api/health")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && data.status === "ok") {
            statusText.textContent = "ML Ready";
          }
        })
        .catch(() => {
          statusText.textContent = "API Offline";
        });
    }

    // Animated counters
    document.querySelectorAll("[data-count]").forEach((el) => {
      const target = parseFloat(el.dataset.count);
      const suffix = el.dataset.suffix || "";
      const decimals = el.dataset.count.includes(".") ? 1 : 0;
      let cur = 0;
      const steps = 28;
      const inc = target / steps;
      const iv = setInterval(() => {
        cur += inc;
        if (cur >= target) {
          cur = target;
          clearInterval(iv);
        }
        el.textContent = cur.toFixed(decimals) + suffix;
      }, 20);
    });
  });
})();
