/* ==========================================================================
   MOODIE WORLD — shop & inventory
   ========================================================================== */
(function () {
  const MW = window.MW;
  const dataNode = document.getElementById("shop-data");
  if (!dataNode) return;

  let data = {};
  try {
    data = JSON.parse(dataNode.textContent || "{}");
  } catch (error) {
    data = {};
  }

  const items = MW.itemIndex(data.items || []);
  let coins = Number(data.coins) || 0;

  document.querySelectorAll("[data-art-item]").forEach((node) => {
    const item = items[node.dataset.artItem];
    if (item) node.innerHTML = MW.art.itemSVG(item);
  });

  function refreshBuyState() {
    document.querySelectorAll("[data-buy]").forEach((button) => {
      const price = Number(button.dataset.price);
      const poor = coins < price;
      button.disabled = poor;
      button.classList.toggle("is-disabled", poor);
      button.title = poor ? "Зоос хүрэлцэхгүй байна" : "";
    });
  }

  function markOwned(card, item) {
    card.classList.add("is-owned");
    const thumb = card.querySelector(".shop-thumb");
    if (thumb && !thumb.querySelector(".owned-badge")) {
      const badge = document.createElement("span");
      badge.className = "owned-badge";
      badge.textContent = "Эзэмшсэн";
      thumb.appendChild(badge);
    }
    const foot = card.querySelector(".shop-foot");
    if (foot) {
      const isRoom = item.cat === "furniture" || item.cat === "decorations";
      foot.innerHTML = `<a class="btn btn-ghost btn-sm" href="${
        isRoom ? "/room" : "/avatar"
      }">${isRoom ? "Өрөөнд тавих" : "Өмсөх"}</a>`;
    }
  }

  document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-buy]");
    if (!button) return;
    const item = items[button.dataset.buy];
    if (!item) return;
    if (coins < item.price) {
      MW.toast("Зоос хүрэлцэхгүй байна. Diary бичиж зоос цуглуулаарай.", "error");
      return;
    }
    const confirmed = await MW.confirm({
      title: "Худалдан авах уу?",
      message: `${item.name} — ${MW.formatCoins(item.price)} зоос. Одоогийн үлдэгдэл: ${MW.formatCoins(
        coins
      )} зоос.`,
      confirmText: "Авах",
    });
    if (!confirmed) return;

    MW.setLoading(button, true);
    try {
      const result = await MW.api("/api/shop/buy", {
        method: "POST",
        body: { item_id: item.id },
      });
      coins = Number(result.coins);
      MW.setCoins(coins);
      MW.toast(result.message, "success");
      const card = button.closest("[data-shop-item]");
      if (card) markOwned(card, item);
      refreshBuyState();
    } catch (error) {
      MW.toast(error.message, "error");
    } finally {
      MW.setLoading(button, false);
      refreshBuyState();
    }
  });

  refreshBuyState();
})();
