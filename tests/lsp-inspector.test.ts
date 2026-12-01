import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { sorotSintaks } from "../src/browser/playground-engine.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../..");
const cliBin = path.join(rootDir, "bin", "gurindam.js");

function encodeRpc(obj: unknown): string {
  const json = JSON.stringify(obj);
  return `Content-Length: ${Buffer.byteLength(json, "utf8")}\r\n\r\n${json}`;
}

test("CLI token dan ast menginspeksi berkas .grd dengan tepat", () => {
  const ex = path.join(rootDir, "examples", "01_salam_siak.grd");
  const tokenOut = execFileSync(process.execPath, [cliBin, "token", ex], { encoding: "utf8" });
  assert.match(tokenOut, /TETAP/);
  assert.match(tokenOut, /BUAT/);

  const astOut = execFileSync(process.execPath, [cliBin, "ast", ex], { encoding: "utf8" });
  const parsed = JSON.parse(astOut) as { kind: string; body: unknown[] };
  assert.equal(parsed.kind, "Program");
  assert.ok(parsed.body.length > 0);
});

test("sorotSintaks mempertahankan seluruh karakter sumber secara persis", () => {
  const sample = `# Komentar Siak
tetap namo: Teks = "Awang"
buat sapa(x: Angko) -> Teks {
    balek \`Halo \${namo}, angko=\${x + 1}!\`
}
/* blok */
cakap(sapa(42))`;

  const highlighted = sorotSintaks(sample);
  assert.match(highlighted, /class="hl-decl"/);
  assert.match(highlighted, /class="hl-type"/);
  assert.match(highlighted, /class="hl-str"/);
  assert.match(highlighted, /class="hl-cmt"/);
  assert.match(highlighted, /class="hl-fn"/);

  const plain = highlighted
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
  assert.equal(plain, sample);
});

test("Language Server (`gurindam lsp`) melayani initialize, diagnostik, hover, dan formatting", async () => {
  const proc = spawn(process.execPath, [cliBin, "lsp", "--stdio"], {
    stdio: ["pipe", "pipe", "pipe"],
  });

  const messages: Record<string, unknown>[] = [];
  let buf = Buffer.alloc(0);

  proc.stdout.on("data", (chunk: Buffer) => {
    buf = Buffer.concat([buf, chunk]);
    while (true) {
      const idx = buf.indexOf("\r\n\r\n");
      if (idx === -1) break;
      const hdr = buf.subarray(0, idx).toString("ascii");
      const m = /Content-Length:\s*(\d+)/i.exec(hdr);
      if (!m) break;
      const len = Number(m[1]);
      if (buf.length < idx + 4 + len) break;
      const body = buf.subarray(idx + 4, idx + 4 + len).toString("utf8");
      buf = buf.subarray(idx + 4 + len);
      messages.push(JSON.parse(body) as Record<string, unknown>);
    }
  });

  const waitFor = async (predicate: () => boolean) => {
    for (let i = 0; i < 60; i++) {
      if (predicate()) return;
      await new Promise((r) => setTimeout(r, 25));
    }
    throw new Error("Timeout menunggu respons LSP");
  };

  try {
    proc.stdin.write(encodeRpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }));
    await waitFor(() => messages.some((m) => m.id === 1));
    const initRes = messages.find((m) => m.id === 1)!;
    assert.ok((initRes.result as { capabilities: { hoverProvider: boolean } }).capabilities.hoverProvider);

    const uri = "file:///uji.grd";
    const badText = 'taghuk x: Angko = "salah"';
    proc.stdin.write(
      encodeRpc({
        jsonrpc: "2.0",
        method: "textDocument/didOpen",
        params: { textDocument: { uri, languageId: "gurindam", version: 1, text: badText } },
      })
    );
    await waitFor(() => messages.some((m) => m.method === "textDocument/publishDiagnostics"));
    const diagMsg = messages.find((m) => m.method === "textDocument/publishDiagnostics")!;
    const diags = (diagMsg.params as { diagnostics: { code: string }[] }).diagnostics;
    assert.equal(diags[0].code, "GRD-E201");

    proc.stdin.write(
      encodeRpc({
        jsonrpc: "2.0",
        id: 2,
        method: "textDocument/hover",
        params: { textDocument: { uri }, position: { line: 0, character: 2 } },
      })
    );
    await waitFor(() => messages.some((m) => m.id === 2));
    const hoverMsg = messages.find((m) => m.id === 2)!;
    assert.match((hoverMsg.result as { contents: { value: string } }).contents.value, /taghuk/);

    proc.stdin.write(
      encodeRpc({
        jsonrpc: "2.0",
        id: 3,
        method: "textDocument/formatting",
        params: { textDocument: { uri } },
      })
    );
    await waitFor(() => messages.some((m) => m.id === 3));
    const fmtMsg = messages.find((m) => m.id === 3)!;
    assert.ok(Array.isArray(fmtMsg.result) && fmtMsg.result.length === 1);

    proc.stdin.write(encodeRpc({ jsonrpc: "2.0", id: 4, method: "shutdown" }));
    await waitFor(() => messages.some((m) => m.id === 4));
    proc.stdin.write(encodeRpc({ jsonrpc: "2.0", method: "exit" }));
  } finally {
    proc.kill();
  }
});
