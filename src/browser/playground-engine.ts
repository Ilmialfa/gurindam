import { TypeChecker } from "../core/checker.js";
import { getPortableModule, RuntimeIO, TestCaseResult } from "../core/core-stdlib.js";
import { Diagnostic, ERROR_CATALOG, formatDiagnostic } from "../core/diagnostics.js";
import { formatProgram } from "../core/formatter.js";
import { Interpreter, ModuleLoader } from "../core/interpreter.js";
import { Lexer } from "../core/lexer.js";
import { Parser } from "../core/parser.js";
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
