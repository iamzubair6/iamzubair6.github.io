import { Miniflare, Response, convertV4MiniflareOptions } from "miniflare";
import fs from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { extname } from "node:path";
import { Site } from "./server/schema.ts";
const test = process.argv.includes("--test");
const port = test ? 8792 : 8788;
const dir = ".portfolio";
const keyfile = dir + (test ? "/test-key" : "/owner-key");
if (test || !(await fs.stat(keyfile).catch(() => false)))
  await fs.writeFile(keyfile, randomBytes(24).toString("hex"), { mode: 0o600 });
const origin = "http://127.0.0.1:" + port;
const types: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};
const mf = new Miniflare(
  convertV4MiniflareOptions({
    host: "127.0.0.1",
    port,
    cf: false,
    enableDevRegistry: false,
    resourcePersistencePath: test ? undefined : dir + "/data",
    workers: [
      {
        modules: true,
        scriptPath: dir + "/site/_worker.js",
        compatibilityDate: "2026-01-01",
        d1Databases: ["PORTFOLIO_DB"],
        bindings: {
          LOCAL_KEY: await fs.readFile(keyfile, "utf8"),
          LOCAL_ORIGIN: origin,
        },
        serviceBindings: {
          ASSETS: async (request) => {
            const path = new URL(request.url).pathname;
            if (!/^\/assets\/[a-zA-Z0-9._-]+$/.test(path))
              return new Response(null, { status: 404 });
            const bytes = await fs
              .readFile(dir + "/site" + path)
              .catch(() => null);
            return new Response(bytes, {
              status: bytes ? 200 : 404,
              headers: {
                "Content-Type":
                  types[extname(path)] || "application/octet-stream",
              },
            });
          },
        },
      },
    ],
  }),
);
const db = await mf.getD1Database("PORTFOLIO_DB");
for (const file of (await fs.readdir("portfolio/migrations")).sort()) {
  const sql = await fs.readFile("portfolio/migrations/" + file, "utf8");
  await db.batch(
    sql
      .split(";")
      .filter((s) => s.trim())
      .map((s) => db.prepare(s)),
  );
}
const site = Site.parse(
  JSON.parse(await fs.readFile(dir + "/seed.json", "utf8")),
);
async function seed() {
  return db
    .prepare(
      "INSERT OR IGNORE INTO releases(id,created,note,content) VALUES (1,?,?,?)",
    )
    .bind(Date.now(), "Original portfolio", JSON.stringify(site))
    .run();
}
await seed();
if ((await seed()).meta.changes) throw Error("Import must be idempotent");
console.log(
  "Portfolio ready at " +
    origin +
    " — local editor at /admin. Key file: " +
    keyfile,
);
