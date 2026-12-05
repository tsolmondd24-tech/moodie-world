/* ==========================================================================
   MOODIE WORLD — theme switching & preview
   ========================================================================== */
(function () {
  const MW = window.MW;
  const root = document.documentElement;
  const isAuth = root.dataset.auth === "1";

  function applyTheme(key) {
    root.dataset.theme = key;
    document.querySelectorAll("[data-theme-preview]").forEach((card) => {
      card.classList.toggle("is-active", card.dataset.themePreview === key);
    });
    document.querySelectorAll("[data-theme-set]").forEach((button) => {
      const active = button.dataset.themeSet === key;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      const bg = getComputedStyle(root).getPropertyValue("--bg").trim();
      if (bg) meta.setAttribute("content", bg);
    }
  }

  MW.applyTheme = applyTheme;

  // Home page: preview a theme without saving (guests only).
  document.querySelectorAll("[data-theme-preview]").forEach((card) => {
    card.addEventListener("click", () => {
      if (isAuth) {
        window.location.href = "/settings";
        return;
      }
      const key = card.dataset.themePreview;
      if (root.dataset.theme === key) return;
      applyTheme(key);
      const label = card.querySelector("h3") ? card.querySelector("h3").textContent.trim() : key;
      MW.toast(`${label} theme урьдчилан харж байна`, "info", 2600);
    });
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        card.click();
      }
    });
  });

  // Settings: persist the theme through the server.
  document.querySelectorAll("[data-theme-set]").forEach((button) => {
    button.addEventListener("click", async () => {
      const key = button.dataset.themeSet;
      if (button.classList.contains("is-active")) return;
      MW.setLoading(button, true);
      try {
        const result = await MW.api("/api/theme", { method: "POST", body: { theme: key } });
        applyTheme(key);
        const saved = document.getElementById("themeSaved");
        if (saved) saved.hidden = false;
        MW.toast(result.message, "success");
        setTimeout(() => window.location.reload(), 750);
      } catch (error) {
        MW.toast(error.message, "error");
      } finally {
        MW.setLoading(button, false);
      }
    });
  });
})();
