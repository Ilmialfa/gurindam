import { TypeChecker } from "../core/checker.js";
import { getPortableModule, RuntimeIO, TestCaseResult } from "../core/core-stdlib.js";
import { Diagnostic, ERROR_CATALOG, formatDiagnostic } from "../core/diagnostics.js";
import { formatProgram } from "../core/formatter.js";
import { Interpreter, ModuleLoader } from "../core/interpreter.js";
import { Lexer } from "../core/lexer.js";
import { Parser } from "../core/parser.js";
import { TokenType } from "../core/tokens.js";
import { Transpiler } from "../core/transpiler.js";
import { GurindamError, GurindamValue } from "../core/values.js";

export interface BrowserRunResult {
  ok: boolean;
  output: string[];
  diagnostics: Diagnostic[];
  formattedDiagnostics: string[];
  runtimeError?: string;
  testResults: TestCaseResult[];
  durationMs: number;
}

class BrowserModuleLoader implements ModuleLoader {
  constructor(private readonly io: RuntimeIO) {}

  async loadModule(specifier: string): Promise<Record<string, GurindamValue>> {
    const portable = getPortableModule(specifier, this.io);
    if (portable) return portable;
    throw new GurindamError(
      `Modul '${specifier}' hanya tersedia di CLI Node.js (bukan di peramban).`,
      "Di peramban web, modul yang tersedia ialah `gurindam:matematika`, `gurindam:json`, `gurindam:waktu`, dan `gurindam:uji`."
    );
  }
}

export async function jalankanDiPeramban(source: string): Promise<BrowserRunResult> {
  const t0 = performance.now();
  const output: string[] = [];
  const testResults: TestCaseResult[] = [];
  const io: RuntimeIO = {
    print: (text) => output.push(text),
    testResults,
  };

  const lex = new Lexer(source, "arena.grd").tokenize();
  if (lex.diagnostics.length > 0) {
    return {
      ok: false,
      output,
      diagnostics: lex.diagnostics,
      formattedDiagnostics: lex.diagnostics.map((d) => formatDiagnostic(d, source)),
      testResults,
      durationMs: performance.now() - t0,
    };
  }

  const parse = new Parser(lex.tokens, "arena.grd").parse();
  if (parse.diagnostics.length > 0) {
    return {
      ok: false,
      output,
      diagnostics: parse.diagnostics,
      formattedDiagnostics: parse.diagnostics.map((d) => formatDiagnostic(d, source)),
      testResults,
      durationMs: performance.now() - t0,
    };
  }

  const typeDiags = new TypeChecker("arena.grd").check(parse.program);
  if (typeDiags.length > 0) {
    return {
      ok: false,
      output,
      diagnostics: typeDiags,
      formattedDiagnostics: typeDiags.map((d) => formatDiagnostic(d, source)),
      testResults,
      durationMs: performance.now() - t0,
    };
  }

  const interpreter = new Interpreter({
    io,
    moduleLoader: new BrowserModuleLoader(io),
    file: "arena.grd",
  });

  try {
    await interpreter.run(parse.program);
    return {
      ok: true,
      output,
      diagnostics: [],
      formattedDiagnostics: [],
      testResults,
      durationMs: performance.now() - t0,
    };
  } catch (err) {
    const runtimeError =
      err instanceof GurindamError ? err.formatKenapo() : err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      output,
      diagnostics: [],
      formattedDiagnostics: [],
      runtimeError,
      testResults,
      durationMs: performance.now() - t0,
    };
  }
}

export function periksoKode(source: string): {
  ok: boolean;
  diagnostics: Diagnostic[];
  formattedDiagnostics: string[];
} {
  const lex = new Lexer(source, "arena.grd").tokenize();
  if (lex.diagnostics.length > 0) {
    return {
      ok: false,
      diagnostics: lex.diagnostics,
      formattedDiagnostics: lex.diagnostics.map((d) => formatDiagnostic(d, source)),
    };
  }
  const parse = new Parser(lex.tokens, "arena.grd").parse();
  if (parse.diagnostics.length > 0) {
    return {
      ok: false,
      diagnostics: parse.diagnostics,
      formattedDiagnostics: parse.diagnostics.map((d) => formatDiagnostic(d, source)),
    };
  }
  const typeDiags = new TypeChecker("arena.grd").check(parse.program);
  return {
    ok: typeDiags.length === 0,
    diagnostics: typeDiags,
    formattedDiagnostics: typeDiags.map((d) => formatDiagnostic(d, source)),
  };
}

export function rakitKeJs(source: string): { ok: boolean; code?: string; formattedDiagnostics: string[] } {
  const check = periksoKode(source);
  if (!check.ok) {
    return { ok: false, formattedDiagnostics: check.formattedDiagnostics };
  }
  const tokens = new Lexer(source, "arena.grd").tokenize().tokens;
  const program = new Parser(tokens, "arena.grd").parse().program;
  const code = new Transpiler().transpile(program);
  return { ok: true, code, formattedDiagnostics: [] };
}

export function rapikanKode(source: string): { ok: boolean; code?: string; formattedDiagnostics: string[] } {
  const lex = new Lexer(source, "arena.grd").tokenize();
  if (lex.diagnostics.length > 0) {
    return { ok: false, formattedDiagnostics: lex.diagnostics.map((d) => formatDiagnostic(d, source)) };
  }
  const parse = new Parser(lex.tokens, "arena.grd").parse();
  if (parse.diagnostics.length > 0) {
    return { ok: false, formattedDiagnostics: parse.diagnostics.map((d) => formatDiagnostic(d, source)) };
  }
  return { ok: true, code: formatProgram(parse.program), formattedDiagnostics: [] };
}

export function jelaskanGalat(code: string) {
  return ERROR_CATALOG[code.toUpperCase()] ?? null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function highlightGap(gap: string): string {
  if (!gap) return "";
  const re = /(#[^\n]*|\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g;
  let out = "";
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(gap)) !== null) {
    if (m.index > last) {
      out += escapeHtml(gap.slice(last, m.index));
    }
    out += `<span class="hl-cmt">${escapeHtml(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  if (last < gap.length) {
    out += escapeHtml(gap.slice(last));
  }
  return out;
}

const DECL_TOKENS = new Set<TokenType>([
  TokenType.TAGHUK,
  TokenType.TETAP,
  TokenType.BUAT,
  TokenType.GHUPO,
  TokenType.WAGHIS,
  TokenType.MULA,
  TokenType.JENIS,
]);

const KW_TOKENS = new Set<TokenType>([
  TokenType.KALAU,
  TokenType.LAIN,
  TokenType.PILIH,
  TokenType.JIKOK,
  TokenType.BAWAAN,
  TokenType.SELAMO,
  TokenType.UNTOK,
  TokenType.DALAM,
  TokenType.BEGHANTI,
  TokenType.LANJUT,
  TokenType.BALEK,
  TokenType.CUBO,
  TokenType.TANGKAP,
  TokenType.SUDAHNYO,
  TokenType.CAMPAK,
  TokenType.MENGAPO,
  TokenType.KENAPO,
  TokenType.AMBIK,
  TokenType.DAGHI,
  TokenType.SEBAGAI,
  TokenType.BAGIKAN,
  TokenType.SERENTAK,
  TokenType.TUNGGU,
  TokenType.BAGHU,
  TokenType.DAN,
  TokenType.ATAU,
  TokenType.TAK,
]);

const CONST_TOKENS = new Set<TokenType>([
  TokenType.DIGHI,
  TokenType.INDUK,
  TokenType.BETOL,
  TokenType.SALAH,
  TokenType.KOSONG,
]);

const BUILTIN_TYPES = new Set([
  "Angko",
  "Teks",
  "Logika",
  "BetolSalah",
  "Kosong",
  "ApoAjo",
  "Senaghai",
  "Dafta",
  "Kamus",
  "Masalah",
  "Janji",
]);

const OP_TOKENS = new Set<TokenType>([
  TokenType.PLUS,
  TokenType.MINUS,
  TokenType.STAR,
  TokenType.STAR_STAR,
  TokenType.SLASH,
  TokenType.PERCENT,
  TokenType.EQ,
  TokenType.PLUS_EQ,
  TokenType.MINUS_EQ,
  TokenType.STAR_EQ,
  TokenType.SLASH_EQ,
  TokenType.PERCENT_EQ,
  TokenType.EQ_EQ,
  TokenType.BANG,
  TokenType.BANG_EQ,
  TokenType.LT,
  TokenType.LT_EQ,
  TokenType.GT,
  TokenType.GT_EQ,
  TokenType.AND_AND,
  TokenType.OR_OR,
  TokenType.QUESTION,
  TokenType.QUESTION_QUESTION,
  TokenType.QUESTION_DOT,
  TokenType.PIPE_GT,
  TokenType.PIPE,
  TokenType.ARROW,
  TokenType.FAT_ARROW,
  TokenType.DOT_DOT,
  TokenType.DOT_DOT_EQ,
]);

export function sorotSintaks(source: string): string {
  const { tokens } = new Lexer(source, "arena.grd").tokenize();
  let out = "";
  let cursor = 0;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.type === TokenType.EOF) break;
    if (tok.offset < cursor) continue;

    if (tok.offset > cursor) {
      out += highlightGap(source.slice(cursor, tok.offset));
    }

    const raw = source.slice(tok.offset, tok.offset + tok.length);
    const escaped = escapeHtml(raw);
    let cls = "";

    if (DECL_TOKENS.has(tok.type)) {
      cls = "hl-decl";
    } else if (KW_TOKENS.has(tok.type)) {
      cls = "hl-kw";
    } else if (CONST_TOKENS.has(tok.type)) {
      cls = "hl-const";
    } else if (tok.type === TokenType.NUMBER) {
      cls = "hl-num";
    } else if (
      tok.type === TokenType.STRING ||
      tok.type === TokenType.TEMPLATE_SIMPLE ||
      tok.type === TokenType.TEMPLATE_HEAD ||
      tok.type === TokenType.TEMPLATE_MIDDLE ||
      tok.type === TokenType.TEMPLATE_TAIL
    ) {
      cls = "hl-str";
    } else if (tok.type === TokenType.IDENTIFIER) {
      const next = tokens[i + 1];
      if (BUILTIN_TYPES.has(tok.lexeme)) {
        cls = "hl-type";
      } else if (next && next.type === TokenType.LPAREN) {
        cls = "hl-fn";
      }
    } else if (OP_TOKENS.has(tok.type)) {
      cls = "hl-op";
    }

    out += cls ? `<span class="${cls}">${escaped}</span>` : escaped;
    cursor = tok.offset + tok.length;
  }

  if (cursor < source.length) {
    out += highlightGap(source.slice(cursor));
  }
  return out;
}

export function inspeksiKompilator(source: string): {
  tokenCount: number;
  tokensPreview: string;
  astJson: string;
  formattedDiagnostics: string[];
} {
  const lex = new Lexer(source, "arena.grd").tokenize();
  const nonEof = lex.tokens.filter((t) => t.type !== TokenType.EOF);
  const tokensPreview = nonEof
    .slice(0, 120)
    .map((t) => `${String(`${t.line}:${t.column}`).padEnd(7)} ${t.type.padEnd(16)} ${JSON.stringify(t.lexeme)}`)
    .join("\n");

  if (lex.diagnostics.length > 0) {
    return {
      tokenCount: nonEof.length,
      tokensPreview,
      astJson: "(Perbaiki galat leksikal untuk melihat AST)",
      formattedDiagnostics: lex.diagnostics.map((d) => formatDiagnostic(d, source)),
    };
  }

  const parse = new Parser(lex.tokens, "arena.grd").parse();
  return {
    tokenCount: nonEof.length,
    tokensPreview,
    astJson: JSON.stringify(parse.program, null, 2),
    formattedDiagnostics: parse.diagnostics.map((d) => formatDiagnostic(d, source)),
  };
}
