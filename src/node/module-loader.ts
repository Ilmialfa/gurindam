import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { TypeChecker } from "../core/checker.js";
import { getPortableModule, RuntimeIO } from "../core/core-stdlib.js";
import { formatDiagnostic } from "../core/diagnostics.js";
import { Interpreter, ModuleLoader } from "../core/interpreter.js";
import { Lexer } from "../core/lexer.js";
import { Parser } from "../core/parser.js";
import { GurindamError, GurindamValue } from "../core/values.js";
import { createBasisdataModule } from "./basisdata.js";
import { createBerkasModule } from "./berkas.js";
import { createKriptoModule } from "./kripto.js";
import { createSistemModule } from "./sistem.js";
import { createWebModule } from "./web.js";

export class NodeModuleLoader implements ModuleLoader {
  private readonly cache = new Map<string, Record<string, GurindamValue>>();

  constructor(
    private readonly io: RuntimeIO,
    private readonly scriptArgs: string[] = []
  ) {}

  async loadModule(specifier: string, fromFile?: string): Promise<Record<string, GurindamValue>> {
    if (specifier.startsWith("gurindam:")) {
      const cached = this.cache.get(specifier);
      if (cached) return cached;

      const portable = getPortableModule(specifier, this.io);
      if (portable) {
        this.cache.set(specifier, portable);
        return portable;
      }

      let mod: Record<string, GurindamValue> | undefined;
      switch (specifier) {
        case "gurindam:web":
          mod = createWebModule();
          break;
        case "gurindam:basisdata":
          mod = createBasisdataModule();
          break;
        case "gurindam:berkas":
          mod = createBerkasModule();
          break;
        case "gurindam:kripto":
          mod = createKriptoModule();
          break;
        case "gurindam:sistem":
          mod = createSistemModule(this.scriptArgs);
          break;
      }
      if (mod) {
        this.cache.set(specifier, mod);
        return mod;
      }
      throw new GurindamError(
        `Modul baku '${specifier}' tak dikenali.`,
        "Modul baku yang ado: matematika, json, waktu, uji, web, basisdata, berkas, kripto, sistem."
      );
    }

    if (specifier.startsWith("node:") || specifier.startsWith("npm:")) {
      const target = specifier.startsWith("npm:") ? specifier.slice(4) : specifier;
      try {
        const imported = (await import(target)) as Record<string, unknown>;
        return imported as Record<string, GurindamValue>;
      } catch (err) {
        throw new GurindamError(
          `Gagal memuat modul '${specifier}'.`,
          err instanceof Error ? err.message : String(err)
        );
      }
    }

    // Local .grd or .js/.mjs file
    const baseDir = fromFile ? path.dirname(path.resolve(fromFile)) : process.cwd();
    let resolved = path.resolve(baseDir, specifier);
    if (!fs.existsSync(resolved) && fs.existsSync(resolved + ".grd")) {
      resolved += ".grd";
    }
    if (!fs.existsSync(resolved)) {
      throw new GurindamError(
        `Berkas modul '${specifier}' tak ditemui.`,
        `Dicari di: ${resolved}`
      );
    }

    if (resolved.endsWith(".js") || resolved.endsWith(".mjs")) {
      const imported = (await import(pathToFileURL(resolved).href)) as Record<string, unknown>;
      return imported as Record<string, GurindamValue>;
    }

    const cachedFile = this.cache.get(resolved);
    if (cachedFile) return cachedFile;

    const source = fs.readFileSync(resolved, "utf8");
    const lex = new Lexer(source, resolved).tokenize();
    if (lex.diagnostics.length > 0) {
      throw new GurindamError("Gagal membaca modul .grd", lex.diagnostics.map((d) => formatDiagnostic(d, source)).join("\n"));
    }
    const parse = new Parser(lex.tokens, resolved).parse();
    if (parse.diagnostics.length > 0) {
      throw new GurindamError("Gagal mengurai modul .grd", parse.diagnostics.map((d) => formatDiagnostic(d, source)).join("\n"));
    }
    const typeDiags = new TypeChecker(resolved).check(parse.program);
    if (typeDiags.length > 0) {
      throw new GurindamError("Pemeriksaan tipe modul gagal", typeDiags.map((d) => formatDiagnostic(d, source)).join("\n"));
    }

    const subInterpreter = new Interpreter({ io: this.io, moduleLoader: this, file: resolved });
    await subInterpreter.run(parse.program);
    this.cache.set(resolved, subInterpreter.exports);
    return subInterpreter.exports;
  }
}
