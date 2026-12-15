(() => {
  "use strict";

  // Client-side gate only. Public GitHub Pages cannot keep secrets: this is a
  // casual-access deterrent, not real security. Change this to your passphrase.
  const PASSPHRASE = "TestWardrobe";

  const SESSION_KEY = "wardrobe.unlocked";
  const PALETTE = {
    black: "#2b2b2b", white: "#f4f2ec", grey: "#9aa0a0", gray: "#9aa0a0",
    blue: "#4a7fb5", navy: "#263b6b", red: "#c8473f", green: "#3d7a5b",
    yellow: "#e3bb3b", orange: "#d98a62", purple: "#7e5aa7", pink: "#d98fae",
    brown: "#8b5e3c", beige: "#d8c9a8", other: "#b8b1a3",
  };

  const el = (id) => document.getElementById(id);
  const gate = el("gate");
  const app = el("app");

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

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
      const value = String(item[field] || "Unspecified");
      counts.set(value, (counts.get(value) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  function render(items, updatedAt) {
    const typeCounts = countBy(items, "type");
    const colorCounts = countBy(items, "color");

    el("stat-total").textContent = items.length;
    el("stat-types").textContent = typeCounts.length;
    el("stat-colors").textContent = colorCounts.length;
    el("stat-top").textContent = typeCounts.length ? typeCounts[0][0] : "—";
    el("stat-top-note").textContent = typeCounts.length ? `top type · ${typeCounts[0][1]} items` : "top type";
    el("badge-type").textContent = `${typeCounts.length} types`;
    el("badge-color").textContent = `${colorCounts.length} colors`;
    el("badge-items").textContent = `${items.length} items`;
    el("updated").textContent = updatedAt ? `updated ${updatedAt}` : "data loaded";

    const tbody = el("items-body");
    if (!items.length) {
      tbody.innerHTML = '<tr><td colspan="4" class="empty">No items yet.</td></tr>';
    } else {
      tbody.innerHTML = items.map((item) => `
        <tr>
          <td>${escapeHtml(item.name || item.id || "—")}</td>
          <td><span class="tag">${escapeHtml(item.type || "Unspecified")}</span></td>
          <td><span class="color-chip"><span class="color-dot" style="background:${colorFor(item.color)}"></span>${escapeHtml(item.color || "Unspecified")}</span></td>
          <td>${escapeHtml(item.notes || "")}</td>
        </tr>`).join("");
    }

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
          label: "Items",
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
        labels: colorCounts.map(([name]) => name),
        datasets: [{
          label: "Items",
          data: colorCounts.map(([, count]) => count),
          backgroundColor: colorCounts.map(([name]) => colorFor(name)),
          borderColor: "#fffdf9",
          borderWidth: 3,
          hoverOffset: 8,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: "64%",
        plugins: {
          legend: { position: "right", labels: { boxWidth: 12, boxHeight: 12, padding: 14 } },
          tooltip: { backgroundColor: "#1f4d3c" },
        },
      },
    });
  }

  async function loadData() {
    const res = await fetch("./data/wardrobe.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`Could not load wardrobe.json (${res.status})`);
    const data = await res.json();
    const items = Array.isArray(data) ? data : data.items;
    if (!Array.isArray(items)) throw new Error("wardrobe.json must be an array or an object with an items array");
    const updatedAt = data && data.updatedAt ? String(data.updatedAt) : "";
    render(items, updatedAt);
  }

  function showApp() {
    gate.classList.add("hidden");
    app.classList.remove("hidden");
    loadData().catch((err) => {
      const stat = el("stat-total");
      stat.textContent = "!";
      stat.title = err.message;
      console.error(err);
    });
  }

  function lock() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (_) {}
    app.classList.add("hidden");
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
      el("gate-error").textContent = "That passphrase didn't match. Try again.";
      el("passphrase").select();
    }
  });

  el("lock-btn").addEventListener("click", lock);

  let unlocked = false;
  try { unlocked = sessionStorage.getItem(SESSION_KEY) === "1"; } catch (_) {}
  if (unlocked) showApp();
})();
