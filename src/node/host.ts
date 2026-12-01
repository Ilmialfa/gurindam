import fs from "node:fs";
import path from "node:path";
import { TypeChecker } from "../core/checker.js";
import { RuntimeIO, TestCaseResult } from "../core/core-stdlib.js";
import { Diagnostic, formatDiagnostic } from "../core/diagnostics.js";
import { formatProgram } from "../core/formatter.js";
import { Interpreter } from "../core/interpreter.js";
import { Lexer } from "../core/lexer.js";
import { Parser } from "../core/parser.js";
import { Transpiler } from "../core/transpiler.js";
import { GurindamError, GurindamValue } from "../core/values.js";
import { NodeModuleLoader } from "./module-loader.js";

export interface RunResult {
  ok: boolean;
  value?: GurindamValue;
  diagnostics: Diagnostic[];
  output: string[];
  testResults: TestCaseResult[];
  runtimeError?: GurindamError;
}

export async function loadStdlibModule(specifier: string, scriptArgs: string[] = []): Promise<Record<string, GurindamValue>> {
  const loader = new NodeModuleLoader({ print: (t) => console.log(t) }, scriptArgs);
  return await loader.loadModule(specifier);
}

export function checkSource(source: string, file?: string): { diagnostics: Diagnostic[]; formatted?: string } {
  const lex = new Lexer(source, file).tokenize();
  if (lex.diagnostics.length > 0) {
    return { diagnostics: lex.diagnostics };
  }
  const parse = new Parser(lex.tokens, file).parse();
  if (parse.diagnostics.length > 0) {
    return { diagnostics: parse.diagnostics };
  }
  const typeDiags = new TypeChecker(file).check(parse.program);
  return {
    diagnostics: typeDiags,
    formatted: formatProgram(parse.program),
  };
}

export function transpileSource(source: string, file?: string, runtimeModuleUrl?: string): { code?: string; diagnostics: Diagnostic[] } {
  const lex = new Lexer(source, file).tokenize();
  if (lex.diagnostics.length > 0) return { diagnostics: lex.diagnostics };
  const parse = new Parser(lex.tokens, file).parse();
  if (parse.diagnostics.length > 0) return { diagnostics: parse.diagnostics };
  const typeDiags = new TypeChecker(file).check(parse.program);
  if (typeDiags.length > 0) return { diagnostics: typeDiags };

  const transpiler = new Transpiler({ runtimeModuleUrl });
  return { code: transpiler.transpile(parse.program), diagnostics: [] };
}

export async function runSource(
  source: string,
  options: {
    file?: string;
    scriptArgs?: string[];
    captureOutput?: boolean;
    collectTests?: boolean;
    skipTypeCheck?: boolean;
  } = {}
): Promise<RunResult> {
  const output: string[] = [];
  const testResults: TestCaseResult[] = [];
  const io: RuntimeIO = {
    print: options.captureOutput ? (t) => output.push(t) : (t) => console.log(t),
    testResults: options.collectTests ? testResults : undefined,
  };

  const lex = new Lexer(source, options.file).tokenize();
  if (lex.diagnostics.length > 0) {
    return { ok: false, diagnostics: lex.diagnostics, output, testResults };
  }
  const parse = new Parser(lex.tokens, options.file).parse();
  if (parse.diagnostics.length > 0) {
    return { ok: false, diagnostics: parse.diagnostics, output, testResults };
  }
  if (!options.skipTypeCheck) {
    const typeDiags = new TypeChecker(options.file).check(parse.program);
    if (typeDiags.length > 0) {
      return { ok: false, diagnostics: typeDiags, output, testResults };
    }
  }

  const loader = new NodeModuleLoader(io, options.scriptArgs ?? []);
  const interpreter = new Interpreter({ io, moduleLoader: loader, file: options.file });

  try {
    const value = await interpreter.run(parse.program);
    return { ok: true, value, diagnostics: [], output, testResults };
  } catch (err) {
    const gErr =
      err instanceof GurindamError
        ? err
        : new GurindamError(err instanceof Error ? err.message : String(err), "Masalah runtime");
    return { ok: false, diagnostics: [], output, testResults, runtimeError: gErr };
  }
}

export async function runFile(filePath: string, scriptArgs: string[] = [], captureOutput = false): Promise<RunResult> {
  const abs = path.resolve(filePath);
  const source = fs.readFileSync(abs, "utf8");
  return await runSource(source, { file: abs, scriptArgs, captureOutput });
}

export function formatDiagnosticsText(diagnostics: Diagnostic[], source?: string): string {
  return diagnostics.map((d) => formatDiagnostic(d, source)).join("\n\n");
}
