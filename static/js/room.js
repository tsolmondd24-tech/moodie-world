/* ==========================================================================
   MOODIE WORLD — drag & drop virtual room
   ========================================================================== */
(function () {
  const MW = window.MW;
  const dataNode = document.getElementById("room-data");
  if (!dataNode) return;

  let data = {};
  try {
    data = JSON.parse(dataNode.textContent || "{}");
  } catch (error) {
    data = {};
  }

  const itemsById = MW.itemIndex(data.items || []);
  const room = data.room || {};
  const theme = data.theme || "minimalist";
  let placements = (data.placements || []).map((row) => ({ ...row }));
  let selected = null;
  let dirty = false;

  const stage = document.getElementById("roomStage");
  const palette = document.getElementById("roomItems");
  const statusEl = document.getElementById("roomStatus");
  const paletteActions = document.getElementById("paletteActions");
  const removeButton = document.getElementById("removeSelected");
  const saveButton = document.getElementById("roomSave");

  function setStatus(text, tone) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.classList.toggle("is-ok", tone === "ok");
    statusEl.classList.toggle("is-error", tone === "error");
  }

  function paintStage() {
    stage.innerHTML = MW.art.roomSVG({
      room,
      theme,
      placements,
      itemsById,
      selected,
    });
    if (paletteActions) paletteActions.hidden = selected === null;
  }

  function paintPalette() {
    palette.innerHTML = (data.items || [])
      .map((item) => {
        const placed = placements.some((row) => row.item_id === item.id);
        return `<button type="button" class="room-item ${placed ? "is-placed" : ""}" data-palette="${
          item.id
        }" title="${MW.escape(item.name)}">
          <span class="item-art">${MW.art.itemSVG(item)}</span>
          <span>${MW.escape(item.name)}</span>
        </button>`;
      })
      .join("");
  }

  function markDirty() {
    dirty = true;
    setStatus("Хадгалаагүй өөрчлөлт");
  }

  palette.addEventListener("click", (event) => {
    const button = event.target.closest("[data-palette]");
    if (!button) return;
    const itemId = button.dataset.palette;
    const existingIndex = placements.findIndex((row) => row.item_id === itemId);
    if (existingIndex >= 0) {
      selected = existingIndex;
      paintStage();
      return;
    }
    placements.push({ item_id: itemId, x: 52, y: 74 });
    selected = placements.length - 1;
    paintStage();
    paintPalette();
    markDirty();
  });

  if (removeButton) {
    removeButton.addEventListener("click", () => {
      if (selected === null) return;
      placements.splice(selected, 1);
      selected = null;
      paintStage();
      paintPalette();
      markDirty();
    });
  }

  stage.addEventListener("pointerdown", (event) => {
    const object = event.target.closest(".room-object");
    if (!object) {
      selected = null;
      paintStage();
      return;
    }
    const index = Number(object.dataset.index);
    if (Number.isNaN(index) || !placements[index]) return;
    selected = index;
    const item = itemsById[placements[index].item_id];
    const shape = item && item.art ? item.art.shape : null;
    const size = MW.art.roomSize(shape);
    const rect = stage.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * 100;
    const py = ((event.clientY - rect.top) / rect.height) * 100;
    const offsetX = placements[index].x - px;
    const offsetY = placements[index].y - py;
    paintStage();

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const move = (moveEvent) => {
      const row = placements[index];
      row.x = clamp(((moveEvent.clientX - rect.left) / rect.width) * 100 + offsetX, 5, 95);
      row.y = clamp(((moveEvent.clientY - rect.top) / rect.height) * 100 + offsetY, 20, 95);
      const group = stage.querySelector(`.room-object[data-index="${index}"]`);
      if (group) {
        const x = (row.x / 100) * 1000 - size[0] / 2;
        const y = (row.y / 100) * 620 - size[1];
        group.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      }
    };
    const finish = () => {
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerup", finish);
      stage.removeEventListener("pointercancel", finish);
      dirty = true;
      paintStage();
      markDirty();
    };
    stage.setPointerCapture(event.pointerId);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerup", finish);
    stage.addEventListener("pointercancel", finish);
  });

  if (saveButton) {
    saveButton.addEventListener("click", async () => {
      MW.setLoading(saveButton, true);
      setStatus("Хадгалж байна...");
      try {
        const result = await MW.api("/api/room", {
          method: "POST",
          body: { items: placements },
        });
        setStatus("Хадгалсан ✓", "ok");
        MW.toast(result.message, "success");
        dirty = false;
      } catch (error) {
        setStatus(error.message, "error");
        MW.toast(error.message, "error");
      } finally {
        MW.setLoading(saveButton, false);
      }
    });
  }

  window.addEventListener("beforeunload", (event) => {
    if (!dirty) return;
    event.preventDefault();
    event.returnValue = "";
  });

  paintPalette();
  paintStage();
})();
