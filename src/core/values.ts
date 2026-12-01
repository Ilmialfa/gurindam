import { BlockStmt, Parameter } from "./ast.js";
import type { Environment } from "./environment.js";

export type GurindamValue =
  | number
  | string
  | boolean
  | null
  | GurindamValue[]
  | Record<string, unknown>
  | GurindamFunction
  | NativeFunction
  | GurindamClass
  | GurindamInstance
  | GurindamError;

export interface CallableContext {
  callFunction: (fn: GurindamValue, args: GurindamValue[], line?: number, col?: number) => Promise<GurindamValue>;
  line?: number;
  column?: number;
}

export class NativeFunction {
  readonly kind = "NativeFunction";
  constructor(
    readonly name: string,
    readonly fn: (args: GurindamValue[], ctx: CallableContext) => GurindamValue | Promise<GurindamValue>
  ) {}
}

export class GurindamFunction {
  readonly kind = "GurindamFunction";
  constructor(
    readonly name: string,
    readonly params: Parameter[],
    readonly body: BlockStmt | import("./ast.js").Expr,
    readonly closure: Environment,
    readonly isAsync: boolean,
    readonly boundThis?: GurindamInstance,
    readonly ownerClass?: GurindamClass
  ) {}

  bind(instance: GurindamInstance, ownerClass?: GurindamClass): GurindamFunction {
    return new GurindamFunction(
      this.name,
      this.params,
      this.body,
      this.closure,
      this.isAsync,
      instance,
      ownerClass ?? this.ownerClass
    );
  }
}

export class GurindamClass {
  readonly kind = "GurindamClass";
  constructor(
    readonly name: string,
    readonly superClass: GurindamClass | undefined,
    readonly fieldDecls: { name: string; mutable: boolean; initializer?: import("./ast.js").Expr }[],
    readonly constructorFn: GurindamFunction | undefined,
    readonly methods: Map<string, GurindamFunction>,
    readonly closure: Environment
  ) {}

  findMethod(name: string): { method: GurindamFunction; owner: GurindamClass } | undefined {
    const own = this.methods.get(name);
    if (own) return { method: own, owner: this };
    return this.superClass?.findMethod(name);
  }
}

export class GurindamInstance {
  readonly kind = "GurindamInstance";
  readonly fields = new Map<string, { mutable: boolean; value: GurindamValue }>();

  constructor(readonly klass: GurindamClass) {}

  get(name: string): GurindamValue | undefined {
    if (this.fields.has(name)) {
      return this.fields.get(name)!.value;
    }
    const found = this.klass.findMethod(name);
    if (found) {
      return found.method.bind(this, found.owner);
    }
    return undefined;
  }

  set(name: string, value: GurindamValue, line = 0, col = 0): void {
    const existing = this.fields.get(name);
    if (existing && !existing.mutable) {
      throw new GurindamError(
        `Tak biso mengubah bidang tetap '${name}' pada ${this.klass.name}.`,
        "Bidang tersebut dideklarasikan dengan `tetap`.",
        line,
        col
      );
    }
    this.fields.set(name, { mutable: existing?.mutable ?? true, value });
  }
}

export class GurindamError extends Error {
  readonly kind = "GurindamError";
  readonly pesan: string;
  readonly mengapo: string;
  readonly baris: number;
  readonly kolom: number;
  readonly jenis = "Masalah";
  readonly causeError?: GurindamError;

  constructor(
    pesan: string,
    mengapo = "",
    baris = 0,
    kolom = 0,
    causeError?: GurindamError
  ) {
    super(pesan);
    this.name = "GurindamError";
    this.pesan = pesan;
    this.mengapo = mengapo;
    this.baris = baris;
    this.kolom = kolom;
    this.causeError = causeError;
  }

  formatKenapo(): string {
    const lines: string[] = [];
    lines.push(`Masalah: ${this.pesan}`);
    if (this.mengapo) {
      lines.push(`Mengapo: ${this.mengapo}`);
    }
    if (this.baris > 0) {
      lines.push(`Di baris ${this.baris}, kolom ${this.kolom}`);
    }
    if (this.causeError) {
      lines.push(`Asal sebab: ${this.causeError.pesan}`);
    }
    return lines.join("\n");
  }
}

export function isPlainMap(val: unknown): val is Record<string, unknown> {
  if (val === null || typeof val !== "object") return false;
  if (Array.isArray(val)) return false;
  if (
    val instanceof NativeFunction ||
    val instanceof GurindamFunction ||
    val instanceof GurindamClass ||
    val instanceof GurindamInstance ||
    val instanceof GurindamError
  ) {
    return false;
  }
  const proto = Object.getPrototypeOf(val);
  return proto === Object.prototype || proto === null;
}

export function isTruthy(val: unknown): boolean {
  if (val === null || val === undefined || val === false) return false;
  if (val === 0 || val === "") return false;
  return true;
}

export function typeNameOf(val: unknown): string {
  if (val === null || val === undefined) return "Kosong";
  if (typeof val === "number") return "Angko";
  if (typeof val === "string") return "Teks";
  if (typeof val === "boolean") return "Logika";
  if (Array.isArray(val)) return "Senaghai";
  if (val instanceof GurindamFunction || val instanceof NativeFunction || typeof val === "function") return "Fungsi";
  if (val instanceof GurindamClass) return `Ghupo(${val.name})`;
  if (val instanceof GurindamInstance) return val.klass.name;
  if (val instanceof GurindamError || val instanceof Error) return "Masalah";
  if (isPlainMap(val)) return "Kamus";
  return "Benda";
}

export function formatValue(val: unknown, seen = new Set<unknown>()): string {
  if (val === null || val === undefined) return "kosong";
  if (typeof val === "boolean") return val ? "betol" : "salah";
  if (typeof val === "number") return Number.isNaN(val) ? "BukanAngko" : String(val);
  if (typeof val === "string") return val;
  if (val instanceof GurindamError) return val.formatKenapo();
  if (val instanceof Error) return `Masalah: ${val.message}`;
  if (val instanceof GurindamFunction) return `<buat ${val.name}>`;
  if (val instanceof NativeFunction) return `<buat bawaan ${val.name}>`;
  if (typeof val === "function") return `<fungsi>`;
  if (val instanceof GurindamClass) return `<ghupo ${val.name}>`;
  if (val instanceof GurindamInstance) {
    const entries = [...val.fields.entries()].map(([k, f]) => `${k}: ${formatDebugValue(f.value, seen)}`);
    return `${val.klass.name} { ${entries.join(", ")} }`;
  }
  if (Array.isArray(val)) {
    if (seen.has(val)) return "[...]";
    seen.add(val);
    const out = `[${val.map((v) => formatDebugValue(v, seen)).join(", ")}]`;
    seen.delete(val);
    return out;
  }
  if (isPlainMap(val)) {
    if (seen.has(val)) return "{...}";
    seen.add(val);
    const entries = Object.entries(val).map(([k, v]) => `${k}: ${formatDebugValue(v, seen)}`);
    seen.delete(val);
    return `{ ${entries.join(", ")} }`;
  }
  return String(val);
}

export function formatDebugValue(val: unknown, seen = new Set<unknown>()): string {
  if (typeof val === "string") return JSON.stringify(val);
  return formatValue(val, seen);
}
