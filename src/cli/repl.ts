import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { formatDiagnostic } from "../core/diagnostics.js";
import { Interpreter } from "../core/interpreter.js";
import { Lexer } from "../core/lexer.js";
import { Parser } from "../core/parser.js";
import { formatDebugValue, GurindamError } from "../core/values.js";
import { NodeModuleLoader } from "../node/module-loader.js";

function hasBalancedBraces(code: string): boolean {
  let depth = 0;
  let inStr: string | null = null;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (inStr) {
      if (ch === "\\") {
        i++;
      } else if (ch === inStr) {
        inStr = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      inStr = ch;
    } else if (ch === "{" || ch === "(" || ch === "[") {
      depth++;
    } else if (ch === "}" || ch === ")" || ch === "]") {
      depth--;
    }
  }
  return depth <= 0 && inStr === null;
}

export async function startRepl(version: string): Promise<void> {
  console.log(`Gurindam v${version} — Bahasa Pemrograman Melayu Siak (Riau, Indonesia)`);
  console.log("Taip `.bantuan` untok panduan ringkas, atau `.kelua` untok berhenti.\n");

  const io = { print: (t: string) => console.log(t) };
  const loader = new NodeModuleLoader(io, []);
  const interpreter = new Interpreter({ io, moduleLoader: loader, file: "<repl>" });
  const rl = readline.createInterface({ input, output });
  let buffer = "";

  try {
    while (true) {
      const prompt = buffer ? "... " : "gurindam> ";
      let line: string;
      try {
        line = await rl.question(prompt);
      } catch {
        break;
      }

      const trimmed = line.trim();
      if (!buffer && trimmed.startsWith(".")) {
        if (trimmed === ".kelua" || trimmed === ".exit") break;
        if (trimmed === ".bantuan" || trimmed === ".help") {
          console.log("Perintah REPL:");
          console.log("  .bantuan  Tampilkan panduan ini");
          console.log("  .padam    Kosongkan penyangga baris");
          console.log("  .kelua    Kelua daghi REPL");
          continue;
        }
        if (trimmed === ".padam") {
          buffer = "";
          continue;
        }
      }

      buffer = buffer ? `${buffer}\n${line}` : line;
      if (!buffer.trim()) {
        buffer = "";
        continue;
      }
      if (!hasBalancedBraces(buffer)) {
        continue;
      }

      const code = buffer;
      buffer = "";

      const lex = new Lexer(code, "<repl>").tokenize();
      if (lex.diagnostics.length > 0) {
        for (const d of lex.diagnostics) console.error(formatDiagnostic(d, code));
        continue;
      }
      const parse = new Parser(lex.tokens, "<repl>").parse();
      if (parse.diagnostics.length > 0) {
        for (const d of parse.diagnostics) console.error(formatDiagnostic(d, code));
        continue;
      }

      try {
        const res = await interpreter.run(parse.program);
        if (res !== null && res !== undefined) {
          console.log(`=> ${formatDebugValue(res)}`);
        }
      } catch (err) {
        if (err instanceof GurindamError) {
          console.error(err.formatKenapo());
        } else {
          console.error(err instanceof Error ? err.message : String(err));
        }
      }
    }
  } finally {
    rl.close();
  }
}
