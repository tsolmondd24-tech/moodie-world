/* ==========================================================================
   MOODIE WORLD — diary editor, mood picker, stickers, search
   ========================================================================== */
(function () {
  const MW = window.MW;
  const root = document.getElementById("diaryApp");
  if (!root) return;

  const $ = (selector) => root.querySelector(selector);
  const dataNode = document.getElementById("diary-data");
  const config = JSON.parse(dataNode ? dataNode.textContent : "{}");
  const today = config.today || root.dataset.today;
  const currentDate = root.dataset.date;
  const privateMode = root.dataset.private === "1";

  const form = $("#diaryForm");
  const titleInput = $("#diaryTitle");
  const bodyInput = $("#diaryBody");
  const stickersField = $("#stickersField");
  const stickerTray = $("#stickerTray");
  const stickerToggle = $("#stickerToggle");
  const stickerSelected = $("#stickerSelected");
  const imageInput = $("#imageInput");
  const imagePreview = $("#imagePreview");
  const imagePreviewImg = $("#imagePreviewImg");
  const removeImageButton = $("#removeImage");
  const removeImageField = $("#removeImageField");
  const status = $("#editorStatus");
  const saveButton = $("#saveButton");
  const charCount = $("#charCount");

  const initialMoodChip = form.querySelector(".mood-chip.is-selected");
  let mood = initialMoodChip ? initialMoodChip.dataset.mood : "";
  let stickers = [];
  let imageFile = null;
  let imageRemoved = false;
  let previewUrl = null;

  try {
    stickers = JSON.parse(stickersField.value || "[]");
    if (!Array.isArray(stickers)) stickers = [];
  } catch (error) {
    stickers = [];
  }

  /* ------------------------------------------------------------- helpers */
  function setStatus(message, tone) {
    if (!status) return;
    status.textContent = message || "";
    status.classList.toggle("is-error", tone === "error");
    status.classList.toggle("is-ok", tone === "ok");
  }

  function syncStickers() {
    stickersField.value = JSON.stringify(stickers);
    stickerSelected.innerHTML = stickers
      .map(
        (sticker) =>
          `<span class="selected-sticker">${MW.escape(sticker)}<button type="button" data-remove-sticker="${MW.escape(
            sticker
          )}" aria-label="Sticker хасах">×</button></span>`
      )
      .join("");
    stickerTray.querySelectorAll("[data-sticker]").forEach((button) => {
      button.classList.toggle("is-selected", stickers.includes(button.dataset.sticker));
    });
  }

  function dateShift(days) {
    const current = new Date(`${currentDate}T12:00:00`);
    current.setDate(current.getDate() + days);
    const next = current.toISOString().slice(0, 10);
    if (next > today) return;
    window.location.href = `/diary?date=${next}`;
  }

  /* ------------------------------------------------------------- stickers */
  if (stickerToggle && stickerTray) {
    stickerToggle.addEventListener("click", () => {
      const open = stickerTray.hidden;
      stickerTray.hidden = !open;
      stickerToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  stickerTray.addEventListener("click", (event) => {
    const button = event.target.closest("[data-sticker]");
    if (!button) return;
    const sticker = button.dataset.sticker;
    if (stickers.includes(sticker)) {
      stickers = stickers.filter((value) => value !== sticker);
    } else {
      if (stickers.length >= 16) {
        MW.toast("Sticker хамгийн ихдээ 16 ширхэг.", "error");
        return;
      }
      stickers.push(sticker);
    }
    syncStickers();
  });

  stickerSelected.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-sticker]");
    if (!button) return;
    stickers = stickers.filter((value) => value !== button.dataset.removeSticker);
    syncStickers();
  });

  syncStickers();

  /* ------------------------------------------------------------- typing */
  function updateCount() {
    charCount.textContent = MW.formatCoins((bodyInput.value || "").length);
  }
  bodyInput.addEventListener("input", updateCount);
  updateCount();

  bodyInput.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      form.requestSubmit();
    }
  });

  /* ------------------------------------------------------------- mood */
  form.querySelectorAll(".mood-chip").forEach((chip) => {
    chip.addEventListener("click", async () => {
      const nextMood = chip.dataset.mood;
      form.querySelectorAll(".mood-chip").forEach((item) => {
        const active = item === chip;
        item.classList.toggle("is-selected", active);
        item.setAttribute("aria-pressed", active ? "true" : "false");
      });
      mood = nextMood;
      try {
        const result = await MW.api("/api/mood", {
          method: "POST",
          body: { mood: nextMood, date: currentDate },
        });
        MW.setCoins(result.coins);
        if (result.awards && result.awards.length) {
          MW.award(result.awards);
        } else {
          MW.toast("Mood солигдлоо.", "info", 2000);
        }
      } catch (error) {
        MW.toast(error.message, "error");
      }
    });
  });

  /* ------------------------------------------------------------- image */
  function showPreview(src) {
    imagePreviewImg.src = src;
    imagePreview.hidden = false;
    removeImageButton.hidden = false;
  }

  if (imageInput) {
    imageInput.addEventListener("change", () => {
      const file = imageInput.files && imageInput.files[0];
      if (!file) return;
      if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) {
        MW.toast("Зөвхөн PNG, JPG, WEBP эсвэл GIF зураг.", "error");
        imageInput.value = "";
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        MW.toast("Зургийн хэмжээ 5MB-аас бага байх ёстой.", "error");
        imageInput.value = "";
        return;
      }
      imageFile = file;
      imageRemoved = false;
      removeImageField.value = "0";
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(file);
      showPreview(previewUrl);
      MW.toast("Зураг хавсаргалаа. Хадгалахад орно.", "info", 2200);
    });
  }

  const imageButton = $("#imageButton");
  if (imageButton && imageInput) {
    imageButton.addEventListener("click", () => imageInput.click());
  }

  if (removeImageButton) {
    removeImageButton.addEventListener("click", () => {
      imageFile = null;
      imageRemoved = true;
      removeImageField.value = "1";
      imageInput.value = "";
      imagePreview.hidden = true;
      imagePreviewImg.removeAttribute("src");
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
      }
      MW.toast("Зургийг хаслаа. Хадгалахад орно.", "info", 2200);
    });
  }

  /* ------------------------------------------------------------- save */
  function updateStreak(value) {
    const pill = document.querySelector(".streak-pill");
    if (pill && typeof value === "number") {
      pill.innerHTML = `<span aria-hidden="true">✦</span> ${value} өдрийн дараалал`;
    }
  }

  function ensureDeleteButton() {
    if (root.querySelector("#deleteEntry")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.id = "deleteEntry";
    button.className = "btn btn-danger-ghost btn-sm";
    button.textContent = "Устгах";
    button.addEventListener("click", deleteEntry);
    saveButton.parentNode.insertBefore(button, saveButton);
  }

  async function deleteEntry() {
    const entryId = root.dataset.entryId;
    if (!entryId) return;
    const confirmed = await MW.confirm({
      title: "Diary устгах уу?",
      message: "Энэ өдрийн diary бүрмөсөн устана. Mood түүх хэвээр үлдэнэ.",
      confirmText: "Устгах",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await MW.api(`/api/diary/${entryId}`, { method: "DELETE" });
      MW.toast("Diary устгагдлаа.", "success");
      setTimeout(() => (window.location.href = "/diary"), 500);
    } catch (error) {
      MW.toast(error.message, "error");
    }
  }

  const existingDelete = $("#deleteEntry");
  if (existingDelete) existingDelete.addEventListener("click", deleteEntry);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const title = titleInput.value.trim();
    const body = bodyInput.value.trim();
    if (!title && !body) {
      setStatus("Ядаж гарчиг эсвэл бичвэр бичнэ үү.", "error");
      titleInput.focus();
      return;
    }
    const payload = new FormData();
    payload.append("date", currentDate);
    payload.append("title", title);
    payload.append("body", bodyInput.value);
    payload.append("mood", mood || "");
    payload.append("stickers", JSON.stringify(stickers));
    if (imageFile) payload.append("image", imageFile);
    if (imageRemoved) payload.append("remove_image", "1");

    MW.setLoading(saveButton, true);
    setStatus("Хадгалж байна...");
    try {
      const result = await MW.api("/api/diary", { method: "POST", body: payload });
      MW.setCoins(result.coins);
      MW.award(result.awards);
      if (!result.awards.length) {
        MW.toast(result.message || "Diary хадгалагдлаа.", "success");
      }
      root.dataset.hasEntry = "1";
      root.dataset.entryId = result.entry.id;
      imageFile = null;
      imageRemoved = false;
      removeImageField.value = "0";
      if (result.entry.image_url) showPreview(`${result.entry.image_url}?v=${Date.now()}`);
      updateStreak(result.streak);
      ensureDeleteButton();
      setStatus("Хадгалсан ✓", "ok");
      saveButton.querySelector(".btn-label").textContent = "Хадгалсан";
      setTimeout(() => {
        if (saveButton.querySelector(".btn-label")) saveButton.querySelector(".btn-label").textContent = "Хадгалах";
      }, 2400);
    } catch (error) {
      setStatus(error.message, "error");
      MW.toast(error.message, "error");
    } finally {
      MW.setLoading(saveButton, false);
    }
  });

  /* ------------------------------------------------------------- date */
  const datePicker = $("#datePicker");
  if (datePicker) {
    datePicker.addEventListener("change", () => {
      if (datePicker.value) window.location.href = `/diary?date=${datePicker.value}`;
    });
  }
  const prevDay = $("#prevDay");
  const nextDay = $("#nextDay");
  if (prevDay) prevDay.addEventListener("click", () => dateShift(-1));
  if (nextDay) nextDay.addEventListener("click", () => dateShift(1));

  /* ------------------------------------------------------------- search */
  const searchForm = $("#searchForm");
  const searchInput = $("#diarySearch");
  const recentList = $("#recentList");
  const searchResults = $("#searchResults");

  function renderResults(entries) {
    if (!entries.length) {
      searchResults.innerHTML = `<p class="empty-note">Илэрц олдсонгүй.</p>`;
    } else {
      searchResults.innerHTML = entries
        .map((entry) => {
          const day = entry.date.slice(8, 10).replace(/^0/, "");
          const month = entry.date.slice(5, 7).replace(/^0/, "");
          return `<a class="recent-item" href="/diary?date=${entry.date}">
            <span class="recent-day">${day}<small>${month} сар</small></span>
            <span class="recent-main">
              <strong>${MW.escape(entry.title)}</strong>
              <small>${MW.escape(entry.preview || "")}</small>
            </span>
          </a>`;
        })
        .join("");
    }
    searchResults.hidden = false;
    recentList.hidden = true;
  }

  if (searchForm) {
    searchForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const query = searchInput.value.trim();
      if (!query) {
        searchResults.hidden = true;
        recentList.hidden = false;
        return;
      }
      try {
        const result = await MW.api(`/api/diary/list?q=${encodeURIComponent(query)}`);
        renderResults(result.entries || []);
      } catch (error) {
        MW.toast(error.message, "error");
      }
    });
    searchInput.addEventListener("input", () => {
      if (!searchInput.value.trim()) {
        searchResults.hidden = true;
        recentList.hidden = false;
      }
    });
  }

  if (privateMode) {
    setStatus("Нууцлалын горим идэвхтэй", "ok");
  }
})();
