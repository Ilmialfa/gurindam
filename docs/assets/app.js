import { PLAYGROUND_EXAMPLES } from "./examples.js";
import { jalankanDiPeramban, periksoKode, rakitKeJs, rapikanKode } from "./gurindam-browser.js";

const selectEl = document.getElementById("example-select");
const editorEl = document.getElementById("code-editor");
const btnRun = document.getElementById("btn-run");
const btnCheck = document.getElementById("btn-check");
const btnBuild = document.getElementById("btn-build");
const btnFormat = document.getElementById("btn-format");
const outputBody = document.getElementById("output-body");
const statusText = document.getElementById("status-text");
const statusDuration = document.getElementById("status-duration");
const tabBtns = document.querySelectorAll(".tab-btn");

let activeTab = "keluaran";
let lastState = {
  keluaran: "Tekan 'Jalankan' untok melihat hasil program Melayu Siak...",
  diagnostik: "Belum ado pemeriksaan.",
  js: "// Tekan 'Tengok Hasil JS' untok melihat hasil kompilasi ES2024.",
};

function renderTab() {
  tabBtns.forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === activeTab);
  });
  outputBody.textContent = lastState[activeTab] || "";
}

function setStatus(ok, msg, durationMs) {
  statusText.textContent = msg;
  statusText.className = ok ? "status-ok" : "status-err";
  statusDuration.textContent = durationMs !== undefined ? `${durationMs.toFixed(1)} ms` : "";
}

async function runCode() {
  const code = editorEl.value;
  const res = await jalankanDiPeramban(code);
  if (res.diagnostics.length > 0) {
    lastState.diagnostik = res.formattedDiagnostics.join("\n\n");
    lastState.keluaran = lastState.diagnostik;
    activeTab = "diagnostik";
    setStatus(false, `Dijumpai ${res.diagnostics.length} galat sintaks/tipe.`, res.durationMs);
    renderTab();
    return;
  }

  if (res.runtimeError) {
    const outLines = res.output.length > 0 ? res.output.join("\n") + "\n\n" : "";
    lastState.keluaran = outLines + res.runtimeError;
    lastState.diagnostik = res.runtimeError;
    activeTab = "keluaran";
    setStatus(false, "Berhenti kerna masalah runtime.", res.durationMs);
    renderTab();
    return;
  }

  const testLines = res.testResults.map(
    (t) => `${t.passed ? "[LULUS]" : "[GAGAL]"} ${t.suite} > ${t.name} (${t.durationMs.toFixed(1)} ms)${t.error ? "\n   " + t.error : ""}`
  );
  const allOut = [...res.output, ...testLines];
  lastState.keluaran = allOut.length > 0 ? allOut.join("\n") : "(Program selesai tanpo keluaran cakap)";
  lastState.diagnostik = "[ELOK] Sintaks dan tipe data bersih — tak ado galat.";
  activeTab = "keluaran";
  const testFailed = res.testResults.some((t) => !t.passed);
  setStatus(!testFailed, testFailed ? "Sebagian ujian gagal." : "Berjalan elok!", res.durationMs);
  renderTab();
}

function checkCode() {
  const t0 = performance.now();
  const res = periksoKode(editorEl.value);
  const dt = performance.now() - t0;
  if (res.ok) {
    lastState.diagnostik = "[ELOK] Sintaks dan seluruh anotasi tipe dinyatakan sah.";
    setStatus(true, "Pemeriksaan elok!", dt);
  } else {
    lastState.diagnostik = res.formattedDiagnostics.join("\n\n");
    setStatus(false, `Dijumpai ${res.diagnostics.length} masalah.`, dt);
  }
  activeTab = "diagnostik";
  renderTab();
}

function buildJs() {
  const t0 = performance.now();
  const res = rakitKeJs(editorEl.value);
  const dt = performance.now() - t0;
  if (res.ok && res.code) {
    lastState.js = res.code;
    activeTab = "js";
    setStatus(true, "Berhasil dikompilasi ke ES2024 JavaScript.", dt);
  } else {
    lastState.diagnostik = res.formattedDiagnostics.join("\n\n");
    activeTab = "diagnostik";
    setStatus(false, "Tak biso merakit kerna ado galat.", dt);
  }
  renderTab();
}

function formatCode() {
  const res = rapikanKode(editorEl.value);
  if (res.ok && res.code) {
    editorEl.value = res.code;
    setStatus(true, "Susunan kode sudah dirapikan.");
  } else {
    lastState.diagnostik = res.formattedDiagnostics.join("\n\n");
    activeTab = "diagnostik";
    setStatus(false, "Tak biso merapikan kerna ado galat sintaks.");
    renderTab();
  }
}

// Populate examples
for (const ex of PLAYGROUND_EXAMPLES) {
  const opt = document.createElement("option");
  opt.value = ex.id;
  opt.textContent = ex.judul;
  selectEl.appendChild(opt);
}

editorEl.value = PLAYGROUND_EXAMPLES[0].kode;

selectEl.addEventListener("change", () => {
  const picked = PLAYGROUND_EXAMPLES.find((x) => x.id === selectEl.value);
  if (picked) {
    editorEl.value = picked.kode;
    runCode();
  }
});

tabBtns.forEach((b) => {
  b.addEventListener("click", () => {
    activeTab = b.dataset.tab;
    renderTab();
  });
});

btnRun.addEventListener("click", runCode);
btnCheck.addEventListener("click", checkCode);
btnBuild.addEventListener("click", buildJs);
btnFormat.addEventListener("click", formatCode);

editorEl.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    runCode();
  } else if (e.key === "Tab") {
    e.preventDefault();
    const start = editorEl.selectionStart;
    const end = editorEl.selectionEnd;
    editorEl.value = editorEl.value.slice(0, start) + "    " + editorEl.value.slice(end);
    editorEl.selectionStart = editorEl.selectionEnd = start + 4;
  }
});

runCode();
