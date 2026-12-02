import { PLAYGROUND_EXAMPLES } from "./examples.js";
import {
  inspeksiKompilator,
  jalankanDiPeramban,
  periksoKode,
  rakitKeJs,
  rapikanKode,
  sorotSintaks,
} from "./gurindam-browser.js";

const editorEl = document.getElementById("code-editor");
const highlightEl = document.getElementById("editor-highlight");
const gutterEl = document.getElementById("line-gutter");
const cursorPosEl = document.getElementById("cursor-pos");
const selectEl = document.getElementById("example-select");
const outputBody = document.getElementById("output-body");
const statusText = document.getElementById("status-text");
const statusDuration = document.getElementById("status-duration");
const jsCopyBar = document.getElementById("js-copy-bar");
const outTabBtns = document.querySelectorAll(".out-tab");

let activeTab = "keluaran";
let errorLines = new Set();
let lastJsCode = "";
let lastState = {
  keluaran: "",
  diagnostik: "Belum ado pemeriksaan.",
  inspeksi: "",
  js: "",
};

function encodeBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(token) {
  try {
    const pad = token.length % 4 ? "=".repeat(4 - (token.length % 4)) : "";
    const bin = atob(token.replace(/-/g, "+").replace(/_/g, "/") + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function renderEditorDecorations() {
  const code = editorEl.value;
  highlightEl.innerHTML = sorotSintaks(code) + (code.endsWith("\n") ? " " : "");

  const lineCount = Math.max(1, code.split("\n").length);
  let gutterHtml = "";
  for (let i = 1; i <= lineCount; i++) {
    gutterHtml += `<span class="ln${errorLines.has(i) ? " ln-err" : ""}">${i}</span>`;
  }
  gutterEl.innerHTML = gutterHtml;
  syncScroll();
}

function syncScroll() {
  highlightEl.scrollTop = editorEl.scrollTop;
  highlightEl.scrollLeft = editorEl.scrollLeft;
  gutterEl.scrollTop = editorEl.scrollTop;
}

function updateCursorPos() {
  const pos = editorEl.selectionStart || 0;
  const before = editorEl.value.slice(0, pos);
  const lines = before.split("\n");
  cursorPosEl.textContent = `Baris ${lines.length}, Kolom ${lines[lines.length - 1].length + 1}`;
}

function renderOutputTab() {
  outTabBtns.forEach((b) => b.classList.toggle("active", b.dataset.tab === activeTab));
  jsCopyBar.style.display = activeTab === "js" && lastJsCode ? "flex" : "none";
  outputBody.textContent = lastState[activeTab] || "";
}

function setStatus(ok, msg, durationMs) {
  statusText.textContent = msg;
  statusText.className = ok ? "st-ok" : "st-err";
  statusDuration.textContent = durationMs !== undefined ? `${durationMs.toFixed(1)} ms` : "";
}

function updateInspector() {
  const info = inspeksiKompilator(editorEl.value);
  lastState.inspeksi = `=== ALIRAN TOKEN (${info.tokenCount} token) ===\n${info.tokensPreview}\n\n=== POHON SINTAKS ABSTRAK (AST) ===\n${info.astJson}`;
}

async function runCode() {
  const code = editorEl.value;
  errorLines = new Set();
  const res = await jalankanDiPeramban(code);
  updateInspector();

  const jsRes = rakitKeJs(code);
  lastJsCode = jsRes.ok && jsRes.code ? jsRes.code : "";
  lastState.js = lastJsCode || jsRes.formattedDiagnostics.join("\n\n");

  if (res.diagnostics.length > 0) {
    for (const d of res.diagnostics) errorLines.add(d.line);
    renderEditorDecorations();
    lastState.diagnostik = res.formattedDiagnostics.join("\n\n");
    lastState.keluaran = lastState.diagnostik;
    activeTab = "diagnostik";
    setStatus(false, `Dijumpai ${res.diagnostics.length} galat sintaks/tipe.`, res.durationMs);
    renderOutputTab();
    return;
  }

  renderEditorDecorations();
  if (res.runtimeError) {
    lastState.keluaran = (res.output.length ? res.output.join("\n") + "\n\n" : "") + res.runtimeError;
    lastState.diagnostik = res.runtimeError;
    activeTab = "keluaran";
    setStatus(false, "Berhenti kerna masalah runtime.", res.durationMs);
    renderOutputTab();
    return;
  }

  const testLines = res.testResults.map(
    (t) => `${t.passed ? "[LULUS]" : "[GAGAL]"} ${t.suite} > ${t.name} (${t.durationMs.toFixed(1)} ms)${t.error ? "\n   " + t.error : ""}`
  );
  const allOut = [...res.output, ...testLines];
  lastState.keluaran = allOut.length > 0 ? allOut.join("\n") : "(Program selesai tanpo keluaran cakap)";
  lastState.diagnostik = "[ELOK] Sintaks dan seluruh anotasi tipe dinyatakan bersih.";
  const testFailed = res.testResults.some((t) => !t.passed);
  setStatus(!testFailed, testFailed ? "Sebagian ujian gagal." : "Berjalan elok.", res.durationMs);
  renderOutputTab();
}

function checkCode() {
  const t0 = performance.now();
  errorLines = new Set();
  const res = periksoKode(editorEl.value);
  updateInspector();
  if (res.ok) {
    lastState.diagnostik = "[ELOK] Sintaks dan seluruh anotasi tipe dinyatakan sah.";
    setStatus(true, "Pemeriksaan tipe elok.", performance.now() - t0);
  } else {
    for (const d of res.diagnostics) errorLines.add(d.line);
    lastState.diagnostik = res.formattedDiagnostics.join("\n\n");
    setStatus(false, `Dijumpai ${res.diagnostics.length} masalah.`, performance.now() - t0);
  }
  renderEditorDecorations();
  activeTab = "diagnostik";
  renderOutputTab();
}

function formatCode() {
  const res = rapikanKode(editorEl.value);
  if (res.ok && res.code) {
    editorEl.value = res.code;
    errorLines = new Set();
    renderEditorDecorations();
    updateInspector();
    setStatus(true, "Susunan kode sudah dirapikan.");
  } else {
    lastState.diagnostik = res.formattedDiagnostics.join("\n\n");
    activeTab = "diagnostik";
    renderOutputTab();
    setStatus(false, "Tak biso merapikan kerna ado galat sintaks.");
  }
}

for (const ex of PLAYGROUND_EXAMPLES) {
  const opt = document.createElement("option");
  opt.value = ex.id;
  opt.textContent = ex.judul;
  selectEl.appendChild(opt);
}

const hashMatch = /kode=([^&]+)/.exec(window.location.hash);
const sharedCode = hashMatch ? decodeBase64Url(hashMatch[1]) : null;
editorEl.value = sharedCode || PLAYGROUND_EXAMPLES[0].kode;
renderEditorDecorations();

selectEl.addEventListener("change", () => {
  const picked = PLAYGROUND_EXAMPLES.find((x) => x.id === selectEl.value);
  if (picked) {
    editorEl.value = picked.kode;
    activeTab = "keluaran";
    runCode();
  }
});

outTabBtns.forEach((b) =>
  b.addEventListener("click", () => {
    activeTab = b.dataset.tab;
    renderOutputTab();
  })
);

editorEl.addEventListener("input", () => {
  errorLines = new Set();
  renderEditorDecorations();
  updateCursorPos();
});
editorEl.addEventListener("scroll", syncScroll);
editorEl.addEventListener("click", updateCursorPos);
editorEl.addEventListener("keyup", updateCursorPos);
editorEl.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    runCode();
  } else if (e.key === "Tab") {
    e.preventDefault();
    const s = editorEl.selectionStart;
    const end = editorEl.selectionEnd;
    editorEl.value = editorEl.value.slice(0, s) + "    " + editorEl.value.slice(end);
    editorEl.selectionStart = editorEl.selectionEnd = s + 4;
    renderEditorDecorations();
  }
});

document.getElementById("btn-run").addEventListener("click", () => {
  activeTab = "keluaran";
  runCode();
});
document.getElementById("btn-check").addEventListener("click", checkCode);
document.getElementById("btn-format").addEventListener("click", formatCode);
document.getElementById("btn-share").addEventListener("click", async () => {
  const encoded = encodeBase64Url(editorEl.value);
  const url = `${window.location.origin}${window.location.pathname}#kode=${encoded}`;
  window.history.replaceState(null, "", `#kode=${encoded}`);
  await navigator.clipboard.writeText(url);
  setStatus(true, "Tautan program disalin ke papan klip.");
});
document.getElementById("btn-download").addEventListener("click", () => {
  const blob = new Blob([editorEl.value], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "program_siak.grd";
  a.click();
  URL.revokeObjectURL(a.href);
});
document.getElementById("btn-copy-js").addEventListener("click", async (e) => {
  if (!lastJsCode) return;
  await navigator.clipboard.writeText(lastJsCode);
  e.target.textContent = "Tersalin";
  setTimeout(() => (e.target.textContent = "Salin JS"), 1500);
});

runCode();
