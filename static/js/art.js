/* ==========================================================================
   MOODIE WORLD — SVG art engine
   Characters, shop thumbnails and the virtual room are drawn from the catalog
   art descriptors, so every theme changes colours and shapes coherently.
   ========================================================================== */
(function () {
  const MW = (window.MW = window.MW || {});
  let uidCounter = 0;
  const uid = (prefix) => `${prefix}${++uidCounter}`;

  const SILHOUETTES = {
    classic: { headRX: 50, headRY: 51, headCY: 108, torso: 36, hip: 238, foot: 286 },
    soft: { headRX: 53, headRY: 49, headCY: 106, torso: 39, hip: 236, foot: 284 },
    tall: { headRX: 45, headRY: 47, headCY: 98, torso: 33, hip: 244, foot: 292 },
    petite: { headRX: 47, headRY: 48, headCY: 112, torso: 31, hip: 234, foot: 282 },
  };

  const FALLBACK = {
    skin: "#efd7c3",
    hair: "#6b5747",
    clothes: "#e8ddce",
    accent: "#8b735e",
  };

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function hexToRgb(hex) {
    let value = String(hex || "").replace("#", "").trim();
    if (value.length === 3) value = value.split("").map((c) => c + c).join("");
    if (!/^[0-9a-fA-F]{6}$/.test(value)) return [139, 115, 94];
    return [
      parseInt(value.slice(0, 2), 16),
      parseInt(value.slice(2, 4), 16),
      parseInt(value.slice(4, 6), 16),
    ];
  }

  function toHex(rgb) {
    return "#" + rgb.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
  }

  function mix(hex, target, amount) {
    const a = hexToRgb(hex);
    const b = hexToRgb(target);
    return toHex(a.map((v, i) => v + (b[i] - v) * amount));
  }

  const shade = (hex, amount = 0.16) => mix(hex, "#000000", amount);
  const tint = (hex, amount = 0.2) => mix(hex, "#ffffff", amount);

  function artOf(item, fallback) {
    return (item && item.art) || fallback || {};
  }

  /* ---------------------------------------------------------------- eyes */
  function eyesShape(shape, cx, cy, color) {
    const dark = color || "#3a2e27";
    const glint = `<circle cx="${cx - 2.4}" cy="${cy - 2.6}" r="1.5" fill="#fff" opacity=".9"/>`;
    switch (shape) {
      case "soft":
        return `<g><path d="M${cx - 7},${cy} q7 -6 14 0" stroke="${dark}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M${cx - 7.5},${cy - 3.4} l-2.6 -2.6" stroke="${dark}" stroke-width="1.4" stroke-linecap="round"/></g>`;
      case "bold":
        return `<g><ellipse cx="${cx}" cy="${cy}" rx="6" ry="6.4" fill="${dark}"/><path d="M${cx - 8},${cy - 5.6} q8 -4 16 0" stroke="${dark}" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="${cx - 2}" cy="${cy - 2.6}" r="1.8" fill="#fff"/><circle cx="${cx + 2.4}" cy="${cy + 1.6}" r="0.9" fill="#fff" opacity=".75"/></g>`;
      case "sleepy":
        return `<g><path d="M${cx - 7},${cy + 1} q7 4 14 0" stroke="${dark}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M${cx + 4.6},${cy - 2.4} l3 -2" stroke="${dark}" stroke-width="1.3" stroke-linecap="round"/></g>`;
      case "round":
      default:
        return `<g><circle cx="${cx}" cy="${cy}" r="5.4" fill="${dark}"/>${glint}<circle cx="${cx + 2}" cy="${cy + 2}" r="0.9" fill="#fff" opacity=".6"/></g>`;
    }
  }

  function brows(cx, cy, color) {
    return `<g stroke="${shade(color, 0.15)}" stroke-width="2.2" stroke-linecap="round" opacity=".85">
      <path d="M${cx - 23},${cy - 15} q7 -3 12 0"/>
      <path d="M${cx + 11},${cy - 15} q5 -3 12 0"/>
    </g>`;
  }

  /* ---------------------------------------------------------------- hair */
  function hairBack(shape, p, color) {
    const { cx, headRX, headRY, headCY } = p;
    const cap = `<ellipse cx="${cx}" cy="${headCY - 4}" rx="${headRX + 4}" ry="${headRY + 5}" fill="${color}"/>`;
    const panel = (x) =>
      `<rect x="${x}" y="${headCY - 10}" width="21" height="${headRY + 92}" rx="10" fill="${color}"/>`;
    const shortPanel = (x) =>
      `<rect x="${x}" y="${headCY - 10}" width="19" height="${headRY + 12}" rx="9" fill="${color}"/>`;

    switch (shape) {
      case "long":
        return `${cap}${panel(cx - headRX - 11)}${panel(cx + headRX - 10)}`;
      case "wavy": {
        const bottom = headCY + headRY + 74;
        return `${cap}${panel(cx - headRX - 12)}${panel(cx + headRX - 9)}
          <g fill="${color}">
            <circle cx="${cx - headRX - 1}" cy="${bottom}" r="13"/>
            <circle cx="${cx - headRX + 8}" cy="${bottom + 8}" r="10"/>
            <circle cx="${cx + headRX + 1}" cy="${bottom}" r="13"/>
            <circle cx="${cx + headRX - 8}" cy="${bottom + 8}" r="10"/>
          </g>`;
      }
      case "bob":
        return `${cap}${shortPanel(cx - headRX - 5)}${shortPanel(cx + headRX - 14)}`;
      case "curly": {
        const dots = [
          [-headRX - 2, 8, 14], [headRX + 2, 8, 14],
          [-headRX + 4, -headRY + 2, 12], [headRX - 4, -headRY + 2, 12],
          [0, -headRY - 6, 13], [-headRX + 14, headRY + 6, 11], [headRX - 14, headRY + 6, 11],
          [-headRX - 8, -20, 10], [headRX + 8, -20, 10],
        ];
        return `<g fill="${color}">${dots
          .map(([dx, dy, r]) => `<circle cx="${cx + dx}" cy="${headCY + dy}" r="${r}"/>`)
          .join("")}</g>`;
      }
      case "bun":
        return `<circle cx="${cx}" cy="${headCY - headRY - 12}" r="17" fill="${color}"/>${cap}`;
      case "pigtail":
        return `${cap}
          <g fill="${color}">
            <circle cx="${cx - headRX - 14}" cy="${headCY + 34}" r="19"/>
            <circle cx="${cx + headRX + 14}" cy="${headCY + 34}" r="19"/>
            <rect x="${cx - headRX - 8}" y="${headCY + 16}" width="12" height="9" rx="4"/>
            <rect x="${cx + headRX - 4}" y="${headCY + 16}" width="12" height="9" rx="4"/>
          </g>`;
      case "short":
      case "sleek":
      default:
        return cap;
    }
  }

  function hairFront(shape, p, color) {
    const { cx, headRX, headRY, headCY } = p;
    const top = headCY - headRY;
    if (shape === "sleek") {
      return `<path d="M${cx - headRX - 1},${headCY - 6} C${cx - headRX - 2},${top - 12} ${cx - 18},${top - 12} ${cx},${top - 10} C${cx + 22},${top - 12} ${cx + headRX + 2},${top - 12} ${cx + headRX + 1},${headCY - 6} C${cx + headRX - 10},${top + 2} ${cx + 26},${top + 4} ${cx + 6},${top + 12} C${cx - 14},${top + 2} ${cx - headRX + 8},${top + 6} ${cx - headRX - 1},${headCY - 6} Z" fill="${color}"/>
        <path d="M${cx + 2},${top - 8} q8 10 6 22" stroke="${shade(color, 0.22)}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    }
    if (shape === "curly") {
      return `<g fill="${color}">
        <circle cx="${cx - 30}" cy="${top + 6}" r="14"/>
        <circle cx="${cx - 10}" cy="${top - 2}" r="15"/>
        <circle cx="${cx + 14}" cy="${top}" r="15"/>
        <circle cx="${cx + 34}" cy="${top + 8}" r="13"/>
        <circle cx="${cx + 42}" cy="${top + 22}" r="10"/>
      </g>`;
    }
    if (shape === "pigtail") {
      return `<path d="M${cx - headRX},${headCY - 8} C${cx - headRX},${top - 10} ${cx + headRX},${top - 10} ${cx + headRX},${headCY - 8} C${cx + 30},${top + 4} ${cx + 4},${top + 10} ${cx - 4},${headCY - headRY + 20} C${cx - 22},${top + 12} ${cx - headRX + 8},${top + 16} ${cx - headRX},${headCY - 8} Z" fill="${color}"/>`;
    }
    return `<path d="M${cx - headRX},${headCY - 8}
      C${cx - headRX - 2},${top - 12} ${cx + headRX + 2},${top - 12} ${cx + headRX},${headCY - 8}
      C${cx + headRX - 6},${top + 16} ${cx + 26},${top + 16} ${cx + 10},${top + 18}
      C${cx - 2},${top + 30} ${cx - 26},${top + 18} ${cx - headRX},${headCY - 8} Z" fill="${color}"/>
      <path d="M${cx - headRX - 1},${headCY - 12} q-2 26 3 40" stroke="${color}" stroke-width="9" fill="none" stroke-linecap="round"/>
      <path d="M${cx + headRX + 1},${headCY - 12} q2 26 -3 40" stroke="${color}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
  }

  /* ---------------------------------------------------------------- outfit */
  function torsoPath(p, color, bottomY) {
    const { cx, torso, shoulderY } = p;
    const bottom = bottomY || p.hip;
    return `<path d="M${cx - torso},${shoulderY + 12} Q${cx - torso},${shoulderY} ${cx - torso + 13},${shoulderY} L${cx + torso - 13},${shoulderY} Q${cx + torso},${shoulderY} ${cx + torso},${shoulderY + 12} L${cx + torso - 2},${bottom} Q${cx},${bottom + 9} ${cx - torso + 2},${bottom} Z" fill="${color}" stroke="${shade(color, 0.1)}" stroke-width="1.4"/>`;
  }

  function outfit(kind, p, color, accent, skin) {
    const { cx, torso, shoulderY, hip } = p;
    switch (kind) {
      case "dress": {
        const waist = hip - 24;
        return `<path d="M${cx - torso},${shoulderY + 12} Q${cx - torso},${shoulderY} ${cx - torso + 13},${shoulderY} L${cx + torso - 13},${shoulderY} Q${cx + torso},${shoulderY} ${cx + torso},${shoulderY + 12} L${cx + torso - 6},${waist} L${cx + torso + 20},${hip + 34} Q${cx},${hip + 48} ${cx - torso - 20},${hip + 34} Z" fill="${color}" stroke="${shade(color, 0.1)}" stroke-width="1.4"/>
          <path d="M${cx - 8},${shoulderY + 2} q8 12 16 0" stroke="${accent}" stroke-width="2" fill="none"/>
          <path d="M${cx - torso - 12},${hip + 30} Q${cx},${hip + 42} ${cx + torso + 12},${hip + 30}" stroke="${accent}" stroke-width="2" fill="none" opacity=".6"/>`;
      }
      case "coat": {
        const bottom = hip + 32;
        return `${torsoPath(p, color, bottom)}
          <path d="M${cx - 12},${shoulderY} L${cx},${shoulderY + 34} L${cx + 12},${shoulderY} Z" fill="${tint(color, 0.5)}"/>
          <path d="M${cx - 12},${shoulderY} L${cx - 2},${shoulderY + 30} L${cx - 16},${shoulderY + 22} Z" fill="${shade(color, 0.22)}"/>
          <path d="M${cx + 12},${shoulderY} L${cx + 2},${shoulderY + 30} L${cx + 16},${shoulderY + 22} Z" fill="${shade(color, 0.22)}"/>
          <path d="M${cx},${shoulderY + 46} L${cx},${bottom - 6}" stroke="${shade(color, 0.2)}" stroke-width="1.6"/>
          <circle cx="${cx + 8}" cy="${hip + 2}" r="2.2" fill="${accent}"/>
          <circle cx="${cx + 8}" cy="${hip + 20}" r="2.2" fill="${accent}"/>`;
      }
      case "blazer":
        return `${torsoPath(p, color, hip + 8)}
          <path d="M${cx - 18},${shoulderY + 1} L${cx},${shoulderY + 46} L${cx + 18},${shoulderY + 1} Z" fill="${accent}"/>
          <path d="M${cx - 20},${shoulderY} L${cx - 4},${shoulderY + 40} L${cx - 24},${shoulderY + 26} Z" fill="${shade(color, 0.24)}"/>
          <path d="M${cx + 20},${shoulderY} L${cx + 4},${shoulderY + 40} L${cx + 24},${shoulderY + 26} Z" fill="${shade(color, 0.24)}"/>
          <circle cx="${cx + 12}" cy="${hip - 4}" r="2" fill="${tint(accent, 0.5)}"/>`;
      case "hoodie":
        return `${torsoPath(p, color, hip + 4)}
          <path d="M${cx - 26},${shoulderY + 8} q26 -26 52 0 q-26 12 -52 0Z" fill="${shade(color, 0.14)}"/>
          <path d="M${cx - 22},${hip - 24} h44" stroke="${accent}" stroke-width="1.4" opacity=".55"/>
          <rect x="${cx - 17}" y="${hip - 18}" width="34" height="18" rx="6" fill="none" stroke="${accent}" stroke-width="1.4" opacity=".6"/>
          <path d="M${cx - 8},${shoulderY + 12} v16 M${cx + 8},${shoulderY + 12} v16" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>`;
      case "overalls":
        return `<path d="M${cx - torso - 2},${shoulderY + 14} Q${cx - torso - 2},${shoulderY + 4} ${cx - torso + 12},${shoulderY + 4} L${cx + torso - 12},${shoulderY + 4} Q${cx + torso + 2},${shoulderY + 4} ${cx + torso + 2},${shoulderY + 14} L${cx + torso},${hip + 4} Q${cx},${hip + 12} ${cx - torso},${hip + 4} Z" fill="${accent}" stroke="${shade(accent, 0.1)}" stroke-width="1.4"/>
          <rect x="${cx - 16}" y="${shoulderY + 18}" width="32" height="34" rx="5" fill="${color}"/>
          <path d="M${cx - 22},${shoulderY + 2} L${cx - 14},${shoulderY + 8} M${cx + 22},${shoulderY + 2} L${cx + 14},${shoulderY + 8}" stroke="${color}" stroke-width="6" stroke-linecap="round"/>
          <circle cx="${cx - 13}" cy="${shoulderY + 34}" r="2" fill="${accent}"/>
          <circle cx="${cx + 13}" cy="${shoulderY + 34}" r="2" fill="${accent}"/>`;
      case "sweater":
        return `${torsoPath(p, color, hip + 2)}
          <path d="M${cx - torso + 2},${hip - 2} h${torso * 2 - 4}" stroke="${accent}" stroke-width="2" opacity=".5"/>
          <path d="M${cx - 10},${shoulderY + 2} q10 8 20 0" stroke="${accent}" stroke-width="2" fill="none" opacity=".55"/>`;
      case "tee":
      default:
        return `${torsoPath(p, color, hip - 2)}
          <path d="M${cx - 12},${shoulderY + 2} q12 10 24 0" stroke="${accent}" stroke-width="2" fill="none" opacity=".5"/>`;
    }
  }

  function sleeveLength(kind) {
    return ["sweater", "coat", "blazer", "hoodie"].includes(kind) ? "long" : "short";
  }

  function arms(p, color, accent, skin, kind) {
    const { cx, torso, shoulderY, hip } = p;
    const long = sleeveLength(kind) === "long";
    const startY = shoulderY + 12;
    const endY = long ? hip - 6 : shoulderY + 46;
    const handY = endY + 5;
    const draw = (side) => {
      const x0 = cx + side * (torso - 4);
      const x1 = cx + side * (torso + 8);
      return `<path d="M${x0},${startY} Q${x0 + side * 8},${(startY + endY) / 2} ${x1},${endY}" stroke="${color}" stroke-width="14" fill="none" stroke-linecap="round"/>
        <circle cx="${x1}" cy="${handY}" r="6.4" fill="${skin}"/>`;
    };
    return draw(-1) + draw(1);
  }

  /* ---------------------------------------------------------------- shoes */
  function shoePair(p, shape, color, accent) {
    const { cx, foot } = p;
    const draw = (x, mirror) => {
      const m = mirror ? -1 : 1;
      switch (shape) {
        case "boots":
          return `<g><rect x="${x}" y="${foot - 28}" width="25" height="30" rx="7" fill="${color}"/>
            <path d="M${x - 3},${foot - 4} h31 a5 5 0 0 1 0 9 h-31 a5 5 0 0 1 0 -9Z" fill="${shade(color, 0.22)}"/>
            <path d="M${x},${foot - 24} h25" stroke="${accent}" stroke-width="2.4"/></g>`;
        case "heels":
          return `<g><path d="M${x - 1},${foot - 14} h26 q2 0 2 3 l-3 11 h-24 l-3 -11 q0 -3 2 -3Z" fill="${color}"/>
            <path d="M${x + 2},${foot - 2} l-2 8" stroke="${shade(color, 0.3)}" stroke-width="3" stroke-linecap="round"/>
            <path d="M${x + 1},${foot - 10} h22" stroke="${accent}" stroke-width="1.6" opacity=".7"/></g>`;
        case "loafers":
          return `<g><path d="M${x - 1},${foot - 13} h27 q4 0 4 5 v4 q0 4 -5 4 h-25 q-4 0 -4 -4 v-4 q0 -5 3 -5Z" fill="${color}"/>
            <path d="M${x + 4},${foot - 12} q6 4 14 0" stroke="${accent}" stroke-width="2" fill="none"/>
            <path d="M${x - 3},${foot - 2} h31" stroke="${shade(color, 0.25)}" stroke-width="2"/></g>`;
        case "sneakers":
        default:
          return `<g><path d="M${x - 1},${foot - 14} h26 q6 1 6 7 v3 q0 4 -5 4 h-28 q-4 0 -4 -4 v-3 q0 -6 5 -7Z" fill="${color}"/>
            <path d="M${x - 4},${foot} h35" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>
            <path d="M${x + 4},${foot - 10} l8 3" stroke="${accent}" stroke-width="1.4" opacity=".7"/></g>`;
      }
    };
    return draw(cx - 28, true) + draw(cx + 3, false);
  }

  /* ---------------------------------------------------------------- hats */
  function hat(shape, p, color, accent) {
    const { cx, headRX, headCY } = p;
    const top = headCY - p.headRY;
    switch (shape) {
      case "bow":
        return `<g transform="translate(${cx + headRX - 14} ${top + 6}) rotate(-12)">
          <path d="M0,0 q-22 -14 -26 2 q-3 15 24 8 Z" fill="${color}"/>
          <path d="M0,0 q22 -14 26 2 q3 15 -24 8 Z" fill="${color}"/>
          <circle cx="0" cy="4" r="6" fill="${accent || shade(color, 0.2)}"/></g>`;
      case "cap":
        return `<g><path d="M${cx - headRX + 2},${top + 16} a${headRX} ${p.headRY} 0 0 1 ${headRX * 2 - 4} 0 Z" fill="${color}"/>
          <path d="M${cx + 14},${top + 16} q30 2 34 12 q-26 6 -36 -2Z" fill="${shade(color, 0.18)}"/>
          <path d="M${cx - 12},${top + 2} q12 -5 24 0" stroke="${accent || tint(color, 0.3)}" stroke-width="2" fill="none"/></g>`;
      case "beanie":
        return `<g><path d="M${cx - headRX + 1},${top + 22} q0 -42 ${headRX - 1} -44 q${headRX - 1} 2 ${headRX - 1} 44 Z" fill="${color}"/>
          <rect x="${cx - headRX + 1}" y="${top + 16}" width="${headRX * 2 - 2}" height="13" rx="6" fill="${shade(color, 0.16)}"/>
          <circle cx="${cx}" cy="${top - 22}" r="8" fill="${tint(color, 0.25)}"/></g>`;
      case "cat":
        return `<g><path d="M${cx - headRX + 4},${top + 14} q10 -16 6 -26 l20 14 Z" fill="${color}"/>
          <path d="M${cx + headRX - 4},${top + 14} q-10 -16 -6 -26 l-20 14 Z" fill="${color}"/>
          <path d="M${cx - headRX + 6},${top + 16} q${headRX - 6} -12 ${headRX * 2 - 12} 0" stroke="${color}" stroke-width="6" fill="none" stroke-linecap="round"/>
          <circle cx="${cx - headRX + 14}" cy="${top}" r="3" fill="${accent || "#fff"}"/>
          <circle cx="${cx + headRX - 14}" cy="${top}" r="3" fill="${accent || "#fff"}"/></g>`;
      case "beret":
        return `<g transform="translate(${cx} ${top + 6}) rotate(-10)">
          <ellipse cx="0" cy="0" rx="${headRX + 2}" ry="20" fill="${color}"/>
          <path d="M-6,-18 q4 -10 10 -8" stroke="${shade(color, 0.25)}" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M${-headRX + 6},6 q${headRX - 6} 12 ${headRX * 2 - 12} 0" stroke="${accent || shade(color, 0.2)}" stroke-width="2" fill="none" opacity=".7"/></g>`;
      default:
        return "";
    }
  }

  /* ---------------------------------------------------------------- accessories */
  function accessory(shape, p, color, accent, skin) {
    const { cx, headRX, headCY, neckY, hip, torso, shoulderY } = p;
    const eyeY = headCY + 4;
    switch (shape) {
      case "glasses":
        return `<g stroke="${color}" stroke-width="2" fill="none" opacity=".92">
          <circle cx="${cx - 17}" cy="${eyeY}" r="12"/>
          <circle cx="${cx + 17}" cy="${eyeY}" r="12"/>
          <path d="M${cx - 5},${eyeY} h10"/>
          <path d="M${cx - 29},${eyeY - 2} l-9 -4 M${cx + 29},${eyeY - 2} l9 -4"/>
        </g>`;
      case "earrings":
        return `<g fill="${color}"><circle cx="${cx - headRX - 3}" cy="${headCY + 16}" r="4.4"/><circle cx="${cx + headRX + 3}" cy="${headCY + 16}" r="4.4"/>
          <circle cx="${cx - headRX - 3}" cy="${headCY + 24}" r="2.4" opacity=".8"/><circle cx="${cx + headRX + 3}" cy="${headCY + 24}" r="2.4" opacity=".8"/></g>`;
      case "necklace":
        return `<g><path d="M${cx - 15},${neckY + 8} Q${cx},${neckY + 30} ${cx + 15},${neckY + 8}" stroke="${color}" stroke-width="2" fill="none"/>
          <circle cx="${cx}" cy="${neckY + 24}" r="4" fill="${accent || color}"/></g>`;
      case "scarf":
        return `<g><path d="M${cx - 22},${neckY + 2} q22 12 44 0 q-4 14 -22 16 q-18 -2 -22 -16Z" fill="${color}" stroke="${accent || shade(color, 0.15)}" stroke-width="1.2"/>
          <path d="M${cx + 10},${neckY + 14} q4 22 -4 34 l-12 -4 q10 -12 6 -28Z" fill="${color}" opacity=".92"/></g>`;
      case "watch":
        return `<g><rect x="${cx - torso - 15}" y="${shoulderY + 46}" width="12" height="9" rx="3" fill="${accent || color}"/><circle cx="${cx - torso - 9}" cy="${shoulderY + 50}" r="2.4" fill="${color}"/></g>`;
      case "headphones":
        return `<g><path d="M${cx - headRX - 2},${headCY - 4} q0 -${p.headRY + 18} ${headRX + 2} -${p.headRY + 18} q${headRX + 2} 0 ${headRX + 2} ${p.headRY + 18}" stroke="${color}" stroke-width="5" fill="none" stroke-linecap="round"/>
          <rect x="${cx - headRX - 8}" y="${headCY - 8}" width="13" height="22" rx="6" fill="${color}"/>
          <rect x="${cx + headRX - 5}" y="${headCY - 8}" width="13" height="22" rx="6" fill="${color}"/>
          <rect x="${cx - headRX - 7}" y="${headCY - 2}" width="4" height="10" rx="2" fill="${accent || tint(color, 0.4)}"/></g>`;
      default:
        return "";
    }
  }

  function bag(shape, p, color, accent) {
    const { cx, torso, hip, shoulderY } = p;
    const x = cx + torso - 10;
    switch (shape) {
      case "crossbody":
        return `<g><path d="M${cx - torso + 8},${shoulderY + 8} L${x + 8},${hip - 16}" stroke="${accent}" stroke-width="3.4"/>
          <rect x="${x}" y="${hip - 18}" width="30" height="24" rx="6" fill="${color}" stroke="${accent}" stroke-width="1.2"/>
          <path d="M${x + 6},${hip - 18} q9 -12 18 0" stroke="${accent}" stroke-width="1.6" fill="none"/></g>`;
      case "tote":
        return `<g><rect x="${x - 4}" y="${hip - 14}" width="32" height="32" rx="4" fill="${color}" stroke="${accent}" stroke-width="1.2"/>
          <path d="M${x + 2},${hip - 14} q10 -16 20 0" stroke="${accent}" stroke-width="2.2" fill="none"/></g>`;
      case "backpack":
        return `<g><rect x="${cx - torso - 25}" y="${shoulderY + 22}" width="22" height="44" rx="9" fill="${color}" opacity=".95"/>
          <path d="M${cx - torso - 22},${shoulderY + 24} q10 -14 18 0" stroke="${accent}" stroke-width="1.8" fill="none"/>
          <path d="M${cx - torso - 20},${shoulderY + 40} h12" stroke="${accent}" stroke-width="1.4"/></g>`;
      case "mini":
      default:
        return `<g><rect x="${x}" y="${hip - 12}" width="26" height="21" rx="5" fill="${color}" stroke="${accent}" stroke-width="1.2"/>
          <path d="M${x + 5},${hip - 12} q8 -10 16 0" stroke="${accent}" stroke-width="1.8" fill="none"/>
          <circle cx="${x + 13}" cy="${hip - 2}" r="1.8" fill="${accent}"/></g>`;
    }
  }

  /* ---------------------------------------------------------------- avatar */
  function avatar(items, options) {
    const opts = options || {};
    const list = items || {};
    const character = list.character;
    const charArt = artOf(character, {});
    const silhouetteKey = charArt.shape in SILHOUETTES ? charArt.shape : "classic";
    const sil = SILHOUETTES[silhouetteKey];

    const skin = charArt.skin || FALLBACK.skin;
    const baseHair = charArt.hair || FALLBACK.hair;
    const hairItem = list.hair;
    const hairColor = hairItem ? artOf(hairItem).color || baseHair : baseHair;
    const hairShape = hairItem ? artOf(hairItem).shape || "short" : "short";

    const clothesItem = list.clothes;
    const clothesArt = artOf(clothesItem, {});
    const outfitShape = clothesArt.shape || "tee";
    const clothesColor = clothesArt.color || FALLBACK.clothes;
    const clothesAccent = clothesArt.accent || FALLBACK.accent;

    const eyesItem = list.eyes;
    const eyeShape = eyesItem ? artOf(eyesItem).shape || "round" : "round";
    const eyeColor = eyesItem ? artOf(eyesItem).color || "#3a2e27" : "#3a2e27";

    const p = {
      cx: 120,
      headRX: sil.headRX,
      headRY: sil.headRY,
      headCY: sil.headCY,
      torso: sil.torso,
      shoulderY: sil.headCY + sil.headRY + 10,
      hip: sil.hip,
      foot: sil.foot,
      neckY: sil.headCY + sil.headRY - 2,
    };
    const eyeY = p.headCY + 5;

    const shoesItem = list.shoes;
    const shoesArt = artOf(shoesItem, {});
    const shoeColor = shoesArt.color || "#44372f";
    const shoeAccent = shoesArt.accent || tint(shoeColor, 0.3);

    const hatItem = list.hat;
    const bagItem = list.bag;
    const accItem = list.accessory;

    const parts = [];
    parts.push(`<ellipse cx="${p.cx}" cy="${p.foot + 6}" rx="58" ry="10" fill="rgba(30,22,18,.14)"/>`);
    parts.push(hairBack(hairShape, p, hairColor));
    parts.push(`<g stroke="${shade(skin, 0.14)}" stroke-width="1.2">
      <rect x="${p.cx - 21}" y="${p.hip - 4}" width="15" height="${p.foot - p.hip - 6}" rx="7" fill="${skin}"/>
      <rect x="${p.cx + 6}" y="${p.hip - 4}" width="15" height="${p.foot - p.hip - 6}" rx="7" fill="${skin}"/>
    </g>`);
    parts.push(shoePair(p, shoesArt.shape || "sneakers", shoeColor, shoeAccent));
    parts.push(outfit(outfitShape, p, clothesColor, clothesAccent, skin));
    parts.push(arms(p, clothesColor, clothesAccent, skin, outfitShape));
    parts.push(`<rect x="${p.cx - 9}" y="${p.neckY - 4}" width="18" height="18" rx="7" fill="${shade(skin, 0.06)}"/>`);
    parts.push(`<g>
      <circle cx="${p.cx - p.headRX + 2}" cy="${p.headCY + 8}" r="8" fill="${skin}"/>
      <circle cx="${p.cx + p.headRX - 2}" cy="${p.headCY + 8}" r="8" fill="${skin}"/>
      <ellipse cx="${p.cx}" cy="${p.headCY}" rx="${p.headRX}" ry="${p.headRY}" fill="${skin}"/>
    </g>`);
    parts.push(`<g fill="${skin}" opacity=".9">
      <ellipse cx="${p.cx - p.headRX + 3}" cy="${p.headCY + 8}" rx="3" ry="4.6" fill="${shade(skin, 0.12)}"/>
      <ellipse cx="${p.cx + p.headRX - 3}" cy="${p.headCY + 8}" rx="3" ry="4.6" fill="${shade(skin, 0.12)}"/>
    </g>`);
    parts.push(`<ellipse cx="${p.cx - 30}" cy="${eyeY + 18}" rx="9" ry="5" fill="#e59a94" opacity=".28"/>
      <ellipse cx="${p.cx + 30}" cy="${eyeY + 18}" rx="9" ry="5" fill="#e59a94" opacity=".28"/>`);
    parts.push(eyesShape(eyeShape, p.cx - 17, eyeY, eyeColor) + eyesShape(eyeShape, p.cx + 17, eyeY, eyeColor));
    parts.push(brows(p.cx, eyeY, hairColor));
    parts.push(`<path d="M${p.cx - 5},${eyeY + 22} q5 5 10 0" stroke="${shade(skin, 0.35)}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
    parts.push(hairFront(hairShape, p, hairColor));
    if (hatItem) parts.push(hat(artOf(hatItem).shape, p, artOf(hatItem).color || clothesColor, artOf(hatItem).accent));

    if (accItem) {
      const a = artOf(accItem);
      parts.push(accessory(a.shape, p, a.color || clothesAccent, a.accent, skin));
    }
    if (bagItem) {
      const b = artOf(bagItem);
      parts.push(bag(b.shape, p, b.color || clothesAccent, b.accent || shade(b.color || clothesAccent, 0.2)));
    }

    const viewBox = opts.crop ? "54 36 132 132" : "0 0 240 320";
    const size = opts.size ? ` width="${opts.size}" height="${opts.size}"` : "";
    return `<svg viewBox="${viewBox}"${size} xmlns="http://www.w3.org/2000/svg" role="img" aria-label="MOODIE баатар">${parts.join("")}</svg>`;
  }

  /* ---------------------------------------------------------------- item art */
  function headThumb(hairShape, hairColor, skin) {
    const back = ["long", "wavy", "bob", "pigtail"].includes(hairShape)
      ? `<rect x="18" y="48" width="10" height="34" rx="5" fill="${hairColor}"/>
         <rect x="72" y="48" width="10" height="34" rx="5" fill="${hairColor}"/>`
      : "";
    const extra = hairShape === "bun"
      ? `<circle cx="50" cy="18" r="9" fill="${hairColor}"/>`
      : hairShape === "pigtail"
        ? `<circle cx="16" cy="66" r="10" fill="${hairColor}"/><circle cx="84" cy="66" r="10" fill="${hairColor}"/>`
        : hairShape === "curly"
          ? `<g fill="${hairColor}"><circle cx="24" cy="40" r="8"/><circle cx="76" cy="40" r="8"/><circle cx="50" cy="24" r="9"/></g>`
          : "";
    return `<g>${back}<circle cx="50" cy="55" r="25" fill="${skin || FALLBACK.skin}"/>${extra}
      <path d="M25,52 q0 -30 25 -30 q25 0 25 30 q-8 -14 -25 -14 q-17 0 -25 14Z" fill="${hairColor}"/>
      <circle cx="41" cy="57" r="2.6" fill="#3a2e27"/><circle cx="59" cy="57" r="2.6" fill="#3a2e27"/>
      <path d="M44,67 q6 5 12 0" stroke="#b08070" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <path d="M46,80 q-5 8 -13 10 M54,80 q5 8 13 10" stroke="${skin || FALLBACK.skin}" stroke-width="7" stroke-linecap="round" fill="none"/>
    </g>`;
  }

  function garmentThumb(shape, color, accent) {
    const stroke = shade(color, 0.12);
    switch (shape) {
      case "dress":
        return `<path d="M34,22 L66,22 L62,48 L82,88 Q50,96 18,88 L38,48 Z" fill="${color}" stroke="${stroke}" stroke-width="1.4"/>
          <path d="M40,22 q10 8 20 0" stroke="${accent}" stroke-width="2" fill="none"/>
          <path d="M26,80 Q50,88 74,80" stroke="${accent}" stroke-width="1.6" fill="none" opacity=".7"/>`;
      case "coat":
        return `<path d="M34,18 L66,18 L72,34 L70,90 L30,90 L28,34 Z" fill="${color}" stroke="${stroke}" stroke-width="1.4"/>
          <path d="M42,18 L50,44 L58,18" fill="${tint(color, 0.4)}"/>
          <path d="M50,44 L50,88" stroke="${stroke}" stroke-width="1.4"/>
          <circle cx="56" cy="58" r="1.8" fill="${accent}"/><circle cx="56" cy="72" r="1.8" fill="${accent}"/>`;
      case "blazer":
        return `<path d="M33,18 L67,18 L70,90 L30,90 Z" fill="${color}" stroke="${stroke}" stroke-width="1.4"/>
          <path d="M40,18 L50,48 L60,18 Z" fill="${accent}"/>
          <path d="M38,18 L46,44 L34,34 Z M62,18 L54,44 L66,34 Z" fill="${shade(color, 0.25)}"/>`;
      case "hoodie":
        return `<path d="M34,22 L66,22 L78,40 L70,50 L66,46 L66,86 L34,86 L34,46 L30,50 L22,40 Z" fill="${color}" stroke="${stroke}" stroke-width="1.4"/>
          <path d="M38,22 q12 -12 24 0 q-12 7 -24 0Z" fill="${shade(color, 0.15)}"/>
          <path d="M42,34 v12 M58,34 v12" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>
          <path d="M40,66 h20 v12 h-20Z" fill="none" stroke="${accent}" stroke-width="1.4" opacity=".6"/>`;
      case "overalls":
        return `<path d="M34,24 L66,24 L68,88 L32,88 Z" fill="${accent}" stroke="${shade(accent, 0.12)}" stroke-width="1.4"/>
          <rect x="38" y="34" width="24" height="24" rx="3" fill="${color}"/>
          <path d="M38,24 L34,30 M62,24 L66,30" stroke="${color}" stroke-width="5" stroke-linecap="round"/>
          <circle cx="42" cy="46" r="1.6" fill="${shade(accent, 0.2)}"/><circle cx="58" cy="46" r="1.6" fill="${shade(accent, 0.2)}"/>`;
      case "sweater":
        return `<path d="M34,22 L66,22 L80,38 L72,52 L66,46 L66,86 L34,86 L34,46 L28,52 L20,38 Z" fill="${color}" stroke="${stroke}" stroke-width="1.4"/>
          <path d="M36,80 h28" stroke="${accent}" stroke-width="2" opacity=".55"/>
          <path d="M42,24 q8 6 16 0" stroke="${accent}" stroke-width="2" fill="none" opacity=".6"/>`;
      case "tee":
      default:
        return `<path d="M34,22 L66,22 L80,38 L70,50 L66,44 L66,86 L34,86 L34,44 L30,50 L20,38 Z" fill="${color}" stroke="${stroke}" stroke-width="1.4"/>
          <path d="M42,23 q8 8 16 0" stroke="${accent}" stroke-width="2" fill="none"/>`;
    }
  }

  function shoeThumb(shape, color, accent) {
    switch (shape) {
      case "boots":
        return `<g><rect x="32" y="18" width="34" height="50" rx="8" fill="${color}"/>
          <path d="M26,58 h48 a8 8 0 0 1 0 16 h-48 a8 8 0 0 1 0 -16Z" fill="${shade(color, 0.22)}"/>
          <path d="M32,30 h34" stroke="${accent}" stroke-width="2.4"/></g>`;
      case "heels":
        return `<g><path d="M22,62 h44 q6 0 6 6 v6 q0 6 -7 6 h-38 q-7 0 -7 -6 v-6 q0 -6 2 -6Z" fill="${color}"/>
          <path d="M34,80 l-2 14" stroke="${shade(color, 0.3)}" stroke-width="5" stroke-linecap="round"/>
          <path d="M30,64 h36" stroke="${accent}" stroke-width="2" opacity=".7"/></g>`;
      case "loafers":
        return `<g><path d="M20,52 q4 -14 16 -14 h24 q14 0 18 14 l4 18 q1 8 -7 8 h-44 q-8 0 -7 -8 Z" fill="${color}"/>
          <path d="M34,50 q14 8 28 0" stroke="${accent}" stroke-width="2.6" fill="none"/>
          <path d="M20,66 h60" stroke="${shade(color, 0.25)}" stroke-width="2"/></g>`;
      default:
        return `<g><path d="M18,54 q2 -16 18 -18 h20 q16 0 22 16 l4 12 q2 10 -8 10 h-48 q-10 0 -8 -10 Z" fill="${color}"/>
          <path d="M14,72 h72" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
          <path d="M38,46 l10 6" stroke="${accent}" stroke-width="1.8"/></g>`;
    }
  }

  function hatThumb(shape, color, accent) {
    switch (shape) {
      case "bow":
        return `<g><path d="M50,38 q-30 -22 -36 -2 q-5 24 34 12 Z" fill="${color}"/>
          <path d="M50,38 q30 -22 36 -2 q5 24 -34 12 Z" fill="${color}"/>
          <circle cx="50" cy="44" r="8" fill="${accent || shade(color, 0.2)}"/></g>`;
      case "cap":
        return `<g><path d="M20,60 a30 30 0 0 1 60 0 Z" fill="${color}"/>
          <path d="M52,60 q26 2 30 12 q-22 6 -30 -2Z" fill="${shade(color, 0.2)}"/>
          <path d="M38,44 q12 -6 24 0" stroke="${accent || "#fff"}" stroke-width="2.2" fill="none"/></g>`;
      case "beanie":
        return `<g><path d="M20,68 q0 -40 30 -44 q30 4 30 44 Z" fill="${color}"/>
          <rect x="18" y="62" width="64" height="16" rx="8" fill="${shade(color, 0.16)}"/>
          <circle cx="50" cy="24" r="8" fill="${tint(color, 0.3)}"/></g>`;
      case "cat":
        return `<g><path d="M20,58 q0 -34 30 -38 q30 4 30 38 Z" fill="${color}"/>
          <path d="M24,34 l6 -20 l16 14 Z M76,34 l-6 -20 l-16 14 Z" fill="${color}"/>
          <circle cx="38" cy="46" r="3" fill="${accent || "#fff"}"/><circle cx="62" cy="46" r="3" fill="${accent || "#fff"}"/></g>`;
      case "beret":
        return `<g><ellipse cx="50" cy="52" rx="34" ry="20" fill="${color}"/>
          <path d="M46,32 q4 -10 12 -8" stroke="${shade(color, 0.25)}" stroke-width="4" fill="none" stroke-linecap="round"/>
          <path d="M22,62 q28 16 56 0" stroke="${accent || shade(color, 0.2)}" stroke-width="2" fill="none"/></g>`;
      default:
        return "";
    }
  }

  function bagThumb(shape, color, accent) {
    switch (shape) {
      case "tote":
        return `<g><rect x="24" y="44" width="52" height="44" rx="6" fill="${color}"/>
          <path d="M34,44 q16 -24 32 0" stroke="${accent}" stroke-width="4" fill="none"/>
          <path d="M24,58 h52" stroke="${accent}" stroke-width="1.6" opacity=".5"/></g>`;
      case "crossbody":
        return `<g><path d="M28,24 L74,18" stroke="${accent}" stroke-width="4"/>
          <rect x="30" y="46" width="44" height="34" rx="6" fill="${color}"/>
          <path d="M38,46 q14 -16 28 0" stroke="${accent}" stroke-width="2" fill="none"/>
          <circle cx="52" cy="60" r="2.4" fill="${accent}"/></g>`;
      case "backpack":
        return `<g><rect x="28" y="26" width="44" height="58" rx="12" fill="${color}"/>
          <rect x="38" y="52" width="24" height="20" rx="6" fill="${shade(color, 0.14)}"/>
          <path d="M38,30 q12 -12 24 0" stroke="${accent}" stroke-width="3" fill="none"/></g>`;
      case "mini":
      default:
        return `<g><rect x="28" y="46" width="44" height="32" rx="7" fill="${color}"/>
          <path d="M38,46 q12 -16 24 0" stroke="${accent}" stroke-width="3" fill="none"/>
          <circle cx="50" cy="62" r="2.6" fill="${accent}"/></g>`;
    }
  }

  function accessoryThumb(shape, color, accent) {
    switch (shape) {
      case "glasses":
        return `<g stroke="${color}" stroke-width="3" fill="none"><circle cx="34" cy="52" r="13"/><circle cx="66" cy="52" r="13"/><path d="M47,52 h6"/><path d="M21,50 l-8 -4 M79,50 l8 -4"/></g>`;
      case "earrings":
        return `<g fill="${color}"><circle cx="34" cy="34" r="6"/><circle cx="34" cy="46" r="3.4" opacity=".8"/><circle cx="66" cy="34" r="6"/><circle cx="66" cy="46" r="3.4" opacity=".8"/><path d="M34,26 v-8 M66,26 v-8" stroke="${color}" stroke-width="2"/></g>`;
      case "necklace":
        return `<g><path d="M22,26 Q50,64 78,26" stroke="${color}" stroke-width="3" fill="none"/><circle cx="50" cy="54" r="6" fill="${accent || color}"/><circle cx="50" cy="54" r="2.6" fill="#fff" opacity=".5"/></g>`;
      case "scarf":
        return `<g><path d="M20,36 q30 20 60 0 q-6 20 -30 22 q-24 -2 -30 -22Z" fill="${color}"/>
          <path d="M58,52 q6 24 -4 32 l-14 -6 q12 -12 8 -28Z" fill="${shade(color, 0.1)}"/></g>`;
      case "watch":
        return `<g><rect x="34" y="38" width="32" height="24" rx="7" fill="${color}"/><circle cx="50" cy="50" r="9" fill="${accent || "#fff"}"/><path d="M50,44 v6 l4 3" stroke="${color}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M38,30 h24 M38,70 h24" stroke="${shade(color, 0.2)}" stroke-width="3"/></g>`;
      case "headphones":
        return `<g><path d="M22,58 q0 -34 28 -34 q28 0 28 34" stroke="${color}" stroke-width="6" fill="none" stroke-linecap="round"/>
          <rect x="14" y="48" width="14" height="28" rx="7" fill="${color}"/>
          <rect x="72" y="48" width="14" height="28" rx="7" fill="${color}"/>
          <path d="M21,54 v14 M79,54 v14" stroke="${accent || "#fff"}" stroke-width="3"/></g>`;
      default:
        return "";
    }
  }

  function eyesThumb(shape, color) {
    return `<g><circle cx="30" cy="50" r="14" fill="${color}" opacity=".08"/><circle cx="70" cy="50" r="14" fill="${color}" opacity=".08"/>
      ${eyesShape(shape, 30, 50, color)}${eyesShape(shape, 70, 50, color)}</g>`;
  }

  function furniture(shape, color, accent) {
    const stroke = shade(color, 0.14);
    switch (shape) {
      case "bed":
        return `<g>
          <rect x="4" y="24" width="14" height="58" rx="4" fill="${shade(color, 0.16)}"/>
          <rect x="10" y="42" width="88" height="30" rx="6" fill="${accent}"/>
          <rect x="14" y="34" width="80" height="18" rx="7" fill="${color}"/>
          <rect x="18" y="28" width="27" height="15" rx="7" fill="${tint(color, 0.55)}"/>
          <path d="M52,42 h42 v24 h-42Z" fill="${color}" opacity=".9"/>
          <path d="M52,42 h42 v6 h-42Z" fill="${tint(color, 0.4)}"/>
          <rect x="12" y="76" width="7" height="14" rx="2" fill="${shade(color, 0.3)}"/>
          <rect x="86" y="76" width="7" height="14" rx="2" fill="${shade(color, 0.3)}"/>
        </g>`;
      case "sofa":
        return `<g>
          <rect x="6" y="30" width="88" height="36" rx="10" fill="${color}"/>
          <rect x="10" y="50" width="80" height="22" rx="8" fill="${tint(color, 0.18)}"/>
          <rect x="2" y="40" width="16" height="32" rx="8" fill="${shade(color, 0.1)}"/>
          <rect x="82" y="40" width="16" height="32" rx="8" fill="${shade(color, 0.1)}"/>
          <path d="M34,32 v34 M66,32 v34" stroke="${stroke}" stroke-width="1.4" opacity=".55"/>
          <rect x="12" y="72" width="7" height="12" rx="2" fill="${accent}"/>
          <rect x="81" y="72" width="7" height="12" rx="2" fill="${accent}"/>
          <rect x="24" y="20" width="24" height="16" rx="7" fill="${accent}" opacity=".85"/>
        </g>`;
      case "desk":
        return `<g>
          <rect x="3" y="36" width="94" height="10" rx="3" fill="${color}"/>
          <rect x="8" y="46" width="84" height="46" rx="3" fill="${shade(color, 0.08)}"/>
          <rect x="14" y="52" width="72" height="14" rx="3" fill="${tint(color, 0.25)}"/>
          <circle cx="24" cy="59" r="2" fill="${accent}"/><circle cx="32" cy="59" r="2" fill="${accent}"/>
          <rect x="14" y="78" width="72" height="4" rx="2" fill="${accent}" opacity=".5"/>
          <rect x="10" y="70" width="6" height="24" rx="2" fill="${shade(color, 0.3)}"/>
          <rect x="84" y="70" width="6" height="24" rx="2" fill="${shade(color, 0.3)}"/>
          <rect x="26" y="18" width="34" height="18" rx="3" fill="${accent}"/>
        </g>`;
      case "chair":
        return `<g>
          <rect x="26" y="8" width="48" height="52" rx="16" fill="${color}"/>
          <rect x="20" y="52" width="60" height="18" rx="8" fill="${tint(color, 0.2)}"/>
          <rect x="26" y="70" width="7" height="24" rx="3" fill="${shade(color, 0.28)}"/>
          <rect x="67" y="70" width="7" height="24" rx="3" fill="${shade(color, 0.28)}"/>
          <ellipse cx="50" cy="44" rx="14" ry="10" fill="${accent}" opacity=".45"/>
        </g>`;
      case "table":
        return `<g>
          <ellipse cx="50" cy="34" rx="44" ry="14" fill="${color}"/>
          <ellipse cx="50" cy="31" rx="44" ry="13" fill="${tint(color, 0.2)}"/>
          <rect x="44" y="40" width="12" height="40" rx="4" fill="${shade(color, 0.2)}"/>
          <path d="M32,84 h36" stroke="${shade(color, 0.25)}" stroke-width="6" stroke-linecap="round"/>
          <ellipse cx="50" cy="29" rx="18" ry="5" fill="${accent}" opacity=".35"/>
        </g>`;
      case "shelf":
        return `<g>
          <rect x="12" y="6" width="76" height="90" rx="4" fill="${color}"/>
          <rect x="16" y="10" width="68" height="82" rx="2" fill="${shade(color, 0.16)}"/>
          <rect x="16" y="38" width="68" height="4" fill="${color}"/>
          <rect x="16" y="68" width="68" height="4" fill="${color}"/>
          <g fill="${accent}"><rect x="22" y="18" width="6" height="20"/><rect x="30" y="22" width="5" height="16"/><rect x="37" y="16" width="7" height="22"/></g>
          <g fill="${tint(color, 0.45)}"><rect x="54" y="28" width="16" height="10" rx="2"/><rect x="60" y="44" width="15" height="10" rx="2"/></g>
          <circle cx="28" cy="58" r="8" fill="${accent}" opacity=".7"/>
          <rect x="50" y="76" width="22" height="12" rx="2" fill="${tint(color, 0.35)}"/>
        </g>`;
      case "lamp":
        return `<g>
          <ellipse cx="50" cy="92" rx="22" ry="6" fill="${shade(color, 0.2)}"/>
          <rect x="47" y="26" width="6" height="66" rx="3" fill="${shade(color, 0.2)}"/>
          <path d="M26,30 q24 -22 48 0 l-7 22 h-34 Z" fill="${color}"/>
          <path d="M27,30 q23 -16 46 0" stroke="${accent}" stroke-width="2" fill="none"/>
          <ellipse cx="50" cy="54" rx="16" ry="4" fill="${accent}" opacity=".5"/>
        </g>`;
      case "plant":
        return `<g>
          <ellipse cx="50" cy="92" rx="22" ry="5" fill="${shade(color, 0.2)}"/>
          <path d="M34,58 h32 l-4 30 h-24 Z" fill="${accent}"/>
          <path d="M34,58 h32" stroke="${shade(accent, 0.2)}" stroke-width="3"/>
          <g fill="${color}">
            <ellipse cx="34" cy="42" rx="13" ry="19" transform="rotate(-28 34 42)"/>
            <ellipse cx="66" cy="38" rx="12" ry="20" transform="rotate(26 66 38)"/>
            <ellipse cx="50" cy="26" rx="10" ry="22"/>
            <ellipse cx="42" cy="52" rx="9" ry="14" transform="rotate(-40 42 52)"/>
            <ellipse cx="59" cy="52" rx="9" ry="14" transform="rotate(38 59 52)"/>
          </g>
        </g>`;
      case "rug":
        return `<g>
          <ellipse cx="50" cy="58" rx="48" ry="30" fill="${color}"/>
          <ellipse cx="50" cy="58" rx="38" ry="22" fill="none" stroke="${accent}" stroke-width="2" opacity=".8"/>
          <ellipse cx="50" cy="58" rx="24" ry="13" fill="none" stroke="${accent}" stroke-width="1.4" opacity=".55"/>
          <ellipse cx="50" cy="58" rx="10" ry="5" fill="${accent}" opacity=".3"/>
        </g>`;
      case "frame":
        return `<g>
          <rect x="12" y="10" width="76" height="60" rx="2" fill="${color}"/>
          <rect x="18" y="16" width="64" height="48" fill="${accent}"/>
          <path d="M22,58 l16 -22 l12 12 l8 -8 l14 18Z" fill="${tint(accent, 0.45)}" opacity=".8"/>
          <circle cx="62" cy="28" r="5" fill="${tint(accent, 0.7)}" opacity=".8"/>
          <path d="M44,70 h12" stroke="${color}" stroke-width="3"/>
        </g>`;
      case "poster":
        return `<g>
          <rect x="16" y="8" width="68" height="76" rx="3" fill="${color}"/>
          <circle cx="50" cy="38" r="18" fill="${accent}" opacity=".9"/>
          <path d="M22,74 q18 -26 32 -6 q10 -12 24 6Z" fill="${shade(accent, 0.3)}" opacity=".8"/>
          <path d="M28,20 h20" stroke="${tint(accent, 0.6)}" stroke-width="3"/>
        </g>`;
      case "candle":
        return `<g>
          <rect x="28" y="44" width="44" height="44" rx="10" fill="${color}"/>
          <rect x="34" y="50" width="32" height="26" rx="6" fill="${accent}" opacity=".55"/>
          <path d="M50,20 q8 10 0 18 q-8 -8 0 -18Z" fill="#f0b46a"/>
          <path d="M50,26 q4 6 0 10 q-4 -4 0 -10Z" fill="#fff4d8"/>
          <ellipse cx="50" cy="40" rx="12" ry="4" fill="${accent}" opacity=".4"/>
        </g>`;
      case "books":
        return `<g>
          <rect x="16" y="62" width="68" height="14" rx="3" fill="${color}"/>
          <rect x="20" y="48" width="60" height="14" rx="3" fill="${accent}"/>
          <rect x="24" y="34" width="52" height="14" rx="3" fill="${shade(color, 0.25)}"/>
          <rect x="30" y="22" width="40" height="12" rx="3" fill="${tint(color, 0.25)}"/>
          <path d="M22,69 h56 M26,55 h48 M30,41 h40" stroke="${tint(color, 0.5)}" stroke-width="1.4" opacity=".6"/>
        </g>`;
      case "vase":
        return `<g>
          <path d="M40,44 q-10 14 -4 30 q3 10 14 10 q11 0 14 -10 q6 -16 -4 -30Z" fill="${color}"/>
          <path d="M42,44 h16" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>
          <path d="M50,44 q0 -22 -14 -28 M50,44 q4 -24 16 -26 M50,44 q-2 -16 4 -26" stroke="${accent}" stroke-width="2" fill="none"/>
          <circle cx="36" cy="16" r="6" fill="${accent}" opacity=".8"/>
          <circle cx="66" cy="18" r="5" fill="${tint(accent, 0.35)}" opacity=".9"/>
          <circle cx="54" cy="12" r="4" fill="${accent}" opacity=".6"/>
        </g>`;
      case "garland":
        return `<g>
          <path d="M4,26 q24 30 46 6 q22 24 46 -6" stroke="${color}" stroke-width="2.4" fill="none"/>
          <g fill="${accent}">
            <circle cx="16" cy="32" r="6"/><circle cx="34" cy="38" r="5"/><circle cx="50" cy="32" r="6"/>
            <circle cx="66" cy="38" r="5"/><circle cx="84" cy="32" r="6"/>
          </g>
          <circle cx="50" cy="32" r="10" fill="${accent}" opacity=".18"/>
        </g>`;
      case "mirror":
        return `<g>
          <ellipse cx="50" cy="46" rx="32" ry="38" fill="${color}"/>
          <ellipse cx="50" cy="46" rx="26" ry="32" fill="${tint(color, 0.65)}"/>
          <path d="M38,26 q-8 14 -2 28" stroke="#fff" stroke-width="3" opacity=".65" fill="none" stroke-linecap="round"/>
          <path d="M46,86 h8" stroke="${accent}" stroke-width="4"/>
          <path d="M36,92 h28" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>
        </g>`;
      case "clock":
        return `<g>
          <circle cx="50" cy="46" r="34" fill="${color}"/>
          <circle cx="50" cy="46" r="27" fill="${tint(color, 0.72)}"/>
          <path d="M50,46 v-15 M50,46 l11 7" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>
          <circle cx="50" cy="46" r="3" fill="${accent}"/>
          <circle cx="50" cy="24" r="1.8" fill="${accent}"/><circle cx="72" cy="46" r="1.8" fill="${accent}"/>
        </g>`;
      default:
        return `<rect x="14" y="14" width="72" height="72" rx="10" fill="${color}"/>`;
    }
  }

  function itemSVG(item) {
    if (!item) return "";
    const art = item.art || {};
    const color = art.color || FALLBACK.clothes;
    const accent = art.accent || FALLBACK.accent;
    let body = "";
    switch (item.cat) {
      case "characters":
        body = `<g>
          <circle cx="50" cy="42" r="24" fill="${art.skin || FALLBACK.skin}"/>
          <path d="M24,42 q0 -28 26 -28 q26 0 26 28 q-8 -12 -26 -12 q-18 0 -26 12Z" fill="${art.hair || FALLBACK.hair}"/>
          <circle cx="41" cy="44" r="2.8" fill="#3a2e27"/><circle cx="59" cy="44" r="2.8" fill="#3a2e27"/>
          <path d="M43,54 q7 5 14 0" stroke="#b08070" stroke-width="1.8" fill="none" stroke-linecap="round"/>
          <path d="M18,92 q0 -30 32 -30 q32 0 32 30Z" fill="${accent}"/>
          <path d="M42,64 q8 8 16 0" stroke="${tint(accent, 0.4)}" stroke-width="2" fill="none"/>
        </g>`;
        break;
      case "hairstyles":
        body = headThumb(art.shape || "short", color, FALLBACK.skin);
        break;
      case "eyes":
        body = eyesThumb(art.shape || "round", color);
        break;
      case "clothes":
        body = garmentThumb(art.shape || "tee", color, accent);
        break;
      case "shoes":
        body = shoeThumb(art.shape || "sneakers", color, accent);
        break;
      case "hats":
        body = hatThumb(art.shape || "beret", color, accent);
        break;
      case "bags":
        body = bagThumb(art.shape || "mini", color, accent);
        break;
      case "accessories":
        body = accessoryThumb(art.shape || "necklace", color, accent);
        break;
      default:
        body = furniture(art.shape || "frame", color, accent);
    }
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
  }

  /* ---------------------------------------------------------------- room */
  const ROOM_SIZES = {
    bed: [300, 190], sofa: [270, 150], desk: [210, 160], chair: [110, 150], table: [150, 110],
    shelf: [160, 210], lamp: [90, 190], plant: [120, 160], rug: [420, 130], frame: [90, 110],
    poster: [130, 150], candle: [56, 80], books: [90, 80], vase: [80, 110], garland: [260, 100],
    mirror: [110, 160], clock: [90, 90],
  };

  function roomSize(shape) {
    return ROOM_SIZES[shape] || [140, 130];
  }

  function roomShell(theme, room) {
    const gid = uid("roomGrad");
    const floorTop = 420;
    let windowMarkup = "";
    if (theme === "kawaii") {
      windowMarkup = `<g>
        <circle cx="225" cy="200" r="112" fill="${tint(room.wall, 0.5)}" stroke="${room.trim}" stroke-width="7"/>
        <circle cx="225" cy="200" r="96" fill="#dcecf7"/>
        <path d="M140,206 q40 -22 80 0 q40 22 90 0" stroke="#c3dced" stroke-width="5" fill="none"/>
        <circle cx="180" cy="160" r="22" fill="#fff" opacity=".85"/>
        <circle cx="204" cy="172" r="16" fill="#fff" opacity=".75"/>
        <path d="M225,96 q14 -22 28 0 q-14 18 -28 0Z" fill="#f4c3d6"/>
      </g>`;
    } else if (theme === "neon") {
      windowMarkup = `<g>
        <rect x="120" y="96" width="270" height="180" rx="10" fill="#0a0814" stroke="#8a5cff" stroke-width="3"/>
        <rect x="130" y="106" width="250" height="160" rx="6" fill="#110d22"/>
        <g stroke="#3ae1ff" stroke-width="2" opacity=".8">
          <path d="M150,230 l40 -60 l30 34 l34 -52"/>
          <path d="M150,150 h80 M150,170 h50 M150,190 h64"/>
        </g>
        <circle cx="360" cy="130" r="5" fill="#ff5fa2"/>
        <rect x="120" y="284" width="270" height="6" rx="3" fill="#3ae1ff" opacity=".55"/>
        <rect x="112" y="86" width="286" height="4" rx="2" fill="#8a5cff" opacity=".7"/>
      </g>`;
    } else if (theme === "oldmoney") {
      windowMarkup = `<g>
        <rect x="150" y="80" width="230" height="260" fill="#dbe3e3" stroke="${room.trim}" stroke-width="10"/>
        <g stroke="${room.trim}" stroke-width="4" opacity=".9">
          <path d="M150,166 h230 M150,252 h230 M265,80 v260"/>
        </g>
        <rect x="150" y="80" width="230" height="260" fill="none" stroke="${tint(room.trim, 0.4)}" stroke-width="2"/>
        <path d="M140,64 h250 v10 h-250Z" fill="${room.trim}"/>
      </g>`;
    } else {
      windowMarkup = `<g>
        <path d="M170,330 v-140 a80 80 0 0 1 160 0 v140Z" fill="#e4ecf2" stroke="${room.trim}" stroke-width="7"/>
        <path d="M250,120 v210 M176,250 h148" stroke="${room.trim}" stroke-width="5" opacity=".85"/>
        <path d="M250,120 a74 74 0 0 0 -74 74" stroke="${tint(room.trim, 0.4)}" stroke-width="3" fill="none"/>
        <ellipse cx="250" cy="332" rx="96" ry="7" fill="${room.trim}" opacity=".3"/>
      </g>`;
    }

    const lamps = theme === "neon"
      ? `<ellipse cx="820" cy="150" rx="240" ry="180" fill="url(#${gid})" opacity=".65"/>`
      : `<ellipse cx="720" cy="240" rx="280" ry="220" fill="url(#${gid})" opacity=".7"/>`;

    return `<defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${theme === "neon" ? "#8a5cff" : "#ffffff"}" stop-opacity="${theme === "neon" ? ".28" : ".6"}"/>
          <stop offset="1" stop-color="${theme === "neon" ? "#8a5cff" : "#ffffff"}" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="${gid}b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${room.wall}"/><stop offset="1" stop-color="${room.wall_alt}"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="620" fill="url(#${gid}b)"/>
      ${theme === "neon" ? `<g opacity=".22" stroke="#3ae1ff" stroke-width="1">
        <path d="M0,80 h1000 M0,200 h1000 M0,320 h1000 M160,0 v420 M400,0 v420 M640,0 v420 M880,0 v420"/>
      </g>` : ""}
      ${theme === "oldmoney" ? `<g opacity=".12" stroke="${room.trim}" stroke-width="2">
        <path d="M60,0 v420 M90,0 v420 M930,0 v420 M960,0 v420"/>
      </g>` : ""}
      ${theme === "kawaii" ? `<g opacity=".5" fill="${room.trim}">
        <circle cx="640" cy="120" r="4"/><circle cx="690" cy="160" r="3"/><circle cx="600" cy="190" r="3"/>
        <path d="M760,110 q10 -14 20 0 q10 -14 20 0 q-10 16 -20 22 q-10 -6 -20 -22Z"/>
      </g>` : ""}
      ${lamps}
      ${windowMarkup}
      <rect y="${floorTop}" width="1000" height="${620 - floorTop}" fill="${room.floor}"/>
      <g stroke="${room.floor_line}" stroke-width="1.6" opacity=".55">
        <path d="M0,${floorTop + 40} h1000 M0,${floorTop + 92} h1000 M0,${floorTop + 146} h1000"/>
        <path d="M120,${floorTop} l-40 ${620 - floorTop} M360,${floorTop} l-20 ${620 - floorTop} M620,${floorTop} l16 ${620 - floorTop} M860,${floorTop} l40 ${620 - floorTop}"/>
      </g>
      <rect y="${floorTop - 10}" width="1000" height="12" fill="${room.trim}" opacity=".55"/>
      ${theme === "neon" ? `<rect x="0" y="${floorTop - 14}" width="1000" height="4" fill="#3ae1ff" opacity=".55"/>` : ""}
      ${theme === "kawaii" ? `<path d="M0,${floorTop - 12} q120 -22 240 0 q120 22 240 0 q120 -22 240 0 q120 22 280 0" stroke="${room.accent}" stroke-width="5" fill="none" opacity=".5"/>` : ""}`;
  }

  function roomSVG(config) {
    const { room, theme, placements, itemsById, selected } = config;
    // Sort a copy for painter's order but keep each item's original index so
    // selection and dragging still address the same placement.
    const items = (placements || [])
      .map((row, index) => ({ ...row, __index: index }))
      .sort((a, b) => a.y - b.y);
    const markup = items.map((placement) => {
      const item = itemsById[placement.item_id];
      if (!item) return "";
      const art = item.art || {};
      const [w, h] = roomSize(art.shape);
      const px = (placement.x / 100) * 1000;
      const py = (placement.y / 100) * 620;
      const isSelected = selected === placement.__index;
      return `<g class="room-object ${isSelected ? "is-selected" : ""}" data-index="${placement.__index}"
        transform="translate(${(px - w / 2).toFixed(1)} ${(py - h).toFixed(1)})">
        <rect x="0" y="0" width="${w}" height="${h}" fill="transparent"/>
        <ellipse cx="${w / 2}" cy="${h - 4}" rx="${w * 0.42}" ry="${Math.max(6, h * 0.05)}" fill="rgba(20,14,10,.14)"/>
        <g transform="scale(${w / 100} ${h / 100})">${furniture(art.shape, art.color || room.wall, art.accent || room.accent)}</g>
        ${isSelected ? `<rect x="-4" y="-4" width="${w + 8}" height="${h + 8}" rx="8" fill="none" stroke="${room.accent}" stroke-width="2.5" stroke-dasharray="7 5"/>` : ""}
      </g>`;
    }).join("");
    return `<svg viewBox="0 0 1000 620" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Виртуал өрөө">
      ${roomShell(theme, room)}
      ${markup}
    </svg>`;
  }

  MW.art = {
    avatar,
    itemSVG,
    furniture,
    roomSVG,
    roomSize,
    mix,
    tint,
    shade,
  };
})();
