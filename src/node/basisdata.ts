import { createRequire } from "node:module";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { GurindamError, GurindamValue, NativeFunction } from "../core/values.js";

const require = createRequire(import.meta.url);

function toPlainRow(row: unknown): Record<string, GurindamValue> | null {
  if (!row || typeof row !== "object") return null;
  const out: Record<string, GurindamValue> = {};
  for (const [k, v] of Object.entries(row as Record<string, unknown>)) {
    if (typeof v === "bigint") {
      out[k] = Number(v);
    } else if (v === undefined) {
      out[k] = null;
    } else {
      out[k] = v as GurindamValue;
    }
  }
  return out;
}

function toSqlParams(raw: GurindamValue | undefined): SQLInputValue[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((v) => {
    if (v === null || v === undefined) return null;
    if (typeof v === "boolean") return v ? 1 : 0;
    if (typeof v === "number" || typeof v === "string") return v;
    return JSON.stringify(v);
  });
}

export function createBasisdataModule(): Record<string, GurindamValue> {
  return {
    bukakBasisdata: new NativeFunction("bukakBasisdata", (args, ctx) => {
      const dbPath = args[0] !== undefined && args[0] !== null ? String(args[0]) : ":memory:";
      let db: DatabaseSync;
      try {
        const sqliteMod = require("node:sqlite") as typeof import("node:sqlite");
        db = new sqliteMod.DatabaseSync(dbPath);
      } catch (err) {
        throw new GurindamError(
          `Gagal membuka basisdata '${dbPath}'.`,
          err instanceof Error ? err.message : "Modul bawaan node:sqlite memerlukan Node.js >= 22.5.0.",
          ctx.line ?? 0,
          ctx.column ?? 0
        );
      }

      return {
        jalur: dbPath,
        eksekusi: new NativeFunction("eksekusi", (a, c) => {
          try {
            db.exec(String(a[0] ?? ""));
            return true;
          } catch (err) {
            throw new GurindamError("Gagal mengeksekusi SQL.", err instanceof Error ? err.message : String(err), c.line ?? 0, c.column ?? 0);
          }
        }),
        jalankan: new NativeFunction("jalankan", (a, c) => {
          try {
            const stmt = db.prepare(String(a[0] ?? ""));
            const info = stmt.run(...toSqlParams(a[1]));
            return {
              perubahan: Number(info.changes ?? 0),
              idTerakhir: Number(info.lastInsertRowid ?? 0),
            };
          } catch (err) {
            throw new GurindamError("Gagal menjalankan perintah SQL.", err instanceof Error ? err.message : String(err), c.line ?? 0, c.column ?? 0);
          }
        }),
        ambikSatu: new NativeFunction("ambikSatu", (a, c) => {
          try {
            const stmt = db.prepare(String(a[0] ?? ""));
            const row = stmt.get(...toSqlParams(a[1]));
            return toPlainRow(row);
          } catch (err) {
            throw new GurindamError("Gagal membaca satu baris SQL.", err instanceof Error ? err.message : String(err), c.line ?? 0, c.column ?? 0);
          }
        }),
        ambikSemuo: new NativeFunction("ambikSemuo", (a, c) => {
          try {
            const stmt = db.prepare(String(a[0] ?? ""));
            const rows = stmt.all(...toSqlParams(a[1]));
            return rows.map((r) => toPlainRow(r) ?? {});
          } catch (err) {
            throw new GurindamError("Gagal membaca daftar baris SQL.", err instanceof Error ? err.message : String(err), c.line ?? 0, c.column ?? 0);
          }
        }),
        tutup: new NativeFunction("tutup", () => {
          db.close();
          return true;
        }),
      } as unknown as GurindamValue;
    }),
  };
}
