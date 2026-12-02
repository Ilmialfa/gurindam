import { jalankanDiPeramban, sorotSintaks } from "./gurindam-browser.js";

// 1. Highlight every .grd-code block using the real Gurindam Lexer
const rawSnippets = new Map();
for (const pre of document.querySelectorAll("pre.grd-code")) {
  const codeEl = pre.querySelector("code");
  const raw = (codeEl ? codeEl.textContent : pre.textContent) || "";
  if (pre.id) rawSnippets.set(pre.id, raw);
  if (codeEl) {
    codeEl.innerHTML = sorotSintaks(raw);
  } else {
    pre.innerHTML = sorotSintaks(raw);
  }
}

// 2. Hero Fine-Art Couplet Slide Switcher (< Sebelum / Lanjut >)
const HERO_SLIDES = [
  {
    line1: "Halus Tuturnyo",
    line2: "Teguh Mesinnyo",
    manifesto:
      "Bahasa pemrograman modern berlogat Melayu Siak — menyatukan pengetikan bertahap, sebab-akibat kenapo/mengapo, peladen web, SQLite, dan kompilator ES2024.",
  },
  {
    line1: "Sebab Mengapo",
    line2: "Jawab Kenapo",
    manifesto:
      "Terinspirasi Gurindam Dua Belas Raja Ali Haji: setiap masalah membawa alasan mengapo secara eksplisit dan dapat diurai seketika lewat kenapo.",
  },
  {
    line1: "Daghi Siak",
    line2: "Untok Dunia",
    manifesto:
      "Dirancang oleh M. Ilmi Alfaridzi, Putera Asli Siak, Riau — agar kekayaan bahasa Melayu Nusantara hidup merangkai sistem web, data, dan perkakas modern.",
  },
];

let heroSlideIdx = 0;
const line1El = document.getElementById("hero-line-1");
const line2El = document.getElementById("hero-line-2");
const manifestoEl = document.getElementById("hero-manifesto");
const prevBtn = document.getElementById("hero-prev");
const nextBtn = document.getElementById("hero-next");

function applyHeroSlide(idx) {
  heroSlideIdx = (idx + HERO_SLIDES.length) % HERO_SLIDES.length;
  const s = HERO_SLIDES[heroSlideIdx];
  if (line1El) line1El.textContent = s.line1;
  if (line2El) line2El.textContent = s.line2;
  if (manifestoEl) manifestoEl.textContent = s.manifesto;
}

if (prevBtn) prevBtn.addEventListener("click", () => applyHeroSlide(heroSlideIdx - 1));
if (nextBtn) nextBtn.addEventListener("click", () => applyHeroSlide(heroSlideIdx + 1));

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

// 4. Sandbox tab switching & live execution
const scTabs = document.querySelectorAll("[data-sc-target]");
const heroRunBtn = document.getElementById("hero-run-btn");
const heroOutEl = document.getElementById("hero-output");
const heroTimeEl = document.getElementById("hero-out-time");
let activeHeroId = "sc-oop";

async function runActiveHeroSnippet() {
  if (!heroOutEl) return;
  if (activeHeroId === "sc-web") {
    heroOutEl.style.color = "var(--ink-2)";
    heroOutEl.textContent =
      "Modul gurindam:web & gurindam:basisdata berjalan penuh via CLI:\n  node bin/gurindam.js examples/06_website_portal_siak.grd -- --uji-sekali";
    if (heroTimeEl) heroTimeEl.textContent = "Mode CLI Node.js";
    return;
  }
  const code = rawSnippets.get(activeHeroId) || "";
  const res = await jalankanDiPeramban(code);
  if (res.ok) {
    heroOutEl.style.color = "var(--ok)";
    heroOutEl.textContent = res.output.join("\n") || "(Selesai)";
  } else {
    heroOutEl.style.color = "var(--err)";
    heroOutEl.textContent = res.runtimeError || res.formattedDiagnostics.join("\n");
  }
  if (heroTimeEl) heroTimeEl.textContent = `${res.durationMs.toFixed(1)} ms`;
}

if (scTabs.length > 0) {
  scTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const targetId = tab.getAttribute("data-sc-target");
      if (!targetId) return;
      activeHeroId = targetId;
      scTabs.forEach((t) => t.classList.toggle("active", t === tab));
      for (const pane of document.querySelectorAll(".showcase-pre")) {
        pane.style.display = pane.id === targetId ? "block" : "none";
      }
      runActiveHeroSnippet();
    });
  });
}

if (heroRunBtn) {
  heroRunBtn.addEventListener("click", runActiveHeroSnippet);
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
