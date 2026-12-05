/* ==========================================================================
   MOODIE WORLD — character customization
   ========================================================================== */
(function () {
  const MW = window.MW;
  const dataNode = document.getElementById("avatar-page-data");
  if (!dataNode) return;

  let data = {};
  try {
    data = JSON.parse(dataNode.textContent || "{}");
  } catch (error) {
    data = {};
  }

  const groups = data.groups || [];
  const allItems = {};
  groups.forEach((group) => (group.items || []).forEach((item) => (allItems[item.id] = item)));

  const SLOT_BY_CAT = {
    characters: "character",
    hairstyles: "hair",
    eyes: "eyes",
    clothes: "clothes",
    shoes: "shoes",
    hats: "hat",
    bags: "bag",
    accessories: "accessory",
  };

  const state = Object.assign({}, data.config || {});
  const stage = document.getElementById("avatarStage");
  const panels = document.getElementById("avatarPanels");
  const statusEl = document.getElementById("avatarStatus");
  const caption = document.getElementById("avatarCaption");
  const saveButton = document.getElementById("avatarSave");

  function setStatus(text, tone) {
    if (!statusEl) return;
    statusEl.textContent = text || "";
    statusEl.classList.toggle("is-ok", tone === "ok");
    statusEl.classList.toggle("is-error", tone === "error");
  }

  function itemsForState() {
    const output = {};
    Object.keys(state).forEach((slot) => {
      const item = allItems[state[slot]];
      if (item) output[slot] = item;
    });
    return output;
  }

  function paintStage() {
    const items = itemsForState();
    stage.innerHTML = MW.art.avatar(items);
    MW.refreshMiniAvatar(items);
    if (caption) {
      const names = ["character", "clothes", "hair", "hat", "accessory"]
        .map((slot) => (items[slot] ? items[slot].name : ""))
        .filter(Boolean);
      caption.textContent = names.length ? names.join(" · ") : "Элементүүдийг сонгоорой.";
    }
  }

  function paintPanels() {
    groups.forEach((group) => {
      const panel = panels.querySelector(`[data-panel="${group.key}"]`);
      if (!panel) return;
      const slot = SLOT_BY_CAT[group.key];
      panel.innerHTML = (group.items || [])
        .map((item) => {
          const equipped = state[slot] === item.id;
          const owned = !!item.owned;
          const tag = owned
            ? equipped
              ? "Өмссэн"
              : "Эзэмшсэн"
            : `🔒 ${item.price} зоос`;
          return `<button type="button" class="avatar-item ${equipped ? "is-equipped" : ""} ${
            owned ? "" : "is-locked"
          }" data-id="${item.id}" data-cat="${group.key}" aria-pressed="${equipped}" title="${
            owned ? MW.escape(item.name) : "Дэлгүүрээс авах"
          }">
            ${equipped ? '<span class="item-badge">✓</span>' : ""}
            <span class="item-art">${MW.art.itemSVG(item)}</span>
            <span class="avatar-item-name">${MW.escape(item.name)}</span>
            <span class="avatar-item-tag">${tag}</span>
          </button>`;
        })
        .join("");
    });
  }

  panels.addEventListener("click", (event) => {
    const button = event.target.closest(".avatar-item");
    if (!button) return;
    const item = allItems[button.dataset.id];
    const slot = SLOT_BY_CAT[button.dataset.cat];
    if (!item || !slot) return;
    if (!item.owned) {
      MW.toast("Энэ зүйлийг эзэмшээгүй байна. Дэлгүүр рүү хөтөлж байна...", "info", 1800);
      setTimeout(() => {
        window.location.href = `/shop?cat=${button.dataset.cat}`;
      }, 650);
      return;
    }
    state[slot] = item.id;
    paintStage();
    paintPanels();
    setStatus("Хадгалаагүй өөрчлөлт");
  });

  document.querySelectorAll("[data-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      const key = tab.dataset.tab;
      document.querySelectorAll("[data-tab]").forEach((other) => {
        const active = other === tab;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-selected", active ? "true" : "false");
      });
      document.querySelectorAll("[data-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.panel !== key;
      });
    });
  });

  if (saveButton) {
    saveButton.addEventListener("click", async () => {
      MW.setLoading(saveButton, true);
      setStatus("Хадгалж байна...");
      try {
        const result = await MW.api("/api/avatar", {
          method: "POST",
          body: { config: state },
        });
        setStatus("Хадгалсан ✓", "ok");
        MW.toast(result.message || "Баатар хадгалагдлаа.", "success");
      } catch (error) {
        setStatus(error.message, "error");
        MW.toast(error.message, "error");
      } finally {
        MW.setLoading(saveButton, false);
      }
    });
  }

  paintPanels();
  paintStage();
})();
