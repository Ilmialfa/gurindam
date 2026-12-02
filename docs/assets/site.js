import { jalankanDiPeramban, sorotSintaks } from "./gurindam-browser.js";

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!prefersReducedMotion) {
  document.documentElement.classList.add("js-motion");
}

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

// 2. Scroll Progress Bar + Floating Sticky Navbar + Smooth Parallax
const progressEl = document.getElementById("scroll-progress");
const floatingNav = document.getElementById("floating-nav");
const parallaxEls = [...document.querySelectorAll(".art-parallax")];
let scrollTicking = false;

function onScrollFrame() {
  const doc = document.documentElement;
  if (progressEl) {
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
    progressEl.style.width = `${pct.toFixed(2)}%`;
  }

  if (floatingNav) {
    floatingNav.classList.toggle("is-shown", window.scrollY > 220);
  }

  if (!prefersReducedMotion && parallaxEls.length > 0) {
    const vh = window.innerHeight || 900;
    for (const el of parallaxEls) {
      const parent = el.parentElement || el;
      const rect = parent.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120) continue;
      const progress = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
      const offset = Math.max(-22, Math.min(22, progress * -26));
      el.style.setProperty("--py", `${offset.toFixed(1)}px`);
    }
  }
  scrollTicking = false;
}

window.addEventListener(
  "scroll",
  () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(onScrollFrame);
    }
  },
  { passive: true }
);
onScrollFrame();

// 3. Scroll-Reveal Choreography via IntersectionObserver
const revealEls = [...document.querySelectorAll(".reveal")];
if (revealEls.length > 0) {
  if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
    for (const el of revealEls) el.classList.add("is-visible");
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          const delay = el.getAttribute("data-delay");
          if (delay) el.style.transitionDelay = `${delay}ms`;
          el.classList.add("is-visible");
          io.unobserve(el);
        }
      },
      { threshold: 0.06, rootMargin: "0px 0px -24px 0px" }
    );
    for (const el of revealEls) io.observe(el);

    requestAnimationFrame(() => {
      for (const el of revealEls) {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.98) {
          el.classList.add("is-visible");
          io.unobserve(el);
        }
      }
    });
  }
}

// 4. Subtle Pointer Spotlight Glow
if (!prefersReducedMotion && window.matchMedia("(pointer: fine)").matches) {
  for (const card of document.querySelectorAll(".spotlight-card")) {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  }
}

// 5. Hero Fine-Art Couplet Slide Switcher (< Sebelum / Lanjut >)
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
let slideTimer = null;
const line1El = document.getElementById("hero-line-1");
const line2El = document.getElementById("hero-line-2");
const manifestoEl = document.getElementById("hero-manifesto");
const prevBtn = document.getElementById("hero-prev");
const nextBtn = document.getElementById("hero-next");

function applyHeroSlide(idx) {
  heroSlideIdx = (idx + HERO_SLIDES.length) % HERO_SLIDES.length;
  const s = HERO_SLIDES[heroSlideIdx];
  const targets = [line1El, line2El, manifestoEl].filter(Boolean);

  if (prefersReducedMotion) {
    if (line1El) line1El.textContent = s.line1;
    if (line2El) line2El.textContent = s.line2;
    if (manifestoEl) manifestoEl.textContent = s.manifesto;
    return;
  }

  if (slideTimer) clearTimeout(slideTimer);
  for (const el of targets) el.classList.add("is-switching");
  slideTimer = setTimeout(() => {
    if (line1El) line1El.textContent = s.line1;
    if (line2El) line2El.textContent = s.line2;
    if (manifestoEl) manifestoEl.textContent = s.manifesto;
    requestAnimationFrame(() => {
      for (const el of targets) el.classList.remove("is-switching");
    });
  }, 190);
}

if (prevBtn) prevBtn.addEventListener("click", () => applyHeroSlide(heroSlideIdx - 1));
if (nextBtn) nextBtn.addEventListener("click", () => applyHeroSlide(heroSlideIdx + 1));

// 6. Copy buttons ([data-copy])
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

// 7. Sandbox tab switching & live execution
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
        const isActive = pane.id === targetId;
        pane.style.display = isActive ? "block" : "none";
        pane.classList.toggle("tab-enter", isActive);
      }
      runActiveHeroSnippet();
    });
  });
}

if (heroRunBtn) {
  heroRunBtn.addEventListener("click", runActiveHeroSnippet);
}

// 8. Keyword search on kamus.html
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

// 9. Live SQLite guestbook form (when running on situs_resmi/peladen.grd)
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
