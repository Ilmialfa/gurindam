import { Environment } from "./environment.js";
import {
  formatDebugValue,
  formatValue,
  GurindamError,
  GurindamValue,
  isPlainMap,
  isTruthy,
  NativeFunction,
  typeNameOf,
} from "./values.js";

export interface TestCaseResult {
  suite: string;
  name: string;
  passed: boolean;
  error?: string;
  durationMs: number;
}

export interface RuntimeIO {
  print: (text: string) => void;
  testResults?: TestCaseResult[];
}

export function createCoreGlobals(env: Environment, io: RuntimeIO): void {
  env.define(
    "cakap",
    new NativeFunction("cakap", (args) => {
      io.print(args.map((a) => formatValue(a)).join(" "));
      return null;
    }),
    false
  );

  env.define(
    "tengok",
    new NativeFunction("tengok", (args) => {
      const rendered = args.map((a) => formatDebugValue(a)).join(" ");
      io.print(rendered);
      return args.length <= 1 ? (args[0] ?? null) : (args as GurindamValue);
    }),
    false
  );

  env.define(
    "kenapo",
    new NativeFunction("kenapo", (args) => {
      return explainKenapo(args[0] ?? null);
    }),
    false
  );

  env.define(
    "pastikan",
    new NativeFunction("pastikan", (args, ctx) => {
      if (!isTruthy(args[0])) {
        const reason = args[1] !== undefined ? formatValue(args[1]) : "Syarat `pastikan` tak terpenuhi.";
        throw new GurindamError("Pemeriksaan gagal", reason, ctx.line ?? 0, ctx.column ?? 0);
      }
      return true;
    }),
    false
  );

  env.define(
    "jenis_daghi",
    new NativeFunction("jenis_daghi", (args) => {
      return typeNameOf(args[0] ?? null);
    }),
    false
  );

  env.define(
    "ke_angko",
    new NativeFunction("ke_angko", (args, ctx) => {
      const v = args[0] ?? null;
      if (typeof v === "number") return v;
      if (typeof v === "boolean") return v ? 1 : 0;
      if (typeof v === "string") {
        const trimmed = v.trim();
        if (trimmed === "" || Number.isNaN(Number(trimmed))) {
          throw new GurindamError(
            `Tak biso mengubah teks "${v}" menjadi Angko.`,
            "Isi teks bukan angka yang sah.",
            ctx.line ?? 0,
            ctx.column ?? 0
          );
        }
        return Number(trimmed);
      }
      throw new GurindamError(
        `Tak biso mengubah ${typeNameOf(v)} menjadi Angko.`,
        "Gunakan Angko, Logika, atau Teks angka.",
        ctx.line ?? 0,
        ctx.column ?? 0
      );
    }),
    false
  );

  env.define(
    "ke_teks",
    new NativeFunction("ke_teks", (args) => {
      return formatValue(args[0] ?? null);
    }),
    false
  );

  env.define(
    "ke_logika",
    new NativeFunction("ke_logika", (args) => {
      return isTruthy(args[0]);
    }),
    false
  );

  env.define(
    "panjang",
    new NativeFunction("panjang", (args, ctx) => {
      const v = args[0] ?? null;
      if (typeof v === "string" || Array.isArray(v)) return v.length;
      if (isPlainMap(v)) return Object.keys(v).length;
      throw new GurindamError(
        `Tipe ${typeNameOf(v)} tak punyo panjang.`,
        "Fungsi `panjang` hanya untuk Teks, Senaghai, atau Kamus.",
        ctx.line ?? 0,
        ctx.column ?? 0
      );
    }),
    false
  );

  env.define(
    "rentang",
    new NativeFunction("rentang", (args, ctx) => {
      const start = Number(args[0] ?? 0);
      const end = Number(args[1] ?? 0);
      const step = args[2] !== undefined ? Number(args[2]) : start <= end ? 1 : -1;
      if (step === 0 || Number.isNaN(start) || Number.isNaN(end) || Number.isNaN(step)) {
        throw new GurindamError("Argumen `rentang` tak sah.", "Langkah tak boleh 0 dan semua argumen mesti Angko.", ctx.line ?? 0, ctx.column ?? 0);
      }
      const out: number[] = [];
      if (step > 0) {
        for (let i = start; i < end; i += step) out.push(i);
      } else {
        for (let i = start; i > end; i += step) out.push(i);
      }
      return out;
    }),
    false
  );
}

export function explainKenapo(val: unknown): string {
  if (val instanceof GurindamError) return val.formatKenapo();
  if (val instanceof Error) return `Masalah: ${val.message}`;
  return `Nilai bertipe ${typeNameOf(val)}: ${formatDebugValue(val)}`;
}

export function getBuiltinMember(target: GurindamValue, prop: string): GurindamValue | undefined {
  if (target instanceof GurindamError) {
    if (prop === "pesan") return target.pesan;
    if (prop === "mengapo") return target.mengapo;
    if (prop === "baris") return target.baris;
    if (prop === "kolom") return target.kolom;
    if (prop === "jenis") return target.jenis;
    if (prop === "jelaskan") return new NativeFunction("jelaskan", () => target.formatKenapo());
    return undefined;
  }

  if (typeof target === "string") {
    if (prop === "panjang") return target.length;
    switch (prop) {
      case "besa":
        return new NativeFunction("besa", () => target.toUpperCase());
      case "kecik":
        return new NativeFunction("kecik", () => target.toLowerCase());
      case "rapikan":
        return new NativeFunction("rapikan", () => target.trim());
      case "belah":
        return new NativeFunction("belah", (args) => target.split(String(args[0] ?? "")));
      case "ganti":
        return new NativeFunction("ganti", (args) => target.split(String(args[0] ?? "")).join(String(args[1] ?? "")));
      case "potong":
        return new NativeFunction("potong", (args) => target.slice(Number(args[0] ?? 0), args[1] !== undefined ? Number(args[1]) : undefined));
      case "ado":
        return new NativeFunction("ado", (args) => target.includes(String(args[0] ?? "")));
      case "mulo_dengan":
        return new NativeFunction("mulo_dengan", (args) => target.startsWith(String(args[0] ?? "")));
      case "akhir_dengan":
        return new NativeFunction("akhir_dengan", (args) => target.endsWith(String(args[0] ?? "")));
      case "ulang":
        return new NativeFunction("ulang", (args) => target.repeat(Math.max(0, Number(args[0] ?? 0))));
      case "indeks":
        return new NativeFunction("indeks", (args) => target.indexOf(String(args[0] ?? "")));
    }
    return undefined;
  }

  if (Array.isArray(target)) {
    if (prop === "panjang") return target.length;
    switch (prop) {
      case "tambah":
        return new NativeFunction("tambah", (args) => {
          target.push(...args);
          return target.length;
        });
      case "ambik_ujung":
        return new NativeFunction("ambik_ujung", () => (target.length ? target.pop() ?? null : null));
      case "tambah_depan":
        return new NativeFunction("tambah_depan", (args) => {
          target.unshift(...args);
          return target.length;
        });
      case "ambik_depan":
        return new NativeFunction("ambik_depan", () => (target.length ? target.shift() ?? null : null));
      case "ado":
        return new NativeFunction("ado", (args) => target.includes(args[0]));
      case "gabung":
        return new NativeFunction("gabung", (args) => target.map((x) => formatValue(x)).join(args[0] !== undefined ? String(args[0]) : ","));
      case "balikkan":
        return new NativeFunction("balikkan", () => [...target].reverse());
      case "iris":
        return new NativeFunction("iris", (args) => target.slice(Number(args[0] ?? 0), args[1] !== undefined ? Number(args[1]) : undefined));
      case "ratakan":
        return new NativeFunction("ratakan", () => target.flat(1));
      case "petakan":
        return new NativeFunction("petakan", async (args, ctx) => {
          const fn = args[0];
          const out: GurindamValue[] = [];
          for (let i = 0; i < target.length; i++) {
            out.push(await ctx.callFunction(fn, [target[i], i, target]));
          }
          return out;
        });
      case "saring":
        return new NativeFunction("saring", async (args, ctx) => {
          const fn = args[0];
          const out: GurindamValue[] = [];
          for (let i = 0; i < target.length; i++) {
            if (isTruthy(await ctx.callFunction(fn, [target[i], i, target]))) {
              out.push(target[i]);
            }
          }
          return out;
        });
      case "lipat":
        return new NativeFunction("lipat", async (args, ctx) => {
          const fn = args[0];
          let acc = args[1] !== undefined ? args[1] : (target[0] ?? null);
          const startIdx = args[1] !== undefined ? 0 : 1;
          for (let i = startIdx; i < target.length; i++) {
            acc = await ctx.callFunction(fn, [acc, target[i], i]);
          }
          return acc;
        });
      case "cari":
        return new NativeFunction("cari", async (args, ctx) => {
          const fn = args[0];
          for (let i = 0; i < target.length; i++) {
            if (isTruthy(await ctx.callFunction(fn, [target[i], i]))) return target[i];
          }
          return null;
        });
      case "setiap":
        return new NativeFunction("setiap", async (args, ctx) => {
          const fn = args[0];
          for (let i = 0; i < target.length; i++) {
            await ctx.callFunction(fn, [target[i], i]);
          }
          return null;
        });
      case "ado_yang":
        return new NativeFunction("ado_yang", async (args, ctx) => {
          const fn = args[0];
          for (let i = 0; i < target.length; i++) {
            if (isTruthy(await ctx.callFunction(fn, [target[i], i]))) return true;
          }
          return false;
        });
      case "semuo":
        return new NativeFunction("semuo", async (args, ctx) => {
          const fn = args[0];
          for (let i = 0; i < target.length; i++) {
            if (!isTruthy(await ctx.callFunction(fn, [target[i], i]))) return false;
          }
          return true;
        });
      case "urutkan":
        return new NativeFunction("urutkan", async (args, ctx) => {
          const copy = [...target];
          const cmp = args[0];
          if (!cmp) {
            return copy.sort((a, b) => {
              if (typeof a === "number" && typeof b === "number") return a - b;
              return String(a).localeCompare(String(b));
            });
          }
          // Async-friendly insertion sort when comparator is provided
          for (let i = 1; i < copy.length; i++) {
            const key = copy[i];
            let j = i - 1;
            while (j >= 0 && Number(await ctx.callFunction(cmp, [copy[j], key])) > 0) {
              copy[j + 1] = copy[j];
              j--;
            }
            copy[j + 1] = key;
          }
          return copy;
        });
    }
    return undefined;
  }

  if (isPlainMap(target)) {
    if (prop in target) {
      return target[prop] as GurindamValue;
    }
    if (prop === "panjang") return Object.keys(target).length;
    switch (prop) {
      case "kunci":
        return new NativeFunction("kunci", () => Object.keys(target));
      case "isi":
        return new NativeFunction("isi", () => Object.values(target) as GurindamValue[]);
      case "pasangan":
        return new NativeFunction("pasangan", () => Object.entries(target).map(([k, v]) => [k, v as GurindamValue]));
      case "ado":
        return new NativeFunction("ado", (args) => Object.prototype.hasOwnProperty.call(target, String(args[0] ?? "")));
      case "ambik":
        return new NativeFunction("ambik", (args) => {
          const key = String(args[0] ?? "");
          return Object.prototype.hasOwnProperty.call(target, key) ? (target[key] as GurindamValue) : (args[1] ?? null);
        });
      case "buang":
        return new NativeFunction("buang", (args) => {
          const key = String(args[0] ?? "");
          const existed = Object.prototype.hasOwnProperty.call(target, key);
          delete target[key];
          return existed;
        });
      case "gabung":
        return new NativeFunction("gabung", (args) => {
          const other = isPlainMap(args[0]) ? args[0] : {};
          return { ...target, ...other } as GurindamValue;
        });
    }
    return undefined;
  }

  return undefined;
}

export function getPortableModule(specifier: string, io: RuntimeIO): Record<string, GurindamValue> | undefined {
  switch (specifier) {
    case "gurindam:matematika":
      return {
        PI: Math.PI,
        E: Math.E,
        akar: new NativeFunction("akar", (a) => Math.sqrt(Number(a[0] ?? 0))),
        pangkat: new NativeFunction("pangkat", (a) => Math.pow(Number(a[0] ?? 0), Number(a[1] ?? 1))),
        bulat: new NativeFunction("bulat", (a) => Math.round(Number(a[0] ?? 0))),
        lantai: new NativeFunction("lantai", (a) => Math.floor(Number(a[0] ?? 0))),
        langit: new NativeFunction("langit", (a) => Math.ceil(Number(a[0] ?? 0))),
        mutlak: new NativeFunction("mutlak", (a) => Math.abs(Number(a[0] ?? 0))),
        sin: new NativeFunction("sin", (a) => Math.sin(Number(a[0] ?? 0))),
        cos: new NativeFunction("cos", (a) => Math.cos(Number(a[0] ?? 0))),
        tan: new NativeFunction("tan", (a) => Math.tan(Number(a[0] ?? 0))),
        log: new NativeFunction("log", (a) => Math.log(Number(a[0] ?? 1))),
        maks: new NativeFunction("maks", (a) => {
          const nums = a.length === 1 && Array.isArray(a[0]) ? a[0].map(Number) : a.map(Number);
          return Math.max(...nums);
        }),
        min: new NativeFunction("min", (a) => {
          const nums = a.length === 1 && Array.isArray(a[0]) ? a[0].map(Number) : a.map(Number);
          return Math.min(...nums);
        }),
        acak: new NativeFunction("acak", () => Math.random()),
        acakBulat: new NativeFunction("acakBulat", (a) => {
          const min = Math.ceil(Number(a[0] ?? 0));
          const max = Math.floor(Number(a[1] ?? 100));
          return Math.floor(Math.random() * (max - min + 1)) + min;
        }),
        jepit: new NativeFunction("jepit", (a) => {
          const val = Number(a[0] ?? 0);
          const min = Number(a[1] ?? 0);
          const max = Number(a[2] ?? 1);
          return Math.min(Math.max(val, min), max);
        }),
      };

    case "gurindam:json":
      return {
        urai: new NativeFunction("urai", (args, ctx) => {
          try {
            return JSON.parse(String(args[0] ?? "null")) as GurindamValue;
          } catch (err) {
            throw new GurindamError(
              "Gagal mengurai teks JSON.",
              err instanceof Error ? err.message : String(err),
              ctx.line ?? 0,
              ctx.column ?? 0
            );
          }
        }),
        jadikanTeks: new NativeFunction("jadikanTeks", (args) => {
          const rapi = Boolean(args[1]);
          return JSON.stringify(args[0] ?? null, null, rapi ? 2 : 0);
        }),
      };

    case "gurindam:waktu":
      return {
        sekarang: new NativeFunction("sekarang", () => Date.now()),
        isoSekarang: new NativeFunction("isoSekarang", () => new Date().toISOString()),
        formatTanggal: new NativeFunction("formatTanggal", (args) => {
          const d = args[0] !== undefined ? new Date(Number(args[0])) : new Date();
          return d.toLocaleString("id-ID", { dateStyle: "full", timeStyle: "medium" });
        }),
        tungguSebenta: new NativeFunction("tungguSebenta", async (args) => {
          const ms = Math.max(0, Number(args[0] ?? 0));
          await new Promise((resolve) => setTimeout(resolve, ms));
          return null;
        }),
        ukurMs: new NativeFunction("ukurMs", async (args, ctx) => {
          const t0 = performance.now();
          await ctx.callFunction(args[0], []);
          return Math.round((performance.now() - t0) * 1000) / 1000;
        }),
      };

    case "gurindam:uji": {
      let currentSuite = "Umum";
      const recordResult = (res: TestCaseResult) => {
        if (io.testResults) {
          io.testResults.push(res);
        } else {
          const icon = res.passed ? "[LULUS]" : "[GAGAL]";
          io.print(`${icon} ${res.suite} > ${res.name} (${res.durationMs.toFixed(1)} ms)`);
          if (!res.passed && res.error) {
            io.print(`        Mengapo: ${res.error}`);
          }
        }
      };

      return {
        kelompok: new NativeFunction("kelompok", async (args, ctx) => {
          const prev = currentSuite;
          currentSuite = String(args[0] ?? "Umum");
          try {
            await ctx.callFunction(args[1], []);
          } finally {
            currentSuite = prev;
          }
          return null;
        }),
        uji: new NativeFunction("uji", async (args, ctx) => {
          const name = String(args[0] ?? "tanpo namo");
          const t0 = performance.now();
          try {
            await ctx.callFunction(args[1], []);
            recordResult({ suite: currentSuite, name, passed: true, durationMs: performance.now() - t0 });
          } catch (err) {
            const msg = err instanceof GurindamError ? err.formatKenapo() : err instanceof Error ? err.message : String(err);
            recordResult({ suite: currentSuite, name, passed: false, error: msg, durationMs: performance.now() - t0 });
          }
          return null;
        }),
        samokan: new NativeFunction("samokan", (args, ctx) => {
          const aktual = args[0] ?? null;
          const harapan = args[1] ?? null;
          if (!deepEqual(aktual, harapan)) {
            const custom = args[2] !== undefined ? ` (${formatValue(args[2])})` : "";
            throw new GurindamError(
              `Nilai tak samo${custom}`,
              `Diharapkan ${formatDebugValue(harapan)}, tetapi mendapat ${formatDebugValue(aktual)}.`,
              ctx.line ?? 0,
              ctx.column ?? 0
            );
          }
          return true;
        }),
        takSamo: new NativeFunction("takSamo", (args, ctx) => {
          if (deepEqual(args[0] ?? null, args[1] ?? null)) {
            throw new GurindamError(
              "Nilai tak boleh samo",
              `Keduo nilai samo: ${formatDebugValue(args[0])}.`,
              ctx.line ?? 0,
              ctx.column ?? 0
            );
          }
          return true;
        }),
        pastikanBetol: new NativeFunction("pastikanBetol", (args, ctx) => {
          if (!isTruthy(args[0])) {
            throw new GurindamError(
              "Diharapkan bernilai betol",
              args[1] !== undefined ? formatValue(args[1]) : `Mendapat ${formatDebugValue(args[0])}.`,
              ctx.line ?? 0,
              ctx.column ?? 0
            );
          }
          return true;
        }),
        pastikanGagal: new NativeFunction("pastikanGagal", async (args, ctx) => {
          let failed = false;
          try {
            await ctx.callFunction(args[0], []);
          } catch {
            failed = true;
          }
          if (!failed) {
            throw new GurindamError(
              "Fungsi diharapkan melempar masalah, tapi selesai normal.",
              args[1] !== undefined ? formatValue(args[1]) : "Tidak ado `campak` yang terjadi.",
              ctx.line ?? 0,
              ctx.column ?? 0
            );
          }
          return true;
        }),
      };
    }

    default:
      return undefined;
  }
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== typeof b) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => deepEqual(v, b[i]));
  }
  if (isPlainMap(a) && isPlainMap(b)) {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
  }
  return false;
}
