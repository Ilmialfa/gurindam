import { sorotSintaks } from "./gurindam-browser.js";

// 1. Theme toggle (Mode Kertas / Mode Malam)
const themeToggle = document.getElementById("theme-toggle");
const themeLabel = document.getElementById("theme-label");
const savedTheme = localStorage.getItem("gurindam-theme") || "kertas";
document.documentElement.setAttribute("data-theme", savedTheme);
if (themeLabel) {
  themeLabel.textContent = savedTheme === "kertas" ? "Mode Malam" : "Mode Kertas";
}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "kertas";
    const next = cur === "kertas" ? "malam" : "kertas";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("gurindam-theme", next);
    if (themeLabel) {
      themeLabel.textContent = next === "kertas" ? "Mode Malam" : "Mode Kertas";
    }
  });
}

// 2. Highlight every .grd-code block using the real Gurindam Lexer
for (const pre of document.querySelectorAll("pre.grd-code")) {
  const codeEl = pre.querySelector("code");
  const raw = (codeEl ? codeEl.textContent : pre.textContent) || "";
  if (codeEl) {
    codeEl.innerHTML = sorotSintaks(raw);
  } else {
    pre.innerHTML = sorotSintaks(raw);
  }
}

// 3. Copy buttons ([data-copy])
for (const btn of document.querySelectorAll("[data-copy]")) {
  btn.addEventListener("click", async () => {
    const text = btn.getAttribute("data-copy") || "";
    const orig = btn.textContent;
    await navigator.clipboard.writeText(text);
    btn.textContent = "Tersalin";
    setTimeout(() => {
      btn.textContent = orig;
    }, 1500);
  });
}

// 4. Hero showcase tab switching
const scTabs = document.querySelectorAll("[data-sc-target]");
if (scTabs.length > 0) {
  scTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const targetId = tab.getAttribute("data-sc-target");
      scTabs.forEach((t) => t.classList.toggle("active", t === tab));
      for (const pane of document.querySelectorAll(".showcase-pre")) {
        pane.style.display = pane.id === targetId ? "block" : "none";
      }
    });
  });
}

// 5. Keyword search on kamus.html
const kwSearch = document.getElementById("kw-search");
const kwTbody = document.getElementById("kw-tbody");
const kwCount = document.getElementById("kw-count");
if (kwSearch && kwTbody) {
  const rows = [...kwTbody.querySelectorAll("tr.kw-row")];
  kwSearch.addEventListener("input", () => {
    const q = kwSearch.value.trim().toLowerCase();
    let visible = 0;
    for (const row of rows) {
      const match = row.textContent.toLowerCase().includes(q);
      row.style.display = match ? "" : "none";
      if (match) visible++;
    }
    if (kwCount) kwCount.textContent = `${visible} entri ditampilkan`;
  });
}

// 6. Live SQLite guestbook form (when running on situs_resmi/peladen.grd)
const guestForm = document.getElementById("guest-form");
const guestList = document.getElementById("guest-list");
const gfStatus = document.getElementById("gf-status");
if (guestForm && guestList) {
  guestForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const namo = document.getElementById("gf-namo").value.trim();
    const asal = document.getElementById("gf-asal").value.trim();
    const pesan = document.getElementById("gf-pesan").value.trim();
    if (!namo || !pesan) return;

    try {
      const res = await fetch("/api/dukungan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ namo, asal, pesan }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (gfStatus) gfStatus.textContent = data.galat || "Gagal menyimpan.";
        return;
      }

      const art = document.createElement("article");
      art.className = "guest-row";
      const meta = document.createElement("div");
      meta.className = "guest-meta";
      const strong = document.createElement("strong");
      strong.textContent = data.namo;
      const span = document.createElement("span");
      span.textContent = data.asal;
      meta.appendChild(strong);
      meta.appendChild(span);
      const p = document.createElement("p");
      p.textContent = data.pesan;
      art.appendChild(meta);
      art.appendChild(p);
      guestList.prepend(art);

      guestForm.reset();
      if (gfStatus) gfStatus.textContent = "Tersimpan ke basisdata SQLite.";
    } catch {
      if (gfStatus) gfStatus.textContent = "Peladen sedang tak terjangkau.";
    }
  });
}
