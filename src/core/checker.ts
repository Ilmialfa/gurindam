import {
  BlockStmt,
  ClassDeclStmt,
  Expr,
  FuncDeclStmt,
  Program,
  Stmt,
  TypeNode,
} from "./ast.js";
import { Diagnostic, suggestClosest } from "./diagnostics.js";
import { SourceSpan } from "./tokens.js";

export type GurindamType =
  | { kind: "any" }
  | { kind: "number" }
  | { kind: "string" }
  | { kind: "boolean" }
  | { kind: "null" }
  | { kind: "array"; elem: GurindamType }
  | { kind: "map"; key: GurindamType; value: GurindamType }
  | { kind: "object"; fields: Map<string, { optional: boolean; type: GurindamType }> }
  | { kind: "class"; name: string; superClass?: string; fields: Map<string, { mutable: boolean; type: GurindamType }>; methods: Map<string, FuncType> }
  | { kind: "union"; members: GurindamType[] }
  | FuncType;

export interface FuncType {
  kind: "func";
  params: { name: string; optional: boolean; type: GurindamType }[];
  returnType: GurindamType;
  isAsync: boolean;
}

const T_ANY: GurindamType = { kind: "any" };
const T_NUM: GurindamType = { kind: "number" };
const T_STR: GurindamType = { kind: "string" };
const T_BOOL: GurindamType = { kind: "boolean" };
const T_NULL: GurindamType = { kind: "null" };

interface SymbolEntry {
  name: string;
  mutable: boolean;
  type: GurindamType;
}

class TypeScope {
  private readonly symbols = new Map<string, SymbolEntry>();
  constructor(readonly parent?: TypeScope) {}

  define(entry: SymbolEntry): boolean {
    if (this.symbols.has(entry.name)) return false;
    this.symbols.set(entry.name, entry);
    return true;
  }

  set(entry: SymbolEntry): void {
    this.symbols.set(entry.name, entry);
  }

  lookup(name: string): SymbolEntry | undefined {
    const found = this.symbols.get(name);
    if (found) return found;
    return this.parent?.lookup(name);
  }

  allNames(): string[] {
    const names = new Set<string>(this.symbols.keys());
    if (this.parent) {
      for (const n of this.parent.allNames()) names.add(n);
    }
    return [...names];
  }
}

export class TypeChecker {
  private readonly diagnostics: Diagnostic[] = [];
  private readonly file?: string;
  private readonly typeAliases = new Map<string, GurindamType>();
  private readonly classes = new Map<string, Extract<GurindamType, { kind: "class" }>>();
  private loopDepth = 0;
  private currentReturnTypes: (GurindamType | undefined)[] = [];
  private currentClassStack: Extract<GurindamType, { kind: "class" }>[] = [];

  constructor(file?: string) {
    this.file = file;
  }

  check(program: Program): Diagnostic[] {
    const root = new TypeScope();
    this.seedBuiltins(root);

    // Pass 1: register top-level type aliases, classes, functions so mutual references work
    for (const stmt of program.body) {
      const target = stmt.kind === "Export" ? stmt.declaration : stmt;
      if (target.kind === "TypeAlias") {
        this.typeAliases.set(target.name, T_ANY);
      } else if (target.kind === "ClassDecl") {
        const clsType: Extract<GurindamType, { kind: "class" }> = {
          kind: "class",
          name: target.name,
          superClass: target.superClass,
          fields: new Map(),
          methods: new Map(),
        };
        this.classes.set(target.name, clsType);
        root.set({ name: target.name, mutable: false, type: T_ANY });
      }
    }

    for (const stmt of program.body) {
      const target = stmt.kind === "Export" ? stmt.declaration : stmt;
      if (target.kind === "TypeAlias") {
        this.typeAliases.set(target.name, this.resolveTypeNode(target.typeNode));
      }
    }

    for (const stmt of program.body) {
      const target = stmt.kind === "Export" ? stmt.declaration : stmt;
      if (target.kind === "ClassDecl") {
        this.populateClassSignature(target);
      } else if (target.kind === "FuncDecl") {
        root.set({ name: target.name, mutable: false, type: this.resolveFuncSignature(target) });
      }
    }

    // Pass 2: check statements in order
    for (const stmt of program.body) {
      this.checkStmt(stmt, root, true);
    }

    return this.diagnostics;
  }

  private seedBuiltins(scope: TypeScope): void {
    const fnAny = (params: { name: string; optional: boolean; type: GurindamType }[], returnType: GurindamType = T_ANY): FuncType => ({
      kind: "func",
      params,
      returnType,
      isAsync: false,
    });
    scope.set({ name: "cakap", mutable: false, type: T_ANY });
    scope.set({ name: "tengok", mutable: false, type: T_ANY });
    scope.set({ name: "kenapo", mutable: false, type: fnAny([{ name: "x", optional: false, type: T_ANY }], T_STR) });
    scope.set({ name: "pastikan", mutable: false, type: T_ANY });
    scope.set({ name: "jenis_daghi", mutable: false, type: fnAny([{ name: "x", optional: false, type: T_ANY }], T_STR) });
    scope.set({ name: "ke_angko", mutable: false, type: fnAny([{ name: "x", optional: false, type: T_ANY }], T_NUM) });
    scope.set({ name: "ke_teks", mutable: false, type: fnAny([{ name: "x", optional: false, type: T_ANY }], T_STR) });
    scope.set({ name: "ke_logika", mutable: false, type: fnAny([{ name: "x", optional: false, type: T_ANY }], T_BOOL) });
    scope.set({ name: "panjang", mutable: false, type: fnAny([{ name: "x", optional: false, type: T_ANY }], T_NUM) });
    scope.set({ name: "rentang", mutable: false, type: T_ANY });
    scope.set({ name: "ApoAjo", mutable: false, type: T_ANY });
  }

  private error(code: string, span: SourceSpan, message: string, saran?: string, mengapo?: string): void {
    this.diagnostics.push({
      code,
      severity: "galat",
      message,
      saran,
      mengapo,
      file: this.file,
      line: span.line,
      column: span.column,
      endLine: span.endLine,
      endColumn: span.endColumn,
    });
  }

  private resolveTypeNode(node: TypeNode): GurindamType {
    switch (node.kind) {
      case "NamedType": {
        switch (node.name) {
          case "Angko": return T_NUM;
          case "Teks": return T_STR;
          case "Logika":
          case "BetolSalah": return T_BOOL;
          case "Kosong": return T_NULL;
          case "ApoAjo": return T_ANY;
          case "Senaghai":
          case "Dafta": {
            const elem = node.typeArgs?.[0] ? this.resolveTypeNode(node.typeArgs[0]) : T_ANY;
            return { kind: "array", elem };
          }
          case "Kamus": {
            const k = node.typeArgs?.[0] ? this.resolveTypeNode(node.typeArgs[0]) : T_STR;
            const v = node.typeArgs?.[1] ? this.resolveTypeNode(node.typeArgs[1]) : T_ANY;
            return { kind: "map", key: k, value: v };
          }
          case "Janji":
            return T_ANY;
          default: {
            const alias = this.typeAliases.get(node.name);
            if (alias) return alias;
            const cls = this.classes.get(node.name);
            if (cls) return cls;
            this.error("GRD-E205", node.span, `Tipe '${node.name}' tak dikenali.`);
            return T_ANY;
          }
        }
      }
      case "NullableType":
        return { kind: "union", members: [this.resolveTypeNode(node.inner), T_NULL] };
      case "UnionType":
        return { kind: "union", members: node.members.map((m) => this.resolveTypeNode(m)) };
      case "FunctionType":
        return {
          kind: "func",
          params: node.params.map((p, idx) => ({ name: `p${idx}`, optional: false, type: this.resolveTypeNode(p) })),
          returnType: this.resolveTypeNode(node.returnType),
          isAsync: false,
        };
      case "ObjectType": {
        const fields = new Map<string, { optional: boolean; type: GurindamType }>();
        for (const f of node.fields) {
          fields.set(f.name, { optional: f.optional, type: this.resolveTypeNode(f.typeNode) });
        }
        return { kind: "object", fields };
      }
    }
  }

  private resolveFuncSignature(fn: FuncDeclStmt): FuncType {
    return {
      kind: "func",
      params: fn.params.map((p) => ({
        name: p.name,
        optional: p.defaultValue !== undefined,
        type: p.typeAnnotation ? this.resolveTypeNode(p.typeAnnotation) : T_ANY,
      })),
      returnType: fn.returnType ? this.resolveTypeNode(fn.returnType) : T_ANY,
      isAsync: fn.isAsync,
    };
  }

  private populateClassSignature(cls: ClassDeclStmt): void {
    const info = this.classes.get(cls.name);
    if (!info) return;
    if (cls.superClass && !this.classes.has(cls.superClass)) {
      this.error("GRD-E101", cls.span, `Ghupo induk '${cls.superClass}' tak ditemui.`);
    }
    for (const f of cls.fields) {
      info.fields.set(f.name, {
        mutable: f.mutable,
        type: f.typeAnnotation ? this.resolveTypeNode(f.typeAnnotation) : T_ANY,
      });
    }
    if (cls.constructorDecl) {
      info.methods.set("mula", {
        kind: "func",
        params: cls.constructorDecl.params.map((p) => ({
          name: p.name,
          optional: p.defaultValue !== undefined,
          type: p.typeAnnotation ? this.resolveTypeNode(p.typeAnnotation) : T_ANY,
        })),
        returnType: T_NULL,
        isAsync: false,
      });
    }
    for (const m of cls.methods) {
      info.methods.set(m.name, {
        kind: "func",
        params: m.params.map((p) => ({
          name: p.name,
          optional: p.defaultValue !== undefined,
          type: p.typeAnnotation ? this.resolveTypeNode(p.typeAnnotation) : T_ANY,
        })),
        returnType: m.returnType ? this.resolveTypeNode(m.returnType) : T_ANY,
        isAsync: m.isAsync,
      });
    }
  }

  private isAssignable(target: GurindamType, source: GurindamType): boolean {
    if (target.kind === "any" || source.kind === "any") return true;
    if (target.kind === "union") {
      return target.members.some((m) => this.isAssignable(m, source));
    }
    if (source.kind === "union") {
      return source.members.every((m) => this.isAssignable(target, m));
    }
    if (target.kind !== source.kind) return false;

    switch (target.kind) {
      case "number":
      case "string":
      case "boolean":
      case "null":
        return true;
      case "array":
        return this.isAssignable(target.elem, (source as Extract<GurindamType, { kind: "array" }>).elem);
      case "map": {
        const s = source as Extract<GurindamType, { kind: "map" }>;
        return this.isAssignable(target.key, s.key) && this.isAssignable(target.value, s.value);
      }
      case "class": {
        let cur: Extract<GurindamType, { kind: "class" }> | undefined = source as Extract<GurindamType, { kind: "class" }>;
        while (cur) {
          if (cur.name === target.name) return true;
          cur = cur.superClass ? this.classes.get(cur.superClass) : undefined;
        }
        return false;
      }
      case "object": {
        const s = source as Extract<GurindamType, { kind: "object" }>;
        for (const [k, f] of target.fields.entries()) {
          const sf = s.fields.get(k);
          if (!sf) {
            if (!f.optional) return false;
          } else if (!this.isAssignable(f.type, sf.type)) {
            return false;
          }
        }
        return true;
      }
      case "func":
        return true;
    }
  }

  private formatType(t: GurindamType): string {
    switch (t.kind) {
      case "any": return "ApoAjo";
      case "number": return "Angko";
      case "string": return "Teks";
      case "boolean": return "Logika";
      case "null": return "Kosong";
      case "array": return `Senaghai<${this.formatType(t.elem)}>`;
      case "map": return `Kamus<${this.formatType(t.key)}, ${this.formatType(t.value)}>`;
      case "class": return t.name;
      case "union": return t.members.map((m) => this.formatType(m)).join(" | ");
      case "object": return "{ ... }";
      case "func": return `(${t.params.map((p) => this.formatType(p.type)).join(", ")}) -> ${this.formatType(t.returnType)}`;
    }
  }

  private checkStmt(stmt: Stmt, scope: TypeScope, isTopLevel = false): void {
    switch (stmt.kind) {
      case "Import": {
        if (stmt.namespaceAlias) {
          scope.set({ name: stmt.namespaceAlias, mutable: false, type: T_ANY });
        }
        for (const spec of stmt.specifiers) {
          scope.set({ name: spec.local, mutable: false, type: T_ANY });
        }
        return;
      }
      case "Export":
        this.checkStmt(stmt.declaration, scope, isTopLevel);
        return;
      case "TypeAlias":
        return;
      case "VarDecl": {
        const initType = stmt.initializer ? this.checkExpr(stmt.initializer, scope) : T_NULL;
        const declared = stmt.typeAnnotation ? this.resolveTypeNode(stmt.typeAnnotation) : initType;
        if (stmt.typeAnnotation && stmt.initializer && !this.isAssignable(declared, initType)) {
          this.error(
            "GRD-E201",
            stmt.span,
            `Tak biso mengisi '${stmt.name}' bertipe ${this.formatType(declared)} dengan nilai bertipe ${this.formatType(initType)}.`
          );
        }
        if (!isTopLevel && !scope.define({ name: stmt.name, mutable: stmt.mutable, type: declared })) {
          this.error("GRD-E103", stmt.span, `Namo '${stmt.name}' sudah ado di cakupan ini.`);
        } else if (isTopLevel) {
          if (scope.lookup(stmt.name) && scope.allNames().includes(stmt.name)) {
            // Check only own scope duplicate at top level
          }
          scope.set({ name: stmt.name, mutable: stmt.mutable, type: declared });
        }
        return;
      }
      case "FuncDecl": {
        const sig = this.resolveFuncSignature(stmt);
        if (!isTopLevel) {
          scope.set({ name: stmt.name, mutable: false, type: sig });
        }
        const fnScope = new TypeScope(scope);
        for (const p of stmt.params) {
          const pt = p.typeAnnotation ? this.resolveTypeNode(p.typeAnnotation) : T_ANY;
          if (p.defaultValue) {
            const dt = this.checkExpr(p.defaultValue, fnScope);
            if (p.typeAnnotation && !this.isAssignable(pt, dt)) {
              this.error("GRD-E201", p.span, `Nilai bawaan parameter '${p.name}' tak cocok dengan tipe ${this.formatType(pt)}.`);
            }
          }
          fnScope.set({ name: p.name, mutable: true, type: pt });
        }
        this.currentReturnTypes.push(stmt.returnType ? this.resolveTypeNode(stmt.returnType) : undefined);
        this.checkBlock(stmt.body, fnScope, false);
        this.currentReturnTypes.pop();
        return;
      }
      case "ClassDecl": {
        const clsInfo = this.classes.get(stmt.name);
        if (clsInfo) {
          this.currentClassStack.push(clsInfo);
          for (const f of stmt.fields) {
            if (f.initializer) {
              const ft = f.typeAnnotation ? this.resolveTypeNode(f.typeAnnotation) : T_ANY;
              const it = this.checkExpr(f.initializer, scope);
              if (f.typeAnnotation && !this.isAssignable(ft, it)) {
                this.error("GRD-E201", f.span, `Nilai awal bidang '${f.name}' tak cocok dengan tipe ${this.formatType(ft)}.`);
              }
            }
          }
          const checkMethod = (m: { params: FuncDeclStmt["params"]; returnType?: TypeNode; body: BlockStmt }) => {
            const mScope = new TypeScope(scope);
            for (const p of m.params) {
              mScope.set({
                name: p.name,
                mutable: true,
                type: p.typeAnnotation ? this.resolveTypeNode(p.typeAnnotation) : T_ANY,
              });
            }
            this.currentReturnTypes.push(m.returnType ? this.resolveTypeNode(m.returnType) : undefined);
            this.checkBlock(m.body, mScope, false);
            this.currentReturnTypes.pop();
          };
          if (stmt.constructorDecl) checkMethod(stmt.constructorDecl);
          for (const m of stmt.methods) checkMethod(m);
          this.currentClassStack.pop();
        }
        return;
      }
      case "Block":
        this.checkBlock(stmt, scope, true);
        return;
      case "If": {
        this.checkExpr(stmt.condition, scope);
        this.checkBlock(stmt.consequent, scope, true);
        if (stmt.alternate) {
          if (stmt.alternate.kind === "If") this.checkStmt(stmt.alternate, scope);
          else this.checkBlock(stmt.alternate, scope, true);
        }
        return;
      }
      case "Switch": {
        this.checkExpr(stmt.discriminant, scope);
        for (const c of stmt.cases) {
          for (const v of c.values) this.checkExpr(v, scope);
          this.checkBlock(c.body, scope, true);
        }
        if (stmt.defaultCase) this.checkBlock(stmt.defaultCase, scope, true);
        return;
      }
      case "While": {
        this.checkExpr(stmt.condition, scope);
        this.loopDepth++;
        this.checkBlock(stmt.body, scope, true);
        this.loopDepth--;
        return;
      }
      case "ForIn": {
        const iterType = this.checkExpr(stmt.iterable, scope);
        const loopScope = new TypeScope(scope);
        let keyType: GurindamType = T_ANY;
        let valType: GurindamType = T_ANY;
        if (iterType.kind === "array") keyType = iterType.elem;
        else if (iterType.kind === "string") keyType = T_STR;
        else if (iterType.kind === "map") {
          keyType = iterType.key;
          valType = iterType.value;
        }
        loopScope.set({ name: stmt.keyVar, mutable: false, type: keyType });
        if (stmt.valueVar) {
          loopScope.set({ name: stmt.valueVar, mutable: false, type: valType });
        }
        this.loopDepth++;
        this.checkBlock(stmt.body, loopScope, false);
        this.loopDepth--;
        return;
      }
      case "Return": {
        if (this.currentReturnTypes.length === 0) {
          this.error("GRD-E105", stmt.span, "Kata kunci `balek` hanya boleh dipakai di dalam fungsi.");
          return;
        }
        const expected = this.currentReturnTypes[this.currentReturnTypes.length - 1];
        const actual = stmt.value ? this.checkExpr(stmt.value, scope) : T_NULL;
        if (expected && !this.isAssignable(expected, actual)) {
          this.error(
            "GRD-E202",
            stmt.span,
            `Fungsi seharusnya mengembalikan ${this.formatType(expected)}, tetapi mendapat ${this.formatType(actual)}.`
          );
        }
        return;
      }
      case "Break":
      case "Continue": {
        if (this.loopDepth === 0) {
          const kw = stmt.kind === "Break" ? "beghanti" : "lanjut";
          this.error("GRD-E104", stmt.span, `Kata kunci \`${kw}\` hanya boleh dipakai di dalam gelung \`selamo\` atau \`untok\`.`);
        }
        return;
      }
      case "Try": {
        this.checkBlock(stmt.tryBlock, scope, true);
        if (stmt.catchBlock) {
          const catchScope = new TypeScope(scope);
          if (stmt.catchParam) {
            catchScope.set({ name: stmt.catchParam, mutable: false, type: T_ANY });
          }
          this.checkBlock(stmt.catchBlock, catchScope, false);
        }
        if (stmt.finallyBlock) this.checkBlock(stmt.finallyBlock, scope, true);
        return;
      }
      case "Throw": {
        this.checkExpr(stmt.value, scope);
        if (stmt.mengapo) this.checkExpr(stmt.mengapo, scope);
        return;
      }
      case "ExprStmt":
        this.checkExpr(stmt.expression, scope);
        return;
    }
  }

  private checkBlock(block: BlockStmt, parent: TypeScope, createChild: boolean): void {
    const scope = createChild ? new TypeScope(parent) : parent;
    for (const s of block.statements) {
      this.checkStmt(s, scope, false);
    }
  }

  private checkExpr(expr: Expr, scope: TypeScope): GurindamType {
    switch (expr.kind) {
      case "Literal":
        switch (expr.rawType) {
          case "Angko": return T_NUM;
          case "Teks": return T_STR;
          case "Logika": return T_BOOL;
          case "Kosong": return T_NULL;
        }
      case "Identifier": {
        const entry = scope.lookup(expr.name);
        if (!entry) {
          const hint = suggestClosest(expr.name, scope.allNames());
          this.error(
            "GRD-E101",
            expr.span,
            `Namo '${expr.name}' tak ditemui di cakupan ini.`,
            hint ? `Maksud awak '${hint}' ko?` : undefined
          );
          return T_ANY;
        }
        return entry.type;
      }
      case "This":
        return this.currentClassStack[this.currentClassStack.length - 1] ?? T_ANY;
      case "Super":
        return T_ANY;
      case "Template":
        for (const e of expr.expressions) this.checkExpr(e, scope);
        return T_STR;
      case "Array": {
        if (expr.elements.length === 0) return { kind: "array", elem: T_ANY };
        const types = expr.elements.map((e) => this.checkExpr(e, scope));
        const first = types[0];
        const allSame = types.every((t) => this.isAssignable(first, t) && this.isAssignable(t, first));
        return { kind: "array", elem: allSame ? first : T_ANY };
      }
      case "Map": {
        const fields = new Map<string, { optional: boolean; type: GurindamType }>();
        for (const entry of expr.entries) {
          if (entry.computedKey) this.checkExpr(entry.computedKey, scope);
          const vt = this.checkExpr(entry.value, scope);
          if (entry.key) fields.set(entry.key, { optional: false, type: vt });
        }
        return { kind: "map", key: T_STR, value: T_ANY };
      }
      case "Unary": {
        const opT = this.checkExpr(expr.operand, scope);
        if (expr.operator === "-") {
          if (opT.kind !== "any" && opT.kind !== "number") {
            this.error("GRD-E203", expr.span, `Operator \`-\` memerlukan Angko, bukan ${this.formatType(opT)}.`);
          }
          return T_NUM;
        }
        if (expr.operator === "tak" || expr.operator === "!") return T_BOOL;
        if (expr.operator === "kenapo") return T_STR;
        return T_ANY;
      }
      case "Binary": {
        const l = this.checkExpr(expr.left, scope);
        const r = this.checkExpr(expr.right, scope);
        switch (expr.operator) {
          case "+":
            if (l.kind === "string" || r.kind === "string") return T_STR;
            if (l.kind === "number" && r.kind === "number") return T_NUM;
            if (l.kind === "any" || r.kind === "any") return T_ANY;
            this.error("GRD-E203", expr.span, `Tak biso menjumlahkan ${this.formatType(l)} dengan ${this.formatType(r)}.`);
            return T_ANY;
          case "-":
          case "*":
          case "/":
          case "%":
          case "**":
            if ((l.kind !== "any" && l.kind !== "number") || (r.kind !== "any" && r.kind !== "number")) {
              this.error("GRD-E203", expr.span, `Operator '${expr.operator}' hanya untuk Angko.`);
            }
            return T_NUM;
          case "==":
          case "!=":
          case "<":
          case "<=":
          case ">":
          case ">=":
            return T_BOOL;
          case "??":
            if (l.kind === "null") return r;
            return T_ANY;
        }
      }
      case "Logical":
        this.checkExpr(expr.left, scope);
        this.checkExpr(expr.right, scope);
        return T_BOOL;
      case "Assign": {
        const valT = this.checkExpr(expr.value, scope);
        if (expr.target.kind === "Identifier") {
          const entry = scope.lookup(expr.target.name);
          if (!entry) {
            const hint = suggestClosest(expr.target.name, scope.allNames());
            this.error("GRD-E101", expr.span, `Namo '${expr.target.name}' belum dideklarasikan.`, hint ? `Maksud awak '${hint}' ko?` : undefined);
            return valT;
          }
          if (!entry.mutable) {
            this.error("GRD-E102", expr.span, `Tak biso mengubah tetapan '${entry.name}' (dideklarasikan dengan \`tetap\`).`);
          } else if (expr.operator === "=" && !this.isAssignable(entry.type, valT)) {
            this.error("GRD-E201", expr.span, `Tak biso mengisi '${entry.name}' bertipe ${this.formatType(entry.type)} dengan ${this.formatType(valT)}.`);
          }
        } else {
          this.checkExpr(expr.target, scope);
        }
        return valT;
      }
      case "Call": {
        const calleeT = this.checkExpr(expr.callee, scope);
        const argTypes = expr.args.map((a) => this.checkExpr(a, scope));
        if (calleeT.kind === "func") {
          const minArgs = calleeT.params.filter((p) => !p.optional).length;
          if (argTypes.length < minArgs || argTypes.length > calleeT.params.length) {
            this.error(
              "GRD-E204",
              expr.span,
              `Fungsi mengharapkan ${minArgs}..${calleeT.params.length} argumen, tetapi menerima ${argTypes.length}.`
            );
          } else {
            for (let i = 0; i < argTypes.length; i++) {
              const expected = calleeT.params[i].type;
              if (!this.isAssignable(expected, argTypes[i])) {
                this.error(
                  "GRD-E201",
                  expr.args[i].span,
                  `Argumen ke-${i + 1} seharusnya ${this.formatType(expected)}, bukan ${this.formatType(argTypes[i])}.`
                );
              }
            }
          }
          return calleeT.returnType;
        }
        return T_ANY;
      }
      case "New": {
        const argTypes = expr.args.map((a) => this.checkExpr(a, scope));
        const cls = this.classes.get(expr.className);
        if (!cls) {
          const hint = suggestClosest(expr.className, this.classes.keys());
          this.error("GRD-E101", expr.span, `Ghupo '${expr.className}' tak ditemui.`, hint ? `Maksud awak '${hint}' ko?` : undefined);
          return T_ANY;
        }
        const ctor = cls.methods.get("mula");
        if (ctor) {
          const minArgs = ctor.params.filter((p) => !p.optional).length;
          if (argTypes.length < minArgs || argTypes.length > ctor.params.length) {
            this.error("GRD-E204", expr.span, `Pembangun '${expr.className}.mula' memerlukan ${minArgs}..${ctor.params.length} argumen, menerima ${argTypes.length}.`);
          }
        }
        return cls;
      }
      case "Member": {
        const objT = this.checkExpr(expr.object, scope);
        if (objT.kind === "class") {
          let cur: Extract<GurindamType, { kind: "class" }> | undefined = objT;
          while (cur) {
            const f = cur.fields.get(expr.property);
            if (f) return f.type;
            const m = cur.methods.get(expr.property);
            if (m) return m;
            cur = cur.superClass ? this.classes.get(cur.superClass) : undefined;
          }
        }
        if (expr.property === "panjang") return T_NUM;
        return T_ANY;
      }
      case "Index":
        this.checkExpr(expr.object, scope);
        this.checkExpr(expr.index, scope);
        return T_ANY;
      case "Pipe": {
        this.checkExpr(expr.left, scope);
        if (expr.right.kind === "Call") {
          this.checkExpr(expr.right.callee, scope);
          for (const a of expr.right.args) this.checkExpr(a, scope);
        } else {
          this.checkExpr(expr.right, scope);
        }
        return T_ANY;
      }
      case "Range":
        this.checkExpr(expr.start, scope);
        this.checkExpr(expr.end, scope);
        return { kind: "array", elem: T_NUM };
      case "Lambda": {
        const lScope = new TypeScope(scope);
        for (const p of expr.params) {
          lScope.set({
            name: p.name,
            mutable: true,
            type: p.typeAnnotation ? this.resolveTypeNode(p.typeAnnotation) : T_ANY,
          });
        }
        const retExpected = expr.returnType ? this.resolveTypeNode(expr.returnType) : undefined;
        if (expr.body.kind === "Block") {
          this.currentReturnTypes.push(retExpected);
          this.checkBlock(expr.body, lScope, false);
          this.currentReturnTypes.pop();
        } else {
          const bodyT = this.checkExpr(expr.body, lScope);
          if (retExpected && !this.isAssignable(retExpected, bodyT)) {
            this.error("GRD-E202", expr.span, `Lambda seharusnya mengembalikan ${this.formatType(retExpected)}, mendapat ${this.formatType(bodyT)}.`);
          }
        }
        return {
          kind: "func",
          params: expr.params.map((p) => ({
            name: p.name,
            optional: p.defaultValue !== undefined,
            type: p.typeAnnotation ? this.resolveTypeNode(p.typeAnnotation) : T_ANY,
          })),
          returnType: retExpected ?? T_ANY,
          isAsync: expr.isAsync,
        };
      }
    }
  }
}
