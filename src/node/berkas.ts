import fs from "node:fs";
import path from "node:path";
import { GurindamError, GurindamValue, NativeFunction } from "../core/values.js";

export function createBerkasModule(): Record<string, GurindamValue> {
  return {
    bacoTeks: new NativeFunction("bacoTeks", (args, ctx) => {
      const p = String(args[0] ?? "");
      try {
        return fs.readFileSync(p, "utf8");
      } catch (err) {
        throw new GurindamError(`Gagal membaco berkas '${p}'.`, err instanceof Error ? err.message : String(err), ctx.line ?? 0, ctx.column ?? 0);
      }
    }),
    tulihTeks: new NativeFunction("tulihTeks", (args, ctx) => {
      const p = String(args[0] ?? "");
      const isi = String(args[1] ?? "");
      try {
        fs.mkdirSync(path.dirname(path.resolve(p)), { recursive: true });
        fs.writeFileSync(p, isi, "utf8");
        return true;
      } catch (err) {
        throw new GurindamError(`Gagal menulih berkas '${p}'.`, err instanceof Error ? err.message : String(err), ctx.line ?? 0, ctx.column ?? 0);
      }
    }),
    tambahTeks: new NativeFunction("tambahTeks", (args, ctx) => {
      const p = String(args[0] ?? "");
      const isi = String(args[1] ?? "");
      try {
        fs.mkdirSync(path.dirname(path.resolve(p)), { recursive: true });
        fs.appendFileSync(p, isi, "utf8");
        return true;
      } catch (err) {
        throw new GurindamError(`Gagal menambah isi berkas '${p}'.`, err instanceof Error ? err.message : String(err), ctx.line ?? 0, ctx.column ?? 0);
      }
    }),
    bacoJson: new NativeFunction("bacoJson", (args, ctx) => {
      const p = String(args[0] ?? "");
      try {
        return JSON.parse(fs.readFileSync(p, "utf8")) as GurindamValue;
      } catch (err) {
        throw new GurindamError(`Gagal membaco JSON daghi '${p}'.`, err instanceof Error ? err.message : String(err), ctx.line ?? 0, ctx.column ?? 0);
      }
    }),
    tulihJson: new NativeFunction("tulihJson", (args, ctx) => {
      const p = String(args[0] ?? "");
      const data = args[1] ?? null;
      const rapi = args[2] !== undefined ? Boolean(args[2]) : true;
      try {
        fs.mkdirSync(path.dirname(path.resolve(p)), { recursive: true });
        fs.writeFileSync(p, JSON.stringify(data, null, rapi ? 2 : 0) + "\n", "utf8");
        return true;
      } catch (err) {
        throw new GurindamError(`Gagal menulih JSON ke '${p}'.`, err instanceof Error ? err.message : String(err), ctx.line ?? 0, ctx.column ?? 0);
      }
    }),
    adoBerkas: new NativeFunction("adoBerkas", (args) => fs.existsSync(String(args[0] ?? ""))),
    buatFolder: new NativeFunction("buatFolder", (args) => {
      fs.mkdirSync(String(args[0] ?? ""), { recursive: true });
      return true;
    }),
    daftaBerkas: new NativeFunction("daftaBerkas", (args, ctx) => {
      const p = String(args[0] ?? ".");
      try {
        return fs.readdirSync(p);
      } catch (err) {
        throw new GurindamError(`Gagal membaca isi folder '${p}'.`, err instanceof Error ? err.message : String(err), ctx.line ?? 0, ctx.column ?? 0);
      }
    }),
    buangBerkas: new NativeFunction("buangBerkas", (args) => {
      const p = String(args[0] ?? "");
      if (fs.existsSync(p)) {
        fs.rmSync(p, { recursive: true, force: true });
        return true;
      }
      return false;
    }),
    gabungJalur: new NativeFunction("gabungJalur", (args) => path.join(...args.map((a) => String(a ?? "")))),
  };
}
