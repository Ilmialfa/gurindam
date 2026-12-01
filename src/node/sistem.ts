import { execSync } from "node:child_process";
import os from "node:os";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { GurindamError, GurindamValue, NativeFunction } from "../core/values.js";

export function createSistemModule(scriptArgs: string[] = []): Record<string, GurindamValue> {
  return {
    argumen: [...scriptArgs],
    lingkungan: new NativeFunction("lingkungan", (args) => {
      const key = String(args[0] ?? "");
      return process.env[key] ?? (args[1] !== undefined ? args[1] : null);
    }),
    semuoLingkungan: new NativeFunction("semuoLingkungan", () => {
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(process.env)) {
        if (v !== undefined) out[k] = v;
      }
      return out;
    }),
    infoSistem: new NativeFunction("infoSistem", () => ({
      sistemOperasi: os.platform(),
      arsitektur: os.arch(),
      nodeVersi: process.version,
      direktoriKerja: process.cwd(),
      memoriBebasMb: Math.round(os.freemem() / (1024 * 1024)),
      cpuJumlah: os.cpus().length,
    })),
    kelua: new NativeFunction("kelua", (args) => {
      process.exit(Number(args[0] ?? 0));
    }),
    tanyo: new NativeFunction("tanyo", async (args) => {
      const rl = readline.createInterface({ input, output });
      try {
        return await rl.question(String(args[0] ?? ""));
      } finally {
        rl.close();
      }
    }),
    jalankanPerintah: new NativeFunction("jalankanPerintah", (args, ctx) => {
      const cmd = String(args[0] ?? "");
      try {
        return execSync(cmd, { encoding: "utf8" }).trimEnd();
      } catch (err) {
        throw new GurindamError(
          `Perintah sistem '${cmd}' gagal.`,
          err instanceof Error ? err.message : String(err),
          ctx.line ?? 0,
          ctx.column ?? 0
        );
      }
    }),
  };
}
