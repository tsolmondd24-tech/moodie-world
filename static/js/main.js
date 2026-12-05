/* ==========================================================================
   MOODIE WORLD — shared frontend helpers
   ========================================================================== */
(function () {
  const MW = (window.MW = window.MW || {});

  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));

  MW.$ = $;
  MW.$$ = $$;

  MW.escape = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  };

  MW.csrf = function () {
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? meta.content : "";
  };

  MW.formatCoins = function (value) {
    return String(Math.round(Number(value) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  };

  MW.api = async function (url, options) {
    const opts = Object.assign({ method: "GET" }, options || {});
    const headers = Object.assign({ "X-CSRFToken": MW.csrf() }, opts.headers || {});
    let body = opts.body;
    if (body && !(body instanceof FormData) && typeof body !== "string") {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }
    let response;
    try {
      response = await fetch(url, {
        credentials: "same-origin",
        headers,
        body,
        method: opts.method,
      });
    } catch (error) {
      throw new Error("Сүлжээний алдаа. Интернэт холболтоо шалгана уу.");
    }
    let data = null;
    try {
      data = await response.json();
    } catch (error) {
      data = null;
    }
    if (response.status === 401) {
      window.location.href = "/login";
      throw new Error("Нэвтрэх шаардлагатай.");
    }
    if (!response.ok || (data && data.ok === false)) {
      const message =
        (data && (data.error || data.message)) ||
        (response.status === 429
          ? "Хэт олон оролдлого. Түр хүлээнэ үү."
          : "Алдаа гарлаа. Дахин оролдоно уу.");
      throw new Error(message);
    }
    return data;
  };

  MW.toast = function (message, type = "info", timeout = 4200) {
    const stack = document.getElementById("toasts");
    if (!stack) return;
    const toast = document.createElement("div");
    toast.className = `toast is-${type}`;
    const mark = document.createElement("span");
    mark.className = "toast-mark";
    mark.textContent = type === "success" ? "✓" : type === "error" ? "!" : "·";
    const text = document.createElement("span");
    text.className = "toast-text";
    text.textContent = message;
    toast.appendChild(mark);
    toast.appendChild(text);
    stack.appendChild(toast);
    const remove = () => {
      toast.classList.add("is-leaving");
      setTimeout(() => toast.remove(), 320);
    };
    setTimeout(remove, timeout);
    toast.addEventListener("click", remove);
  };

  MW.setCoins = function (value, animate = true) {
    const balance = document.getElementById("coinBalance");
    const pill = document.getElementById("coinPill");
    const aside = document.getElementById("asideCoins");
    if (balance) {
      balance.textContent = MW.formatCoins(value);
      balance.dataset.coins = value;
    }
    if (aside) aside.textContent = MW.formatCoins(value);
    if (pill && animate) {
      pill.classList.remove("is-bump");
      void pill.offsetWidth;
      pill.classList.add("is-bump");
    }
  };

  MW.burst = function (amount) {
    const pill = document.getElementById("coinPill");
    if (!pill) return;
    const rect = pill.getBoundingClientRect();
    const node = document.createElement("span");
    node.className = "coin-burst";
    node.textContent = `+${amount} ✦`;
    node.style.left = `${rect.left + rect.width / 2 - 16}px`;
    node.style.top = `${rect.top}px`;
    document.body.appendChild(node);
    setTimeout(() => node.remove(), 1600);
  };

  MW.award = function (awards) {
    (awards || []).forEach((award) => {
      if (!award || !award.amount) return;
      MW.toast(`+${award.amount} зоос · ${award.reason}`, "success", 3400);
      MW.burst(award.amount);
    });
  };

  MW.setLoading = function (button, loading) {
    if (!button) return;
    button.classList.toggle("is-loading", !!loading);
    button.disabled = !!loading;
  };

  MW.autoGrow = function (textarea) {
    const resize = () => {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
    };
    textarea.addEventListener("input", resize);
    resize();
  };

  MW.confirm = function (options) {
    const opts = options || {};
    return new Promise((resolve) => {
      const backdrop = document.createElement("div");
      backdrop.className = "mw-modal-backdrop";
      backdrop.innerHTML = `
        <div class="mw-modal" role="dialog" aria-modal="true" aria-labelledby="mwModalTitle">
          <h3 id="mwModalTitle"></h3>
          <p class="mw-modal-message"></p>
          <label class="field mw-modal-field" hidden>
            <span>Баталгаажуулахын тулд бичнэ үү</span>
            <input type="text" autocomplete="off">
          </label>
          <div class="mw-modal-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-cancel></button>
            <button type="button" class="btn ${opts.danger ? "btn-danger" : "btn-primary"} btn-sm" data-ok></button>
          </div>
        </div>`;
      const modal = backdrop.querySelector(".mw-modal");
      modal.querySelector("h3").textContent = opts.title || "Баталгаажуулах";
      modal.querySelector(".mw-modal-message").textContent = opts.message || "";
      const input = modal.querySelector("input");
      const field = modal.querySelector(".mw-modal-field");
      const okButton = modal.querySelector("[data-ok]");
      const cancelButton = modal.querySelector("[data-cancel]");
      okButton.textContent = opts.confirmText || "Тийм";
      cancelButton.textContent = opts.cancelText || "Болих";
      if (opts.requireText) {
        field.hidden = false;
        field.querySelector("span").textContent = `"${opts.requireText}" гэж бичнэ үү`;
        okButton.disabled = true;
        input.addEventListener("input", () => {
          okButton.disabled = input.value.trim() !== opts.requireText;
        });
      }
      const close = (result) => {
        document.removeEventListener("keydown", onKey);
        backdrop.remove();
        resolve(result);
      };
      const onKey = (event) => {
        if (event.key === "Escape") close(false);
        if (event.key === "Enter" && !okButton.disabled && document.activeElement === input) {
          close(true);
        }
      };
      okButton.addEventListener("click", () => close(true));
      cancelButton.addEventListener("click", () => close(false));
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) close(false);
      });
      document.addEventListener("keydown", onKey);
      document.body.appendChild(backdrop);
      setTimeout(() => (opts.requireText ? input : okButton).focus(), 40);
    });
  };

  MW.itemIndex = function (items) {
    const map = {};
    (items || []).forEach((item) => {
      if (item && item.id) map[item.id] = item;
    });
    return map;
  };

  /* ---------------------------------------------------------------- boot */
  function initNav() {
    const toggle = document.querySelector("[data-nav-toggle]");
    const topbar = document.querySelector(".topbar");
    if (!toggle || !topbar) return;
    toggle.addEventListener("click", () => {
      const open = topbar.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("click", (event) => {
      if (!topbar.contains(event.target)) {
        topbar.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  function initMiniAvatar() {
    const node = document.querySelector("[data-mini-avatar]");
    const data = document.getElementById("avatar-data");
    if (!node || !data) return;
    try {
      const items = JSON.parse(data.textContent || "{}");
      node.innerHTML = MW.art.avatar(items, { crop: true });
    } catch (error) {
      /* header avatar is decorative */
    }
  }

  MW.refreshMiniAvatar = function (items) {
    const node = document.querySelector("[data-mini-avatar]");
    if (node) node.innerHTML = MW.art.avatar(items || {}, { crop: true });
  };

  function initFlashes() {
    const data = document.getElementById("flash-data");
    if (!data) return;
    try {
      const messages = JSON.parse(data.textContent || "[]");
      messages.forEach((entry, index) => {
        const category = entry[0] === "error" || entry[0] === "danger" ? "error" : entry[0] === "success" ? "success" : "info";
        setTimeout(() => MW.toast(entry[1], category), index * 220);
      });
    } catch (error) {
      /* ignore malformed flash payloads */
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initNav();
    initMiniAvatar();
    initFlashes();
  });
})();
