(() => {
  "use strict";

  // Client-side gate only. Public GitHub Pages cannot keep secrets: this is a
  // casual-access deterrent, not real security. Change this to your passphrase.
  const PASSPHRASE = "TestWardrobe";

  const SESSION_KEY = "wardrobe.unlocked";
  const PALETTE = {
    // Español (España)
    negro: "#2b2b2b", blanco: "#f4f2ec", gris: "#9aa0a0",
    azul: "#4a7fb5", "azul marino": "#263b6b", rojo: "#c8473f", verde: "#3d7a5b",
    amarillo: "#e3bb3b", naranja: "#d98a62", morado: "#7e5aa7", rosa: "#d98fae",
    marrón: "#8b5e3c", beige: "#d8c9a8", crudo: "#efe6d0", crema: "#efe6d0",
    // Legacy English names
    black: "#2b2b2b", white: "#f4f2ec", grey: "#9aa0a0", gray: "#9aa0a0",
    blue: "#4a7fb5", navy: "#263b6b", red: "#c8473f", green: "#3d7a5b",
    yellow: "#e3bb3b", orange: "#d98a62", purple: "#7e5aa7", pink: "#d98fae",
    brown: "#8b5e3c", other: "#b8b1a3",
  };

  const el = (id) => document.getElementById(id);
  const gate = el("gate");
  const appRoot = el("app");

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

  const displayValue = (value) => String(value || "Sin especificar");

  const normalizeText = (s) => String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  function tokensOf(s) {
    const n = normalizeText(s);
    return n ? n.split(" ").filter(Boolean) : [];
  }

  const COLOR_FAMILIES = {
    neutros: ["negro", "blanco", "gris", "beige", "crudo", "crema", "marrón", "black", "white", "grey", "gray", "brown"],
    calidos: ["rojo", "naranja", "amarillo", "rosa", "red", "orange", "yellow", "pink"],
    frios: ["azul", "azul marino", "verde", "morado", "blue", "navy", "green", "purple"],
  };
  const COLOR_FAMILY_MAP = new Map(
    Object.entries(COLOR_FAMILIES).flatMap(([family, names]) =>
      names.map((name) => [normalizeText(name), family])),
  );

  function colorFamily(name) {
    return COLOR_FAMILY_MAP.get(normalizeText(name)) || "otros";
  }

  function buildColorComposition(items) {
    const counts = countBy(items, "color");
    const total = items.length;
    const entries = counts.map(([name, count]) => ({
      name,
      count,
      percent: total ? Math.round((count / total) * 100) : 0,
    }));
    const families = { neutros: 0, calidos: 0, frios: 0, otros: 0 };
    for (const entry of entries) families[colorFamily(entry.name)] += entry.count;

    return {
      total,
      entries,
      legendLabels: entries.map((e) => `${e.name} (${e.count}, ${e.percent}%)`),
      tooltipLabels: entries.map((e) => `${e.name}: ${e.count} (${e.percent}%)`),
      principales: entries.slice(0, 3).map((e) => e.name),
      families,
    };
  }

  function colorFor(name) {
    const key = String(name || "").trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/i.test(key)) return key;
    if (PALETTE[key]) return PALETTE[key];
    // Deterministic fallback color for custom color names.
    let hash = 0;
    for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    const hue = hash % 360;
    return `hsl(${hue} 42% 52%)`;
  }

  function countBy(items, field) {
    const counts = new Map();
    for (const item of items) {
      const value = displayValue(item[field]);
      counts.set(value, (counts.get(value) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"));
  }

  function uniqueValues(items, field) {
    return [...new Set(items.map((item) => displayValue(item[field])))]
      .sort((a, b) => a.localeCompare(b, "es"));
  }

  function filterWardrobeItems(items, criteria) {
    const qTokens = tokensOf((criteria && criteria.q) || "");
    const type = String((criteria && criteria.type) || "");
    const color = String((criteria && criteria.color) || "");
    const active = qTokens.length > 0 || !!type || !!color;
    const matches = [];

    for (const item of items) {
      const itemType = displayValue(item.type);
      const itemColor = displayValue(item.color);
      const haystack = normalizeText(`${item.name || ""} ${item.notes || ""}`);
      const textMatch = qTokens.length > 0 && qTokens.every((t) => haystack.includes(t));
      const typeMatch = !!type && itemType === type;
      const colorMatch = !!color && itemColor === color;

      if (qTokens.length > 0 && !textMatch) continue;
      if (type && !typeMatch) continue;
      if (color && !colorMatch) continue;

      const selectedCount = (type ? 1 : 0) + (color ? 1 : 0);
      const selectedMatchCount = (typeMatch ? 1 : 0) + (colorMatch ? 1 : 0);
      const allSelectedMatch = selectedCount > 0 && selectedMatchCount === selectedCount;
      // Fuerte: text token match, or both type and color were selected and both match.
      // Similar: a single selected dimension matched (type-only or color-only) with no text match.
      // No strength when idle: the table simply shows every item.
      const strength = active
        ? ((textMatch || (allSelectedMatch && selectedCount === 2)) ? "fuerte" : "similar")
        : null;
      matches.push({ item, strength });
    }

    return { matches, active };
  }

  function strengthLabel(strength) {
    return strength === "fuerte" ? "Coincidencia fuerte" : "Similar";
  }

  function rowIdFor(item, index) {
    const raw = String((item && (item.id || item.name)) || `item-${index}`);
    const safe = raw.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
    return `item-${safe || index}`;
  }

  function render(items, updatedAt) {
    const typeCounts = countBy(items, "type");
    const colorCounts = countBy(items, "color");

    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

    el("stat-total").textContent = items.length;
    el("stat-types").textContent = typeCounts.length;
    el("stat-colors").textContent = colorCounts.length;
    el("stat-top").textContent = typeCounts.length ? typeCounts[0][0] : "—";
    el("stat-top-note").textContent = typeCounts.length
      ? `tipo principal · ${plural(typeCounts[0][1], "prenda", "prendas")}`
      : "tipo principal";
    el("badge-type").textContent = plural(typeCounts.length, "tipo", "tipos");
    el("badge-color").textContent = plural(colorCounts.length, "color", "colores");
    el("badge-items").textContent = plural(items.length, "prenda", "prendas");
    el("updated").textContent = updatedAt ? `actualizado ${updatedAt}` : "datos cargados";

    const tbody = el("items-body");
    const tableCount = el("table-count");
    const checkQ = el("check-q");
    const checkType = el("check-type");
    const checkColor = el("check-color");
    const checkClear = el("check-clear");
    const checkSummary = el("check-summary");
    const checkResults = el("check-results");

    function fillSelect(select, values) {
      const current = select.value;
      select.innerHTML = '<option value="">Todos</option>' + values
        .map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`)
        .join("");
      if (values.includes(current)) select.value = current;
    }

    fillSelect(checkType, uniqueValues(items, "type"));
    fillSelect(checkColor, uniqueValues(items, "color"));

    function renderTableAndCheck() {
      const criteria = { q: checkQ.value, type: checkType.value, color: checkColor.value };
      const { matches, active } = filterWardrobeItems(items, criteria);

      if (active && !matches.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty">Sin resultados.</td></tr>';
      } else if (!items.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty">Todavía no hay prendas.</td></tr>';
      } else {
        tbody.innerHTML = matches.map(({ item }, index) => `
          <tr id="${escapeHtml(rowIdFor(item, index))}">
            <td>${escapeHtml(item.name || item.id || "—")}</td>
            <td><span class="tag">${escapeHtml(displayValue(item.type))}</span></td>
            <td><span class="color-chip"><span class="color-dot" style="background:${colorFor(item.color)}"></span>${escapeHtml(displayValue(item.color))}</span></td>
            <td>${escapeHtml(item.notes || "")}</td>
          </tr>`).join("");
      }

      tableCount.textContent = active ? `Mostrando ${matches.length} de ${items.length} prendas` : "";

      if (!active) {
        checkSummary.textContent = "";
        checkResults.innerHTML = "";
        return;
      }

      checkSummary.textContent = matches.length
        ? `Ya tienes ${matches.length} prendas que coinciden.`
        : "No tienes prendas que coincidan.";

      checkResults.innerHTML = matches.slice(0, 5).map(({ item, strength }, index) => {
        const id = rowIdFor(item, index);
        return `
          <li>
            <button type="button" class="check-result" data-target="${escapeHtml(id)}">
              <span class="check-result-name">${escapeHtml(item.name || item.id || "—")}</span>
              <span class="check-result-meta">${escapeHtml(displayValue(item.type))} · ${escapeHtml(displayValue(item.color))}</span>
              <span class="strength strength-${strength}">${escapeHtml(strengthLabel(strength))}</span>
            </button>
          </li>`;
      }).join("");
    }

    checkQ.addEventListener("input", renderTableAndCheck);
    checkType.addEventListener("change", renderTableAndCheck);
    checkColor.addEventListener("change", renderTableAndCheck);
    checkClear.addEventListener("click", () => {
      checkQ.value = "";
      checkType.value = "";
      checkColor.value = "";
      renderTableAndCheck();
      checkQ.focus();
    });
    let highlightTimer = null;
    checkResults.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-target]");
      if (!btn) return;
      const row = document.getElementById(btn.getAttribute("data-target"));
      if (!row) return;
      row.scrollIntoView({ behavior: "smooth", block: "center" });
      const previous = tbody.querySelector(".row-highlight");
      if (previous) previous.classList.remove("row-highlight");
      clearTimeout(highlightTimer);
      // restart animation
      void row.offsetWidth;
      row.classList.add("row-highlight");
      highlightTimer = setTimeout(() => row.classList.remove("row-highlight"), 1600);
    });

    renderTableAndCheck();

    const colorComposition = buildColorComposition(items);
    const colorSummary = el("color-summary");
    colorSummary.innerHTML = colorComposition.total ? `
      <p class="color-summary-line">Principales: ${escapeHtml(colorComposition.principales.join(", "))}</p>
      <p class="color-summary-line">Neutros: ${colorComposition.families.neutros} · Cálidos: ${colorComposition.families.calidos} · Fríos: ${colorComposition.families.frios} · Otros: ${colorComposition.families.otros}</p>
    ` : "";

    if (typeof Chart === "undefined") {
      console.warn("Chart.js failed to load; charts skipped.");
      return;
    }

    Chart.defaults.font.family = '"DM Sans", system-ui, sans-serif';
    Chart.defaults.color = "#6a756e";

    new Chart(el("chart-type"), {
      type: "bar",
      data: {
        labels: typeCounts.map(([name]) => name),
        datasets: [{
          label: "Prendas",
          data: typeCounts.map(([, count]) => count),
          backgroundColor: "#3d7a5b",
          hoverBackgroundColor: "#1f4d3c",
          borderRadius: 8,
          maxBarThickness: 48,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { backgroundColor: "#1f4d3c" } },
        scales: {
          x: { grid: { display: false } },
          y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: "#ece7dc" } },
        },
      },
    });

    new Chart(el("chart-color"), {
      type: "doughnut",
      data: {
        labels: colorComposition.legendLabels,
        datasets: [{
          label: "Prendas",
          data: colorComposition.entries.map((e) => e.count),
          backgroundColor: colorComposition.entries.map((e) => colorFor(e.name)),
          borderColor: "#fffdf9",
          borderWidth: 3,
          hoverOffset: 8,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: "64%",
        plugins: {
          legend: { position: "right", labels: { boxWidth: 12, boxHeight: 12, padding: 14 } },
          tooltip: {
            backgroundColor: "#1f4d3c",
            callbacks: { label: (ctx) => colorComposition.tooltipLabels[ctx.dataIndex] },
          },
        },
      },
    });
  }

  async function loadData() {
    const res = await fetch("./data/wardrobe.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`No se pudo cargar wardrobe.json (${res.status})`);
    const data = await res.json();
    const items = Array.isArray(data) ? data : data.items;
    if (!Array.isArray(items)) throw new Error("wardrobe.json debe ser una lista o un objeto con una lista 'items'");
    const updatedAt = data && data.updatedAt ? String(data.updatedAt) : "";
    render(items, updatedAt);
  }

  function showApp() {
    gate.classList.add("hidden");
    appRoot.classList.remove("hidden");
    loadData().catch((err) => {
      const stat = el("stat-total");
      stat.textContent = "!";
      stat.title = err.message;
      console.error(err);
    });
  }

  function lock() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (_) {}
    appRoot.classList.add("hidden");
    gate.classList.remove("hidden");
    el("passphrase").value = "";
    el("gate-error").textContent = "";
    el("passphrase").focus();
  }

  el("gate-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (el("passphrase").value === PASSPHRASE) {
      try { sessionStorage.setItem(SESSION_KEY, "1"); } catch (_) {}
      showApp();
    } else {
      el("gate-error").textContent = "La contraseña no es correcta. Inténtalo de nuevo.";
      el("passphrase").select();
    }
  });

  el("lock-btn").addEventListener("click", lock);

  let unlocked = false;
  try { unlocked = sessionStorage.getItem(SESSION_KEY) === "1"; } catch (_) {}
  if (unlocked) showApp();
})();
