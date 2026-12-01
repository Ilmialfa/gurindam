import {
  BlockStmt,
  ClassDeclStmt,
  Expr,
  ForInStmt,
  IfStmt,
  Program,
  Stmt,
} from "./ast.js";
import {
  createCoreGlobals,
  deepEqual,
  explainKenapo,
  getBuiltinMember,
  getPortableModule,
  RuntimeIO,
} from "./core-stdlib.js";
import { Environment } from "./environment.js";
import {
  CallableContext,
  formatValue,
  GurindamClass,
  GurindamError,
  GurindamFunction,
  GurindamInstance,
  GurindamValue,
  isPlainMap,
  isTruthy,
  NativeFunction,
  typeNameOf,
} from "./values.js";

export interface ModuleLoader {
  loadModule(specifier: string, fromFile?: string): Promise<Record<string, GurindamValue>>;
}

class ReturnSignal {
  constructor(readonly value: GurindamValue) {}
}

class BreakSignal {}
class ContinueSignal {}

export class Interpreter {
  readonly globalEnv = new Environment();
  readonly exports: Record<string, GurindamValue> = {};
  private readonly io: RuntimeIO;
  private readonly moduleLoader?: ModuleLoader;
  private readonly file?: string;

  constructor(options: { io?: RuntimeIO; moduleLoader?: ModuleLoader; file?: string } = {}) {
    this.io = options.io ?? { print: (t) => console.log(t) };
    this.moduleLoader = options.moduleLoader;
    this.file = options.file;
    createCoreGlobals(this.globalEnv, this.io);
  }

  async run(program: Program, env: Environment = this.globalEnv): Promise<GurindamValue> {
    let last: GurindamValue = null;
    for (const stmt of program.body) {
      last = await this.execStmt(stmt, env);
    }
    return last;
  }

  private makeContext(line = 0, column = 0): CallableContext {
    return {
      line,
      column,
      callFunction: (fn, args, l, c) => this.invokeValue(fn, args, l ?? line, c ?? column),
    };
  }

  async execStmt(stmt: Stmt, env: Environment): Promise<GurindamValue> {
    switch (stmt.kind) {
      case "Import": {
        const mod = await this.resolveModule(stmt.source, stmt.span.line, stmt.span.column);
        if (stmt.namespaceAlias) {
          env.define(stmt.namespaceAlias, mod as unknown as GurindamValue, false);
        }
        for (const spec of stmt.specifiers) {
          if (!(spec.imported in mod)) {
            throw new GurindamError(
              `Simbol '${spec.imported}' tak ado dalam modul '${stmt.source}'.`,
              `Simbol tersedia: ${Object.keys(mod).join(", ") || "(kosong)"}`,
              stmt.span.line,
              stmt.span.column
            );
          }
          env.define(spec.local, mod[spec.imported], false);
        }
        return null;
      }

      case "Export": {
        const res = await this.execStmt(stmt.declaration, env);
        const declName = stmt.declaration.name;
        if (env.hasOwn(declName)) {
          this.exports[declName] = env.get(declName);
        }
        return res;
      }

      case "TypeAlias":
        return null;

      case "VarDecl": {
        const val = stmt.initializer ? await this.evalExpr(stmt.initializer, env) : null;
        env.define(stmt.name, val, stmt.mutable);
        return val;
      }

      case "FuncDecl": {
        const fn = new GurindamFunction(stmt.name, stmt.params, stmt.body, env, stmt.isAsync);
        env.define(stmt.name, fn, false);
        return fn;
      }

      case "ClassDecl": {
        const klass = await this.buildClass(stmt, env);
        env.define(stmt.name, klass, false);
        return klass;
      }

      case "Block": {
        return await this.execBlock(stmt, new Environment(env));
      }

      case "If":
        return await this.execIf(stmt, env);

      case "Switch": {
        const disc = await this.evalExpr(stmt.discriminant, env);
        for (const c of stmt.cases) {
          let matched = false;
          for (const valExpr of c.values) {
            const val = await this.evalExpr(valExpr, env);
            if (deepEqual(disc, val)) {
              matched = true;
              break;
            }
          }
          if (matched) {
            return await this.execBlock(c.body, new Environment(env));
          }
        }
        if (stmt.defaultCase) {
          return await this.execBlock(stmt.defaultCase, new Environment(env));
        }
        return null;
      }

      case "While": {
        while (isTruthy(await this.evalExpr(stmt.condition, env))) {
          try {
            await this.execBlock(stmt.body, new Environment(env));
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return null;
      }

      case "ForIn":
        return await this.execForIn(stmt, env);

      case "Return": {
        const val = stmt.value ? await this.evalExpr(stmt.value, env) : null;
        throw new ReturnSignal(val);
      }

      case "Break":
        throw new BreakSignal();

      case "Continue":
        throw new ContinueSignal();

      case "Try": {
        try {
          await this.execBlock(stmt.tryBlock, new Environment(env));
        } catch (err) {
          if (err instanceof ReturnSignal || err instanceof BreakSignal || err instanceof ContinueSignal) {
            throw err;
          }
          if (stmt.catchBlock) {
            const catchEnv = new Environment(env);
            const wrapped =
              err instanceof GurindamError
                ? err
                : new GurindamError(
                    err instanceof Error ? err.message : String(err),
                    "Masalah runtime",
                    stmt.span.line,
                    stmt.span.column
                  );
            if (stmt.catchParam) {
              catchEnv.define(stmt.catchParam, wrapped, false);
            }
            await this.execBlock(stmt.catchBlock, catchEnv);
          } else {
            throw err;
          }
        } finally {
          if (stmt.finallyBlock) {
            await this.execBlock(stmt.finallyBlock, new Environment(env));
          }
        }
        return null;
      }

      case "Throw": {
        const val = await this.evalExpr(stmt.value, env);
        const reasonVal = stmt.mengapo ? await this.evalExpr(stmt.mengapo, env) : undefined;
        if (val instanceof GurindamError) {
          if (reasonVal !== undefined) {
            throw new GurindamError(val.pesan, formatValue(reasonVal), stmt.span.line, stmt.span.column, val);
          }
          throw val;
        }
        throw new GurindamError(
          formatValue(val),
          reasonVal !== undefined ? formatValue(reasonVal) : "",
          stmt.span.line,
          stmt.span.column
        );
      }

      case "ExprStmt":
        return await this.evalExpr(stmt.expression, env);
    }
  }

  private async resolveModule(specifier: string, line: number, col: number): Promise<Record<string, GurindamValue>> {
    if (this.moduleLoader) {
      return await this.moduleLoader.loadModule(specifier, this.file);
    }
    const portable = getPortableModule(specifier, this.io);
    if (portable) return portable;
    throw new GurindamError(
      `Modul '${specifier}' tak tersedia di lingkungan ini.`,
      "Pastikan jalur modul betul atau jalankan lewat CLI Gurindam.",
      line,
      col
    );
  }

  private async buildClass(stmt: ClassDeclStmt, env: Environment): Promise<GurindamClass> {
    let superClass: GurindamClass | undefined;
    if (stmt.superClass) {
      const val = env.get(stmt.superClass, stmt.span.line, stmt.span.column);
      if (!(val instanceof GurindamClass)) {
        throw new GurindamError(
          `'${stmt.superClass}' bukan ghupo yang sah untuk diwaghis.`,
          `Mendapat ${typeNameOf(val)}.`,
          stmt.span.line,
          stmt.span.column
        );
      }
      superClass = val;
    }

    const methods = new Map<string, GurindamFunction>();
    const klass = new GurindamClass(
      stmt.name,
      superClass,
      stmt.fields.map((f) => ({ name: f.name, mutable: f.mutable, initializer: f.initializer })),
      undefined,
      methods,
      env
    );

    const ctor = stmt.constructorDecl
      ? new GurindamFunction(
          "mula",
          stmt.constructorDecl.params,
          stmt.constructorDecl.body,
          env,
          false,
          undefined,
          klass
        )
      : undefined;

    for (const m of stmt.methods) {
      methods.set(m.name, new GurindamFunction(m.name, m.params, m.body, env, m.isAsync, undefined, klass));
    }

    return new GurindamClass(stmt.name, superClass, klass.fieldDecls, ctor, methods, env);
  }

  private async execBlock(block: BlockStmt, env: Environment): Promise<GurindamValue> {
    let last: GurindamValue = null;
    for (const s of block.statements) {
      last = await this.execStmt(s, env);
    }
    return last;
  }

  private async execIf(stmt: IfStmt, env: Environment): Promise<GurindamValue> {
    if (isTruthy(await this.evalExpr(stmt.condition, env))) {
      return await this.execBlock(stmt.consequent, new Environment(env));
    }
    if (stmt.alternate) {
      if (stmt.alternate.kind === "If") return await this.execIf(stmt.alternate, env);
      return await this.execBlock(stmt.alternate, new Environment(env));
    }
    return null;
  }

  private async execForIn(stmt: ForInStmt, env: Environment): Promise<GurindamValue> {
    const iterable = await this.evalExpr(stmt.iterable, env);

    const runBody = async (k: GurindamValue, v?: GurindamValue) => {
      const loopEnv = new Environment(env);
      loopEnv.define(stmt.keyVar, k, false);
      if (stmt.valueVar) {
        loopEnv.define(stmt.valueVar, v ?? null, false);
      }
      await this.execBlock(stmt.body, loopEnv);
    };

    if (Array.isArray(iterable)) {
      for (let i = 0; i < iterable.length; i++) {
        try {
          if (stmt.valueVar) await runBody(i, iterable[i]);
          else await runBody(iterable[i]);
        } catch (sig) {
          if (sig instanceof BreakSignal) break;
          if (sig instanceof ContinueSignal) continue;
          throw sig;
        }
      }
      return null;
    }

    if (typeof iterable === "string") {
      for (const ch of iterable) {
        try {
          await runBody(ch);
        } catch (sig) {
          if (sig instanceof BreakSignal) break;
          if (sig instanceof ContinueSignal) continue;
          throw sig;
        }
      }
      return null;
    }

    if (isPlainMap(iterable)) {
      for (const [k, v] of Object.entries(iterable)) {
        try {
          if (stmt.valueVar) await runBody(k, v as GurindamValue);
          else await runBody(k);
        } catch (sig) {
          if (sig instanceof BreakSignal) break;
          if (sig instanceof ContinueSignal) continue;
          throw sig;
        }
      }
      return null;
    }

    throw new GurindamError(
      `Tipe ${typeNameOf(iterable)} tak biso diulang dengan \`untok ... dalam\`.`,
      "Gunakan Senaghai, Kamus, Teks, atau rentang `1..=10`.",
      stmt.span.line,
      stmt.span.column
    );
  }

  async evalExpr(expr: Expr, env: Environment): Promise<GurindamValue> {
    switch (expr.kind) {
      case "Literal":
        return expr.value;

      case "Identifier":
        return env.get(expr.name, expr.span.line, expr.span.column);

      case "This":
        return env.get("dighi", expr.span.line, expr.span.column);

      case "Super":
        return env.get("induk", expr.span.line, expr.span.column);

      case "Template": {
        let out = expr.quasis[0] ?? "";
        for (let i = 0; i < expr.expressions.length; i++) {
          const val = await this.evalExpr(expr.expressions[i], env);
          out += formatValue(val);
          out += expr.quasis[i + 1] ?? "";
        }
        return out;
      }

      case "Array": {
        const items: GurindamValue[] = [];
        for (const el of expr.elements) {
          items.push(await this.evalExpr(el, env));
        }
        return items;
      }

      case "Map": {
        const map: Record<string, GurindamValue> = {};
        for (const entry of expr.entries) {
          const k = entry.computedKey ? formatValue(await this.evalExpr(entry.computedKey, env)) : entry.key;
          map[k] = await this.evalExpr(entry.value, env);
        }
        return map;
      }

      case "Unary": {
        const val = await this.evalExpr(expr.operand, env);
        switch (expr.operator) {
          case "-":
            if (typeof val !== "number") {
              throw new GurindamError(`Tak biso menegasikan ${typeNameOf(val)}.`, "Operator `-` butuh Angko.", expr.span.line, expr.span.column);
            }
            return -val;
          case "tak":
          case "!":
            return !isTruthy(val);
          case "tunggu":
            return await Promise.resolve(val);
          case "kenapo":
            return explainKenapo(val);
        }
      }

      case "Binary": {
        if (expr.operator === "??") {
          const left = await this.evalExpr(expr.left, env);
          return left !== null && left !== undefined ? left : await this.evalExpr(expr.right, env);
        }
        const left = await this.evalExpr(expr.left, env);
        const right = await this.evalExpr(expr.right, env);

        switch (expr.operator) {
          case "+":
            if (typeof left === "string" || typeof right === "string") {
              return formatValue(left) + formatValue(right);
            }
            if (typeof left === "number" && typeof right === "number") return left + right;
            throw new GurindamError(
              `Tak biso menjumlahkan ${typeNameOf(left)} dengan ${typeNameOf(right)}.`,
              "Operator `+` hanya untuk Angko atau Teks.",
              expr.span.line,
              expr.span.column
            );
          case "-":
          case "*":
          case "/":
          case "%":
          case "**": {
            if (typeof left !== "number" || typeof right !== "number") {
              throw new GurindamError(
                `Operasi '${expr.operator}' memerlukan Angko, mendapat ${typeNameOf(left)} dan ${typeNameOf(right)}.`,
                "Pastikan keduo sisi bertipe Angko.",
                expr.span.line,
                expr.span.column
              );
            }
            if (expr.operator === "-") return left - right;
            if (expr.operator === "*") return left * right;
            if (expr.operator === "/") {
              if (right === 0) throw new GurindamError("Pembagian dengan nol!", "Angko tak biso dibagi dengan 0.", expr.span.line, expr.span.column);
              return left / right;
            }
            if (expr.operator === "%") return left % right;
            return left ** right;
          }
          case "==":
            return deepEqual(left, right);
          case "!=":
            return !deepEqual(left, right);
          case "<":
          case "<=":
          case ">":
          case ">=": {
            if (typeof left === "number" && typeof right === "number") {
              if (expr.operator === "<") return left < right;
              if (expr.operator === "<=") return left <= right;
              if (expr.operator === ">") return left > right;
              return left >= right;
            }
            if (typeof left === "string" && typeof right === "string") {
              if (expr.operator === "<") return left < right;
              if (expr.operator === "<=") return left <= right;
              if (expr.operator === ">") return left > right;
              return left >= right;
            }
            throw new GurindamError(
              `Tak biso membandingkan ${typeNameOf(left)} dengan ${typeNameOf(right)}.`,
              "Perbandingan urutan hanya untuk Angko atau Teks.",
              expr.span.line,
              expr.span.column
            );
          }
        }
      }

      case "Logical": {
        const left = await this.evalExpr(expr.left, env);
        if (expr.operator === "dan") {
          return isTruthy(left) ? await this.evalExpr(expr.right, env) : left;
        }
        return isTruthy(left) ? left : await this.evalExpr(expr.right, env);
      }

      case "Assign": {
        const rhs = await this.evalExpr(expr.value, env);
        const applyOp = (cur: GurindamValue): GurindamValue => {
          if (expr.operator === "=") return rhs;
          if (expr.operator === "+=") {
            if (typeof cur === "string" || typeof rhs === "string") return formatValue(cur) + formatValue(rhs);
            return Number(cur) + Number(rhs);
          }
          if (expr.operator === "-=") return Number(cur) - Number(rhs);
          if (expr.operator === "*=") return Number(cur) * Number(rhs);
          if (expr.operator === "/=") return Number(cur) / Number(rhs);
          return Number(cur) % Number(rhs);
        };

        if (expr.target.kind === "Identifier") {
          const next = expr.operator === "=" ? rhs : applyOp(env.get(expr.target.name, expr.span.line, expr.span.column));
          env.assign(expr.target.name, next, expr.span.line, expr.span.column);
          return next;
        }

        if (expr.target.kind === "Member") {
          const obj = await this.evalExpr(expr.target.object, env);
          if (obj instanceof GurindamInstance) {
            const cur = obj.get(expr.target.property) ?? null;
            const next = expr.operator === "=" ? rhs : applyOp(cur);
            obj.set(expr.target.property, next, expr.span.line, expr.span.column);
            return next;
          }
          if (isPlainMap(obj)) {
            const next = expr.operator === "=" ? rhs : applyOp((obj[expr.target.property] as GurindamValue) ?? null);
            obj[expr.target.property] = next;
            return next;
          }
          throw new GurindamError(`Tak biso mengisi properti '${expr.target.property}' pada ${typeNameOf(obj)}.`, "", expr.span.line, expr.span.column);
        }

        if (expr.target.kind === "Index") {
          const obj = await this.evalExpr(expr.target.object, env);
          const idx = await this.evalExpr(expr.target.index, env);
          if (Array.isArray(obj) && typeof idx === "number") {
            const next = expr.operator === "=" ? rhs : applyOp(obj[idx] ?? null);
            obj[idx] = next;
            return next;
          }
          if (isPlainMap(obj)) {
            const k = formatValue(idx);
            const next = expr.operator === "=" ? rhs : applyOp((obj[k] as GurindamValue) ?? null);
            obj[k] = next;
            return next;
          }
          throw new GurindamError(`Penugasan indeks tak sah pada ${typeNameOf(obj)}.`, "", expr.span.line, expr.span.column);
        }
        return rhs;
      }

      case "Range": {
        const start = await this.evalExpr(expr.start, env);
        const end = await this.evalExpr(expr.end, env);
        if (typeof start !== "number" || typeof end !== "number") {
          throw new GurindamError("Batas rentang mesti Angko.", "", expr.span.line, expr.span.column);
        }
        const out: number[] = [];
        if (start <= end) {
          const limit = expr.inclusive ? end : end - 1;
          for (let i = start; i <= limit; i++) out.push(i);
        } else {
          const limit = expr.inclusive ? end : end + 1;
          for (let i = start; i >= limit; i--) out.push(i);
        }
        return out;
      }

      case "Pipe": {
        const left = await this.evalExpr(expr.left, env);
        if (expr.right.kind === "Call") {
          const fn = await this.evalExpr(expr.right.callee, env);
          const restArgs: GurindamValue[] = [];
          for (const a of expr.right.args) restArgs.push(await this.evalExpr(a, env));
          return await this.invokeValue(fn, [left, ...restArgs], expr.span.line, expr.span.column);
        }
        const fn = await this.evalExpr(expr.right, env);
        return await this.invokeValue(fn, [left], expr.span.line, expr.span.column);
      }

      case "Lambda":
        return new GurindamFunction("<lambda>", expr.params, expr.body, env, expr.isAsync);

      case "Member": {
        const obj = await this.evalExpr(expr.object, env);
        if (obj === null || obj === undefined) {
          if (expr.optional) return null;
          throw new GurindamError(
            `Tak biso membaca properti '${expr.property}' daghi nilai \`kosong\`.`,
            "Gunakan `?.` untuk akses aman jika nilai biso kosong.",
            expr.span.line,
            expr.span.column
          );
        }
        if (obj instanceof GurindamInstance) {
          const member = obj.get(expr.property);
          if (member !== undefined) return member;
          return null;
        }
        if (obj instanceof GurindamClass && expr.property === "namo") {
          return obj.name;
        }
        const builtin = getBuiltinMember(obj, expr.property);
        if (builtin !== undefined) return builtin;

        if (typeof obj === "object" && expr.property in obj) {
          const raw = (obj as Record<string, unknown>)[expr.property];
          if (typeof raw === "function") {
            return new NativeFunction(expr.property, (args) => raw.apply(obj, args));
          }
          return raw as GurindamValue;
        }
        return null;
      }

      case "Index": {
        const obj = await this.evalExpr(expr.object, env);
        const idx = await this.evalExpr(expr.index, env);
        if (Array.isArray(obj) || typeof obj === "string") {
          if (typeof idx !== "number") {
            throw new GurindamError("Indeks Senaghai/Teks mesti Angko.", "", expr.span.line, expr.span.column);
          }
          const resolved = idx < 0 ? obj.length + idx : idx;
          return obj[resolved] ?? null;
        }
        if (isPlainMap(obj)) {
          return (obj[formatValue(idx)] as GurindamValue) ?? null;
        }
        throw new GurindamError(`Tak biso mengindeks nilai bertipe ${typeNameOf(obj)}.`, "", expr.span.line, expr.span.column);
      }

      case "New": {
        const clsVal = env.get(expr.className, expr.span.line, expr.span.column);
        if (!(clsVal instanceof GurindamClass)) {
          throw new GurindamError(`'${expr.className}' bukan suatu \`ghupo\`.`, "", expr.span.line, expr.span.column);
        }
        const args: GurindamValue[] = [];
        for (const a of expr.args) args.push(await this.evalExpr(a, env));
        return await this.instantiateClass(clsVal, args, expr.span.line, expr.span.column);
      }

      case "Call": {
        // Special handling for induk.mula(...) or induk.metode(...)
        if (expr.callee.kind === "Member" && expr.callee.object.kind === "Super") {
          const supProxy = env.get("induk", expr.span.line, expr.span.column);
          if (isPlainMap(supProxy) && expr.callee.property in supProxy) {
            const fn = supProxy[expr.callee.property] as GurindamValue;
            const args: GurindamValue[] = [];
            for (const a of expr.args) args.push(await this.evalExpr(a, env));
            return await this.invokeValue(fn, args, expr.span.line, expr.span.column);
          }
        }
        const callee = await this.evalExpr(expr.callee, env);
        const args: GurindamValue[] = [];
        for (const a of expr.args) args.push(await this.evalExpr(a, env));
        return await this.invokeValue(callee, args, expr.span.line, expr.span.column);
      }
    }
  }

  private async instantiateClass(klass: GurindamClass, args: GurindamValue[], line: number, col: number): Promise<GurindamInstance> {
    const instance = new GurindamInstance(klass);

    // Collect inheritance chain root -> leaf for default field initialization
    const chain: GurindamClass[] = [];
    let cur: GurindamClass | undefined = klass;
    while (cur) {
      chain.unshift(cur);
      cur = cur.superClass;
    }

    for (const c of chain) {
      for (const f of c.fieldDecls) {
        const val = f.initializer ? await this.evalExpr(f.initializer, c.closure) : null;
        instance.fields.set(f.name, { mutable: f.mutable, value: val });
      }
    }

    const ctorOwner = this.findConstructorOwner(klass);
    if (ctorOwner && ctorOwner.constructorFn) {
      await this.invokeFunction(ctorOwner.constructorFn.bind(instance, ctorOwner), args, line, col);
    }

    return instance;
  }

  private findConstructorOwner(klass: GurindamClass): GurindamClass | undefined {
    let cur: GurindamClass | undefined = klass;
    while (cur) {
      if (cur.constructorFn) return cur;
      cur = cur.superClass;
    }
    return undefined;
  }

  async invokeValue(callee: GurindamValue, args: GurindamValue[], line: number, col: number): Promise<GurindamValue> {
    if (callee instanceof NativeFunction) {
      return await callee.fn(args, this.makeContext(line, col));
    }
    if (callee instanceof GurindamFunction) {
      return await this.invokeFunction(callee, args, line, col);
    }
    if (typeof callee === "function") {
      const converted = args.map((a) => this.unwrapForJs(a));
      return (await (callee as (...a: unknown[]) => unknown)(...converted)) as GurindamValue;
    }
    throw new GurindamError(
      `Nilai bertipe ${typeNameOf(callee)} tak biso dipanggil sebagai fungsi.`,
      "Hanya fungsi `buat` atau lambda yang biso dipanggil dengan `(...)`.",
      line,
      col
    );
  }

  private unwrapForJs(val: GurindamValue): unknown {
    if (val instanceof GurindamFunction) {
      return (...args: GurindamValue[]) => this.invokeFunction(val, args, 0, 0);
    }
    if (val instanceof NativeFunction) {
      return (...args: GurindamValue[]) => val.fn(args, this.makeContext());
    }
    return val;
  }

  private async invokeFunction(fn: GurindamFunction, args: GurindamValue[], line: number, col: number): Promise<GurindamValue> {
    const fnEnv = new Environment(fn.closure);
    if (fn.boundThis) {
      fnEnv.define("dighi", fn.boundThis, false);
      const superCls = fn.ownerClass?.superClass;
      if (superCls) {
        const superProxy: Record<string, GurindamValue> = {};
        if (superCls.constructorFn) {
          superProxy["mula"] = superCls.constructorFn.bind(fn.boundThis, superCls);
        }
        let walk: GurindamClass | undefined = superCls;
        while (walk) {
          for (const [mName, mFn] of walk.methods.entries()) {
            if (!(mName in superProxy)) {
              superProxy[mName] = mFn.bind(fn.boundThis, walk);
            }
          }
          walk = walk.superClass;
        }
        fnEnv.define("induk", superProxy, false);
      }
    }

    for (let i = 0; i < fn.params.length; i++) {
      const p = fn.params[i];
      let val: GurindamValue;
      if (i < args.length && args[i] !== undefined) {
        val = args[i];
      } else if (p.defaultValue) {
        val = await this.evalExpr(p.defaultValue, fnEnv);
      } else {
        val = null;
      }
      fnEnv.define(p.name, val, true);
    }

    const runCore = async (): Promise<GurindamValue> => {
      if (fn.body.kind === "Block") {
        try {
          await this.execBlock(fn.body, fnEnv);
          return null;
        } catch (sig) {
          if (sig instanceof ReturnSignal) return sig.value;
          throw sig;
        }
      }
      return await this.evalExpr(fn.body, fnEnv);
    };

    if (fn.isAsync) {
      return runCore();
    }
    return await runCore();
  }
}
