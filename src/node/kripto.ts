import crypto from "node:crypto";
import { GurindamValue, NativeFunction } from "../core/values.js";

export function createKriptoModule(): Record<string, GurindamValue> {
  return {
    sha256: new NativeFunction("sha256", (args) =>
      crypto.createHash("sha256").update(String(args[0] ?? "")).digest("hex")
    ),
    hmacSha256: new NativeFunction("hmacSha256", (args) =>
      crypto.createHmac("sha256", String(args[0] ?? "")).update(String(args[1] ?? "")).digest("hex")
    ),
    uuid: new NativeFunction("uuid", () => crypto.randomUUID()),
    tokenAcak: new NativeFunction("tokenAcak", (args) => {
      const len = Math.max(1, Math.min(4096, Number(args[0] ?? 16)));
      return crypto.randomBytes(len).toString("hex");
    }),
  };
}
