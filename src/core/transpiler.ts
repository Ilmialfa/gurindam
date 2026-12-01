import {
  BlockStmt,
  ClassDeclStmt,
  Expr,
  Parameter,
  Program,
  Stmt,
} from "./ast.js";

export interface TranspileOptions {
  /** Import specifier or file URL for loading `gurindam:*` modules in compiled `.mjs` */
  runtimeModuleUrl?: string;
}

const RUNTIME_PREAMBLE = `
class __GrdMasalah extends Error {
  constructor(pesan, mengapo = "", baris = 0, kolom = 0, causeErr = null) {
    super(pesan);
    this.pesan = pesan;
    this.mengapo = mengapo;
    this.baris = baris;
    this.kolom = kolom;
    this.jenis = "Masalah";
    this.causeErr = causeErr;
  }
  jelaskan() {
    const out = ["Masalah: " + this.pesan];
    if (this.mengapo) out.push("Mengapo: " + this.mengapo);
    if (this.baris > 0) out.push("Di baris " + this.baris + ", kolom " + this.kolom);
    if (this.causeErr) out.push("Asal sebab: " + this.causeErr.pesan);
    return out.join("\\n");
  }
}

function __grdFmt(v) {
  if (v === null || v === undefined) return "kosong";
  if (typeof v === "boolean") return v ? "betol" : "salah";
  if (v instanceof __GrdMasalah) return v.jelaskan();
  if (v instanceof Error) return "Masalah: " + v.message;
  if (Array.isArray(v)) return "[" + v.map((x) => typeof x === "string" ? JSON.stringify(x) : __grdFmt(x)).join(", ") + "]";
  if (typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype) {
    return "{ " + Object.entries(v).map(([k, val]) => k + ": " + (typeof val === "string" ? JSON.stringify(val) : __grdFmt(val))).join(", ") + " }";
  }
  return String(v);
}

const cakap = (...args) => { console.log(args.map(__grdFmt).join(" ")); return null; };
const tengok = (...args) => { console.log(args.map((x) => typeof x === "string" ? JSON.stringify(x) : __grdFmt(x)).join(" ")); return args.length <= 1 ? (args[0] ?? null) : args; };
const kenapo = (v) => v instanceof __GrdMasalah ? v.jelaskan() : v instanceof Error ? "Masalah: " + v.message : "Nilai bertipe " + jenis_daghi(v) + ": " + __grdFmt(v);
const pastikan = (k, m = "Syarat pastikan tak terpenuhi.") => { if (!k) throw new __GrdMasalah("Pemeriksaan gagal", String(m)); return true; };
const jenis_daghi = (v) => {
  if (v === null || v === undefined) return "Kosong";
  if (typeof v === "number") return "Angko";
  if (typeof v === "string") return "Teks";
  if (typeof v === "boolean") return "Logika";
  if (Array.isArray(v)) return "Senaghai";
  if (typeof v === "function") return "Fungsi";
  if (v instanceof __GrdMasalah || v instanceof Error) return "Masalah";
  if (typeof v === "object" && v.constructor && v.constructor.name !== "Object") return v.constructor.name;
  return "Kamus";
};
const ke_angko = (v) => { const n = Number(v); if (Number.isNaN(n)) throw new __GrdMasalah("Tak biso ke Angko", String(v)); return n; };
const ke_teks = (v) => __grdFmt(v);
const ke_logika = (v) => Boolean(v);
const panjang = (v) => (typeof v === "string" || Array.isArray(v)) ? v.length : Object.keys(v).length;
const rentang = (a, b, s = a <= b ? 1 : -1) => {
  const out = [];
  if (s > 0) { for (let i = a; i < b; i += s) out.push(i); }
  else { for (let i = a; i > b; i += s) out.push(i); }
  return out;
};

const __grd = {
  add(a, b) { return (typeof a === "string" || typeof b === "string") ? __grdFmt(a) + __grdFmt(b) : a + b; },
  eq(a, b) {
    if (Object.is(a, b)) return true;
    if (a === null || b === null || typeof a !== typeof b) return false;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => __grd.eq(v, b[i]));
    if (typeof a === "object" && Object.getPrototypeOf(a) === Object.prototype && Object.getPrototypeOf(b) === Object.prototype) {
      const ka = Object.keys(a), kb = Object.keys(b);
      return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && __grd.eq(a[k], b[k]));
    }
    return false;
  },
  range(a, b, inc) {
    const out = [];
    if (a <= b) { const end = inc ? b : b - 1; for (let i = a; i <= end; i++) out.push(i); }
    else { const end = inc ? b : b + 1; for (let i = a; i >= end; i--) out.push(i); }
    return out;
  },
  iter(v) {
    if (Array.isArray(v) || typeof v === "string") return v;
    if (v && typeof v === "object") return Object.keys(v);
    return [];
  },
  iterKV(v) {
    if (Array.isArray(v)) return v.map((x, i) => [i, x]);
    if (v && typeof v === "object") return Object.entries(v);
    return [];
  },
  throwCausal(v, m, line, col) {
    if (v instanceof __GrdMasalah) {
      if (m !== undefined) throw new __GrdMasalah(v.pesan, __grdFmt(m), line, col, v);
      throw v;
    }
    throw new __GrdMasalah(__grdFmt(v), m !== undefined ? __grdFmt(m) : "", line, col);
  },
  get(obj, prop, optional) {
    if (obj === null || obj === undefined) {
      if (optional) return null;
      throw new __GrdMasalah("Tak biso membaca properti '" + prop + "' daghi kosong.");
    }
    if (prop === "panjang" && (typeof obj === "string" || Array.isArray(obj) || (typeof obj === "object" && Object.getPrototypeOf(obj) === Object.prototype))) {
      return (typeof obj === "string" || Array.isArray(obj)) ? obj.length : Object.keys(obj).length;
    }
    if (typeof obj === "string") {
      const m = {
        besa: () => obj.toUpperCase(),
        kecik: () => obj.toLowerCase(),
        rapikan: () => obj.trim(),
        belah: (s) => obj.split(String(s ?? "")),
        ganti: (a, b) => obj.split(String(a ?? "")).join(String(b ?? "")),
        potong: (a, b) => obj.slice(a, b),
        ado: (s) => obj.includes(String(s ?? "")),
        mulo_dengan: (s) => obj.startsWith(String(s ?? "")),
        akhir_dengan: (s) => obj.endsWith(String(s ?? "")),
        ulang: (n) => obj.repeat(Math.max(0, n)),
        indeks: (s) => obj.indexOf(String(s ?? "")),
      };
      if (prop in m) return m[prop];
    }
    if (Array.isArray(obj)) {
      const m = {
        tambah: (...x) => obj.push(...x),
        ambik_ujung: () => obj.length ? obj.pop() : null,
        tambah_depan: (...x) => obj.unshift(...x),
        ambik_depan: () => obj.length ? obj.shift() : null,
        ado: (x) => obj.includes(x),
        gabung: (s = ",") => obj.map(__grdFmt).join(s),
        balikkan: () => [...obj].reverse(),
        iris: (a, b) => obj.slice(a, b),
        ratakan: () => obj.flat(1),
        petakan: (fn) => obj.map(fn),
        saring: (fn) => obj.filter(fn),
        lipat: (fn, init) => init !== undefined ? obj.reduce(fn, init) : obj.reduce(fn),
        cari: (fn) => obj.find(fn) ?? null,
        setiap: (fn) => { obj.forEach(fn); return null; },
        ado_yang: (fn) => obj.some(fn),
        semuo: (fn) => obj.every(fn),
        urutkan: (fn) => fn ? [...obj].sort(fn) : [...obj].sort((a, b) => (typeof a === "number" && typeof b === "number") ? a - b : String(a).localeCompare(String(b))),
      };
      if (prop in m) return m[prop];
    }
    if (typeof obj === "object" && Object.getPrototypeOf(obj) === Object.prototype && !(prop in obj)) {
      const m = {
        kunci: () => Object.keys(obj),
        isi: () => Object.values(obj),
        pasangan: () => Object.entries(obj),
        ado: (k) => Object.prototype.hasOwnProperty.call(obj, String(k)),
        ambik: (k, d = null) => Object.prototype.hasOwnProperty.call(obj, String(k)) ? obj[String(k)] : d,
        buang: (k) => delete obj[String(k)],
        gabung: (o) => ({ ...obj, ...(o || {}) }),
      };
      if (prop in m) return m[prop];
    }
    const val = obj[prop];
    return typeof val === "function" ? val.bind(obj) : (val === undefined ? null : val);
  }
};
`.trim();

export class Transpiler {
  private readonly options: TranspileOptions;
  private hasTopLevelAwait = false;
  private importDecls: string[] = [];

  constructor(options: TranspileOptions = {}) {
    this.options = options;
  }

  transpile(program: Program): string {
    this.hasTopLevelAwait = false;
    this.importDecls = [];
    const bodyLines = program.body.map((s) => this.emitStmt(s, 0)).filter(Boolean);
    const usesGurindamImports = this.importDecls.some((d) => d.includes("__grdImport("));

    const header: string[] = [
      "// Dihasilkan oleh Kompilator Gurindam v1.0.0 (Melayu Siak -> ES2024)",
      RUNTIME_PREAMBLE,
    ];

    if (usesGurindamImports) {
      const modUrl = this.options.runtimeModuleUrl ?? "gurindam";
      header.push(`import { loadStdlibModule as __grdStdlib } from ${JSON.stringify(modUrl)};`);
      header.push(`const __grdImport = async (spec) => await __grdStdlib(spec);`);
    }

    if (this.importDecls.length > 0) {
      header.push(...this.importDecls);
    }

    return [...header, "", ...bodyLines].join("\n") + "\n";
  }

  private pad(indent: number): string {
    return "  ".repeat(indent);
  }

  private emitParams(params: Parameter[]): string {
    return params
      .map((p) => (p.defaultValue ? `${p.name} = ${this.emitExpr(p.defaultValue)}` : p.name))
      .join(", ");
  }

  private emitBlock(block: BlockStmt, indent: number): string {
    if (block.statements.length === 0) return "{}";
    const lines = block.statements.map((s) => this.emitStmt(s, indent + 1)).filter(Boolean);
    return `{\n${lines.join("\n")}\n${this.pad(indent)}}`;
  }

  private emitStmt(stmt: Stmt, indent: number): string {
    const p = this.pad(indent);
    switch (stmt.kind) {
      case "Import": {
        let src = stmt.source;
        if (src.startsWith("gurindam:")) {
          const tmp = `__mod_${this.importDecls.length}`;
          this.importDecls.push(`const ${tmp} = await __grdImport(${JSON.stringify(src)});`);
          if (stmt.namespaceAlias) {
            this.importDecls.push(`const ${stmt.namespaceAlias} = ${tmp};`);
          }
          if (stmt.specifiers.length > 0) {
            const binds = stmt.specifiers.map((s) => (s.imported === s.local ? s.imported : `${s.imported}: ${s.local}`)).join(", ");
            this.importDecls.push(`const { ${binds} } = ${tmp};`);
          }
          return "";
        }
        if (src.startsWith("npm:")) src = src.slice(4);
        if (src.endsWith(".grd")) src = src.replace(/\.grd$/, ".mjs");
        if (stmt.namespaceAlias) {
          this.importDecls.push(`import * as ${stmt.namespaceAlias} from ${JSON.stringify(src)};`);
        }
        if (stmt.specifiers.length > 0) {
          const binds = stmt.specifiers.map((s) => (s.imported === s.local ? s.imported : `${s.imported} as ${s.local}`)).join(", ");
          this.importDecls.push(`import { ${binds} } from ${JSON.stringify(src)};`);
        }
        return "";
      }

      case "Export":
        return `${p}export ${this.emitStmt(stmt.declaration, 0)}`;

      case "TypeAlias":
        return "";

      case "VarDecl": {
        const kw = stmt.mutable ? "let" : "const";
        const init = stmt.initializer ? ` = ${this.emitExpr(stmt.initializer)}` : " = null";
        return `${p}${kw} ${stmt.name}${init};`;
      }

      case "FuncDecl": {
        const asyncKw = stmt.isAsync ? "async " : "";
        return `${p}${asyncKw}function ${stmt.name}(${this.emitParams(stmt.params)}) ${this.emitBlock(stmt.body, indent)}`;
      }

      case "ClassDecl":
        return this.emitClass(stmt, indent);

      case "Block":
        return `${p}${this.emitBlock(stmt, indent)}`;

      case "If": {
        let out = `${p}if (${this.emitExpr(stmt.condition)}) ${this.emitBlock(stmt.consequent, indent)}`;
        if (stmt.alternate) {
          if (stmt.alternate.kind === "If") {
            out += ` else ${this.emitStmt(stmt.alternate, indent).trimStart()}`;
          } else {
            out += ` else ${this.emitBlock(stmt.alternate, indent)}`;
          }
        }
        return out;
      }

      case "Switch": {
        const discVar = "__pilihVal";
        const parts: string[] = [];
        parts.push(`${p}{`);
        parts.push(`${this.pad(indent + 1)}const ${discVar} = ${this.emitExpr(stmt.discriminant)};`);
        stmt.cases.forEach((c, idx) => {
          const cond = c.values.map((v) => `__grd.eq(${discVar}, ${this.emitExpr(v)})`).join(" || ");
          const kw = idx === 0 ? "if" : "else if";
          parts.push(`${this.pad(indent + 1)}${kw} (${cond}) ${this.emitBlock(c.body, indent + 1)}`);
        });
        if (stmt.defaultCase) {
          const kw = stmt.cases.length > 0 ? "else " : "";
          parts.push(`${this.pad(indent + 1)}${kw}${this.emitBlock(stmt.defaultCase, indent + 1)}`);
        }
        parts.push(`${p}}`);
        return parts.join("\n");
      }

      case "While":
        return `${p}while (${this.emitExpr(stmt.condition)}) ${this.emitBlock(stmt.body, indent)}`;

      case "ForIn": {
        if (stmt.valueVar) {
          return `${p}for (const [${stmt.keyVar}, ${stmt.valueVar}] of __grd.iterKV(${this.emitExpr(stmt.iterable)})) ${this.emitBlock(stmt.body, indent)}`;
        }
        return `${p}for (const ${stmt.keyVar} of __grd.iter(${this.emitExpr(stmt.iterable)})) ${this.emitBlock(stmt.body, indent)}`;
      }

      case "Return":
        return stmt.value ? `${p}return ${this.emitExpr(stmt.value)};` : `${p}return null;`;

      case "Break":
        return `${p}break;`;

      case "Continue":
        return `${p}continue;`;

      case "Try": {
        let out = `${p}try ${this.emitBlock(stmt.tryBlock, indent)}`;
        if (stmt.catchBlock) {
          const param = stmt.catchParam ? ` (${stmt.catchParam})` : "";
          out += ` catch${param} ${this.emitBlock(stmt.catchBlock, indent)}`;
        }
        if (stmt.finallyBlock) {
          out += ` finally ${this.emitBlock(stmt.finallyBlock, indent)}`;
        }
        return out;
      }

      case "Throw": {
        const reasonArg = stmt.mengapo ? this.emitExpr(stmt.mengapo) : "undefined";
        return `${p}__grd.throwCausal(${this.emitExpr(stmt.value)}, ${reasonArg}, ${stmt.span.line}, ${stmt.span.column});`;
      }

      case "ExprStmt":
        return `${p}${this.emitExpr(stmt.expression)};`;
    }
  }

  private emitClass(stmt: ClassDeclStmt, indent: number): string {
    const p = this.pad(indent);
    const ext = stmt.superClass ? ` extends ${stmt.superClass}` : "";
    const lines: string[] = [];

    // Constructor
    if (stmt.constructorDecl) {
      const ctorBodyStmts = stmt.constructorDecl.body.statements;
      const ctorInnerLines: string[] = [];
      // If subclass & constructor doesn't start with super() call, call super() if no explicit induk.mula
      const hasSuperMula = JSON.stringify(stmt.constructorDecl.body).includes('"kind":"Super"') &&
        JSON.stringify(stmt.constructorDecl.body).includes('"property":"mula"');
      if (stmt.superClass && !hasSuperMula) {
        ctorInnerLines.push(`${this.pad(indent + 2)}super();`);
      }
      for (const f of stmt.fields) {
        const init = f.initializer ? this.emitExpr(f.initializer) : "null";
        if (stmt.superClass && !hasSuperMula) {
          ctorInnerLines.push(`${this.pad(indent + 2)}this.${f.name} = ${init};`);
        }
      }
      for (const s of ctorBodyStmts) {
        ctorInnerLines.push(this.emitStmt(s, indent + 2));
        if (s.kind === "ExprStmt" && s.expression.kind === "Call" && s.expression.callee.kind === "Member" && s.expression.callee.object.kind === "Super" && s.expression.callee.property === "mula") {
          for (const f of stmt.fields) {
            const init = f.initializer ? this.emitExpr(f.initializer) : "null";
            ctorInnerLines.push(`${this.pad(indent + 2)}this.${f.name} = ${init};`);
          }
        }
      }
      if (!stmt.superClass) {
        const fieldInits = stmt.fields.map((f) => `${this.pad(indent + 2)}this.${f.name} = ${f.initializer ? this.emitExpr(f.initializer) : "null"};`);
        lines.push(`${this.pad(indent + 1)}constructor(${this.emitParams(stmt.constructorDecl.params)}) {\n${[...fieldInits, ...ctorInnerLines].join("\n")}\n${this.pad(indent + 1)}}`);
      } else {
        lines.push(`${this.pad(indent + 1)}constructor(${this.emitParams(stmt.constructorDecl.params)}) {\n${ctorInnerLines.join("\n")}\n${this.pad(indent + 1)}}`);
      }
    } else if (stmt.fields.length > 0) {
      const fieldInits = stmt.fields.map((f) => `${this.pad(indent + 2)}this.${f.name} = ${f.initializer ? this.emitExpr(f.initializer) : "null"};`);
      const superLine = stmt.superClass ? [`${this.pad(indent + 2)}super(...arguments);`] : [];
      lines.push(`${this.pad(indent + 1)}constructor() {\n${[...superLine, ...fieldInits].join("\n")}\n${this.pad(indent + 1)}}`);
    }

    for (const m of stmt.methods) {
      const asyncKw = m.isAsync ? "async " : "";
      lines.push(`${this.pad(indent + 1)}${asyncKw}${m.name}(${this.emitParams(m.params)}) ${this.emitBlock(m.body, indent + 1)}`);
    }

    return `${p}class ${stmt.name}${ext} {\n${lines.join("\n")}\n${p}}`;
  }

  private emitExpr(expr: Expr): string {
    switch (expr.kind) {
      case "Literal":
        if (expr.rawType === "Kosong") return "null";
        if (expr.rawType === "Logika") return expr.value ? "true" : "false";
        if (expr.rawType === "Teks") return JSON.stringify(expr.value);
        return String(expr.value);

      case "Identifier":
        return expr.name;

      case "This":
        return "this";

      case "Super":
        return "super";

      case "Template": {
        let out = "`";
        for (let i = 0; i < expr.quasis.length; i++) {
          out += expr.quasis[i].replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
          if (i < expr.expressions.length) {
            out += `\${__grdFmt(${this.emitExpr(expr.expressions[i])})}`;
          }
        }
        return out + "`";
      }

      case "Array":
        return `[${expr.elements.map((e) => this.emitExpr(e)).join(", ")}]`;

      case "Map": {
        if (expr.entries.length === 0) return "{}";
        const items = expr.entries.map((e) => {
          if (e.computedKey) return `[${this.emitExpr(e.computedKey)}]: ${this.emitExpr(e.value)}`;
          return `${JSON.stringify(e.key)}: ${this.emitExpr(e.value)}`;
        });
        return `({ ${items.join(", ")} })`;
      }

      case "Unary": {
        if (expr.operator === "tak" || expr.operator === "!") return `(!(${this.emitExpr(expr.operand)}))`;
        if (expr.operator === "tunggu") {
          this.hasTopLevelAwait = true;
          return `(await (${this.emitExpr(expr.operand)}))`;
        }
        if (expr.operator === "kenapo") return `kenapo(${this.emitExpr(expr.operand)})`;
        return `(-(${this.emitExpr(expr.operand)}))`;
      }

      case "Binary": {
        const l = this.emitExpr(expr.left);
        const r = this.emitExpr(expr.right);
        if (expr.operator === "+") return `__grd.add(${l}, ${r})`;
        if (expr.operator === "==") return `__grd.eq(${l}, ${r})`;
        if (expr.operator === "!=") return `(!__grd.eq(${l}, ${r}))`;
        return `(${l} ${expr.operator} ${r})`;
      }

      case "Logical": {
        const op = expr.operator === "dan" ? "&&" : "||";
        return `(${this.emitExpr(expr.left)} ${op} ${this.emitExpr(expr.right)})`;
      }

      case "Assign": {
        const rhs = this.emitExpr(expr.value);
        if (expr.target.kind === "Identifier") {
          return `(${expr.target.name} ${expr.operator} ${rhs})`;
        }
        if (expr.target.kind === "Member") {
          return `(${this.emitExpr(expr.target.object)}.${expr.target.property} ${expr.operator} ${rhs})`;
        }
        return `(${this.emitExpr(expr.target.object)}[${this.emitExpr(expr.target.index)}] ${expr.operator} ${rhs})`;
      }

      case "Call": {
        if (expr.callee.kind === "Member" && expr.callee.object.kind === "Super") {
          if (expr.callee.property === "mula") {
            return `super(${expr.args.map((a) => this.emitExpr(a)).join(", ")})`;
          }
          return `super.${expr.callee.property}(${expr.args.map((a) => this.emitExpr(a)).join(", ")})`;
        }
        return `${this.emitExpr(expr.callee)}(${expr.args.map((a) => this.emitExpr(a)).join(", ")})`;
      }

      case "New":
        return `new ${expr.className}(${expr.args.map((a) => this.emitExpr(a)).join(", ")})`;

      case "Member": {
        if (expr.object.kind === "Super") {
          return `super.${expr.property}`;
        }
        return `__grd.get(${this.emitExpr(expr.object)}, ${JSON.stringify(expr.property)}, ${expr.optional})`;
      }

      case "Index":
        return `(${this.emitExpr(expr.object)}[${this.emitExpr(expr.index)}] ?? null)`;

      case "Range":
        return `__grd.range(${this.emitExpr(expr.start)}, ${this.emitExpr(expr.end)}, ${expr.inclusive})`;

      case "Pipe": {
        const left = this.emitExpr(expr.left);
        if (expr.right.kind === "Call") {
          const fn = this.emitExpr(expr.right.callee);
          const args = expr.right.args.map((a) => this.emitExpr(a));
          return `${fn}(${[left, ...args].join(", ")})`;
        }
        return `(${this.emitExpr(expr.right)})(${left})`;
      }

      case "Lambda": {
        const asyncKw = expr.isAsync ? "async " : "";
        const body = expr.body.kind === "Block" ? this.emitBlock(expr.body, 0) : `(${this.emitExpr(expr.body)})`;
        return `(${asyncKw}(${this.emitParams(expr.params)}) => ${body})`;
      }
    }
  }
}
