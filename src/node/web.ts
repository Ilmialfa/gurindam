import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { CallableContext, GurindamError, GurindamValue, isPlainMap, NativeFunction } from "../core/values.js";

interface RouteEntry {
  method: string;
  pattern: string;
  segments: string[];
  handler: GurindamValue;
}

interface StaticMount {
  prefix: string;
  dir: string;
}

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function matchRoute(segments: string[], reqPath: string): Record<string, string> | null {
  const reqSegs = reqPath.split("/").filter(Boolean);
  if (segments.length !== reqSegs.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < segments.length; i++) {
    const pat = segments[i];
    const actual = decodeURIComponent(reqSegs[i]);
    if (pat.startsWith(":")) {
      params[pat.slice(1)] = actual;
    } else if (pat !== actual) {
      return null;
    }
  }
  return params;
}

async function readRequestBody(req: http.IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function doFetch(url: string, init?: RequestInit): Promise<Record<string, GurindamValue>> {
  const res = await fetch(url, init);
  const text = await res.text();
  let jsonVal: GurindamValue = null;
  try {
    jsonVal = JSON.parse(text) as GurindamValue;
  } catch {
    jsonVal = null;
  }
  const headersObj: Record<string, string> = {};
  res.headers.forEach((v, k) => {
    headersObj[k] = v;
  });
  return {
    status: res.status,
    ok: res.ok,
    kepalo: headersObj,
    teks: text,
    json: jsonVal,
  };
}

export function createWebModule(): Record<string, GurindamValue> {
  return {
    loloskanHtml: new NativeFunction("loloskanHtml", (args) => escapeHtml(String(args[0] ?? ""))),

    ambikUrl: new NativeFunction("ambikUrl", async (args, ctx) => {
      const url = String(args[0] ?? "");
      const opsi = isPlainMap(args[1]) ? args[1] : {};
      try {
        const headers = isPlainMap(opsi.kepalo)
          ? Object.fromEntries(Object.entries(opsi.kepalo).map(([k, v]) => [k, String(v)]))
          : undefined;
        const init: RequestInit = {
          method: opsi.metode ? String(opsi.metode) : "GET",
          headers,
          body: opsi.isi !== undefined ? (typeof opsi.isi === "string" ? opsi.isi : JSON.stringify(opsi.isi)) : undefined,
        };
        return await doFetch(url, init);
      } catch (err) {
        throw new GurindamError(
          `Gagal mengambil URL '${url}'.`,
          err instanceof Error ? err.message : String(err),
          ctx.line ?? 0,
          ctx.column ?? 0
        );
      }
    }),

    kighimJson: new NativeFunction("kighimJson", async (args, ctx) => {
      const url = String(args[0] ?? "");
      const data = args[1] ?? {};
      const extraHeaders = isPlainMap(args[2])
        ? Object.fromEntries(Object.entries(args[2]).map(([k, v]) => [k, String(v)]))
        : {};
      try {
        return await doFetch(url, {
          method: "POST",
          headers: { "content-type": "application/json", ...extraHeaders },
          body: JSON.stringify(data),
        });
      } catch (err) {
        throw new GurindamError(
          `Gagal mengirim JSON ke '${url}'.`,
          err instanceof Error ? err.message : String(err),
          ctx.line ?? 0,
          ctx.column ?? 0
        );
      }
    }),

    buatPeladen: new NativeFunction("buatPeladen", (_args, creationCtx) => {
      const routes: RouteEntry[] = [];
      const middlewares: GurindamValue[] = [];
      const staticMounts: StaticMount[] = [];
      let callCtx: CallableContext = creationCtx;

      const addRoute = (method: string): NativeFunction =>
        new NativeFunction(method.toLowerCase(), (a, ctx): GurindamValue => {
          callCtx = ctx;
          const pattern = String(a[0] ?? "/");
          const segments = pattern.split("/").filter(Boolean);
          routes.push({ method, pattern, segments, handler: a[1] });
          return serverApi as unknown as GurindamValue;
        });

      const serverApi: Record<string, NativeFunction> = {
        ambik: addRoute("GET"),
        kighim: addRoute("POST"),
        ubah: addRoute("PUT"),
        buang: addRoute("DELETE"),
        semuo: addRoute("*"),
        pakai: new NativeFunction("pakai", (a, ctx) => {
          callCtx = ctx;
          if (a[0]) middlewares.push(a[0]);
          return serverApi as unknown as GurindamValue;
        }),
        statis: new NativeFunction("statis", (a) => {
          const prefix = String(a[0] ?? "/aset").replace(/\/+$/, "") || "/";
          const dir = path.resolve(String(a[1] ?? "."));
          staticMounts.push({ prefix, dir });
          return serverApi as unknown as GurindamValue;
        }),
        hidupkan: new NativeFunction("hidupkan", (a, ctx) => {
          callCtx = ctx;
          const port = Number(a[0] ?? 3000);
          const onReady = a[1];

          return new Promise<GurindamValue>((resolve, reject) => {
            const httpServer = http.createServer(async (req, res) => {
              let sent = false;
              let statusCode = 200;
              const headers: Record<string, string> = {};

              const sendRaw = (body: string | Buffer, contentType: string) => {
                if (sent || res.writableEnded) return;
                sent = true;
                if (!headers["content-type"]) headers["content-type"] = contentType;
                res.writeHead(statusCode, headers);
                res.end(body);
              };

              const reqUrl = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
              const pathname = reqUrl.pathname;
              const query: Record<string, string> = {};
              reqUrl.searchParams.forEach((v, k) => {
                query[k] = v;
              });

              const reqHeaders: Record<string, string> = {};
              for (const [k, v] of Object.entries(req.headers)) {
                if (v !== undefined) reqHeaders[k] = Array.isArray(v) ? v.join(", ") : v;
              }

              let cachedBody: string | undefined;
              const getBodyText = async () => {
                if (cachedBody === undefined) cachedBody = await readRequestBody(req);
                return cachedBody;
              };

              const permintaan: Record<string, GurindamValue> = {
                metode: req.method ?? "GET",
                jalur: pathname,
                param: {},
                tanyo: query,
                kepalo: reqHeaders,
                isiTeks: new NativeFunction("isiTeks", async () => await getBodyText()),
                isiJson: new NativeFunction("isiJson", async () => {
                  const txt = await getBodyText();
                  if (!txt.trim()) return {};
                  return JSON.parse(txt) as GurindamValue;
                }),
              };

              const balas: Record<string, GurindamValue> = {};
              balas.status = new NativeFunction("status", (args) => {
                statusCode = Number(args[0] ?? 200);
                return balas;
              });
              balas.kepalo = new NativeFunction("kepalo", (args) => {
                headers[String(args[0] ?? "").toLowerCase()] = String(args[1] ?? "");
                return balas;
              });
              balas.teks = new NativeFunction("teks", (args) => {
                sendRaw(String(args[0] ?? ""), "text/plain; charset=utf-8");
                return balas;
              });
              balas.html = new NativeFunction("html", (args) => {
                sendRaw(String(args[0] ?? ""), "text/html; charset=utf-8");
                return balas;
              });
              balas.json = new NativeFunction("json", (args) => {
                sendRaw(JSON.stringify(args[0] ?? null), "application/json; charset=utf-8");
                return balas;
              });
              balas.alihkan = new NativeFunction("alihkan", (args) => {
                statusCode = statusCode === 200 ? 302 : statusCode;
                headers["location"] = String(args[0] ?? "/");
                sendRaw("", "text/plain; charset=utf-8");
                return balas;
              });

              try {
                for (const mw of middlewares) {
                  await callCtx.callFunction(mw, [permintaan as unknown as GurindamValue, balas as unknown as GurindamValue]);
                  if (sent) return;
                }

                const method = req.method ?? "GET";
                for (const route of routes) {
                  if (route.method !== "*" && route.method !== method) continue;
                  const params = matchRoute(route.segments, pathname);
                  if (params !== null) {
                    permintaan.param = params;
                    const ret = await callCtx.callFunction(route.handler, [
                      permintaan as unknown as GurindamValue,
                      balas as unknown as GurindamValue,
                    ]);
                    if (!sent) {
                      if (typeof ret === "string") sendRaw(ret, "text/plain; charset=utf-8");
                      else if (ret !== null && ret !== undefined) sendRaw(JSON.stringify(ret), "application/json; charset=utf-8");
                      else sendRaw("", "text/plain; charset=utf-8");
                    }
                    return;
                  }
                }

                // Check static mounts
                if (method === "GET" || method === "HEAD") {
                  for (const mount of staticMounts) {
                    if (pathname === mount.prefix || pathname.startsWith(mount.prefix === "/" ? "/" : mount.prefix + "/")) {
                      const rel = mount.prefix === "/" ? pathname.slice(1) : pathname.slice(mount.prefix.length + 1);
                      const target = path.resolve(mount.dir, rel || "index.html");
                      if (target.startsWith(mount.dir) && fs.existsSync(target) && fs.statSync(target).isFile()) {
                        const ext = path.extname(target).toLowerCase();
                        sendRaw(fs.readFileSync(target), MIME_TYPES[ext] ?? "application/octet-stream");
                        return;
                      }
                    }
                  }
                }

                statusCode = 404;
                sendRaw(`404 - Jalur '${pathname}' tak ditemui.`, "text/plain; charset=utf-8");
              } catch (err) {
                const msg = err instanceof GurindamError ? err.formatKenapo() : err instanceof Error ? err.message : String(err);
                if (!sent) {
                  statusCode = 500;
                  sendRaw(JSON.stringify({ galat: msg }), "application/json; charset=utf-8");
                }
              }
            });

            httpServer.on("error", (err) => reject(err));
            httpServer.listen(port, "127.0.0.1", async () => {
              const addr = httpServer.address();
              const actualPort = typeof addr === "object" && addr ? addr.port : port;
              const alamat = `http://127.0.0.1:${actualPort}`;
              const handle: Record<string, GurindamValue> = {
                port: actualPort,
                alamat,
                tutup: new NativeFunction("tutup", () =>
                  new Promise<boolean>((resClose) => {
                    httpServer.close(() => resClose(true));
                  })
                ),
              };
              if (onReady) {
                try {
                  await callCtx.callFunction(onReady, [handle]);
                } catch (err) {
                  reject(err);
                  return;
                }
              }
              resolve(handle as unknown as GurindamValue);
            });
          });
        }),
      };

      return serverApi as unknown as GurindamValue;
    }),
  };
}
