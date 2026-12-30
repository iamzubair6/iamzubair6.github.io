import { published, githubOrigin } from "../published.ts";
import type { D1Database } from "@cloudflare/workers-types";
import type { SiteData } from "./schema.ts";
import type { ZodType } from "zod";
import {
  localAllowed,
  remoteAllowed,
  sessionToken,
  sessionName,
  issue,
  githubLogin,
  hash,
  type Access,
} from "./auth.ts";
interface Env extends Access {
  PORTFOLIO_DB: D1Database;
  ASSETS: { fetch(req: Request): Promise<Response> };
}
type Stored = { id: number; content: string };
import { Site, fields, Project, Slug, applyDraft, mediaIn } from "./schema.ts";
import { adminPage, render, escape } from "./render.ts";
const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};
const htmlHeaders = {
  "Content-Type": "text/html; charset=utf-8",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'",
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
};
const json = (data: unknown, status = 200, extra = {}) =>
  Response.json(data, { status, headers: { ...privateHeaders, ...extra } });
function requireThat(ok: unknown, message: string, status = 400): asserts ok {
  if (!ok) throw json({ error: message }, status);
}
const conflict =
  "Another edit was saved. Reload to review it before continuing.";
const current = "SELECT id,content FROM releases ORDER BY id DESC LIMIT 1";
const validKey = (k: unknown) =>
  typeof k === "string" &&
  (Object.hasOwn(fields, k) || Slug.safeParse(k).success);
function validated<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw json({ error: issue.path.join(".") + " — " + issue.message }, 422);
  }
  return result.data;
}
async function upload(req: Request, db: D1Database) {
  const bytes = await req.arrayBuffer();
  requireThat(
    bytes.byteLength <= 1e6 && bytes.byteLength > 30,
    "Use a file smaller than 1 MB",
    413,
  );
  const view = new DataView(bytes);
  const chars = (start: number, end?: number) =>
    String.fromCharCode(...new Uint8Array(bytes.slice(start, end)));
  const pdf = chars(0, 5) === "%PDF-" && chars(-32).includes("%%EOF");
  if (!pdf) {
    const invalid = "Select a valid static WebP image or PDF";
    requireThat(
      chars(0, 4) === "RIFF" &&
        chars(8, 12) === "WEBP" &&
        view.getUint32(4, true) === bytes.byteLength - 8,
      invalid,
    );
    let width, height;
    for (let i = 12; i < bytes.byteLength;) {
      requireThat(i + 8 <= bytes.byteLength, invalid);
      const kind = chars(i, i + 4),
        size = view.getUint32(i + 4, true);
      i += 8;
      requireThat(
        i + size <= bytes.byteLength && ["VP8X", "ICCP", "VP8 "].includes(kind),
        invalid,
      );
      if (kind === "VP8 ") {
        requireThat(
          !width && size >= 10 && chars(i + 3, i + 6) === "\x9d\x01\x2a",
          invalid,
        );
        width = view.getUint16(i + 6, true) & 16383;
        height = view.getUint16(i + 8, true) & 16383;
      }
      i += size + (size % 2);
    }
    requireThat(
      width && height && width <= 2400 && height <= 2400,
      "Maximum image dimensions are 2400 × 2400",
    );
  }
  const id = crypto.randomUUID();
  const saved = await db
    .prepare(
      "INSERT INTO media SELECT ?,?,?,? WHERE (SELECT COALESCE(SUM(size),0) FROM media)+?<=100000000",
    )
    .bind(
      id,
      pdf ? "application/pdf" : "image/webp",
      bytes.byteLength,
      bytes,
      bytes.byteLength,
    )
    .run();
  requireThat(saved.meta.changes, "Media storage is full", 413);
  return json({ path: "/media/" + id });
}
async function checkMedia(site: SiteData, db: D1Database) {
  const refs = mediaIn(site, true);
  const ids = Array.from(refs.keys());
  for (let i = 0; i < ids.length; i += 80) {
    const batch = ids.slice(i, i + 80);
    const result = await db
      .prepare(
        "SELECT id,mime FROM media WHERE id IN (" +
          batch.map(() => "?").join(",") +
          ")",
      )
      .bind(...batch)
      .all<{ id: string; mime: string }>();
    requireThat(
      result.results.length === batch.length &&
        result.results.every(
          (row) =>
            row.mime ===
            (refs.get(row.id) === "pdf" ? "application/pdf" : "image/webp"),
        ),
      "Missing or incompatible media",
    );
  }
}
async function handle(req: Request, env: Env) {
  const url = new URL(req.url),
    path = url.pathname,
    db = env.PORTFOLIO_DB;
  if (path.startsWith("/assets/")) return env.ASSETS.fetch(req);
  const write = req.method === "POST";
  requireThat(
    write || req.method === "GET" || req.method === "HEAD",
    "Unsupported method",
    405,
  );
  const admin = /^\/(admin|api\/admin|auth)(\/|$)/.test(path);
  const local = localAllowed(url, env),
    remote = remoteAllowed(url, env);
  if (admin && !local && !remote)
    return json({ error: "Studio unavailable on this domain" }, 403);
  if (!write && (path === "/auth/github" || path === "/auth/callback"))
    return githubLogin(req, env);
  const token =
    admin || path.startsWith("/media/")
      ? await sessionToken(req, remote)
      : null;
  const auth = async () =>
    (local || remote) &&
    token &&
    (await db
      .prepare("SELECT 1 FROM sessions WHERE token=? AND expires>?")
      .bind(token, Date.now())
      .first());
  if (write) {
    requireThat(
      admin &&
        req.headers.get("Origin") === url.origin &&
        req.headers.get("X-Portfolio") === "studio",
      "Invalid origin",
      403,
    );
    requireThat(
      Number(req.headers.get("content-length") || Infinity) <= 1000000,
      "Request exceeds 1 MB",
      413,
    );
  }
  if (path === "/admin" && !write)
    return new Response(
      adminPage(
        remote && Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
      ),
      {
        headers: { ...htmlHeaders, ...privateHeaders },
      },
    );
  if (path === "/auth/login" && write) {
    const { key } = await req.json();
    requireThat(
      typeof key === "string" && key.length <= 256,
      "Invalid sign-in",
      401,
    );
    if (local)
      requireThat(key === env.LOCAL_KEY, "Check your local owner key", 401);
    else {
      const result = await db
        .prepare(
          "DELETE FROM studio_codes WHERE token=? AND expires>? AND origin=?",
        )
        .bind(await hash(key), Date.now(), url.origin)
        .run();
      requireThat(
        result.meta.changes,
        "The sign-in code is invalid or expired",
        401,
      );
    }
    return json({ ok: true }, 200, { "Set-Cookie": await issue(db, remote) });
  }
  if (admin) requireThat(await auth(), "Sign in to continue", 401);
  if (path === "/auth/logout" && write) {
    await db.prepare("DELETE FROM sessions WHERE token=?").bind(token).run();
    return json({ ok: true }, 200, {
      "Set-Cookie":
        sessionName(remote) +
        "=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0" +
        (remote ? "; Secure" : ""),
    });
  }
  const release = await db.prepare(current).first<Stored>();
  requireThat(release, "No published content", 503);
  const site: SiteData = JSON.parse(release.content);
  // Releases saved before editable menus inherit their existing section labels.
  if (!site.navigation) {
    site.navigation = fields.navigation.parse(undefined);
    const p = site.profile;
    [
      site.navigation[0].label,
      site.navigation[1].label,
      site.navigation[2].label,
    ] = [p.navWork, p.aboutHeading, p.experienceHeading].map((s) =>
      s.slice(0, 18),
    );
  }
  site.pages ??= [];
  site.appearance ??= fields.appearance.parse(undefined);
  site.sections ??= fields.sections.parse(undefined);
  if (path === "/api/published") {
    const headers = {
      "Access-Control-Allow-Origin": githubOrigin,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    };
    if (url.searchParams.get("since") === String(release.id))
      return new Response(null, { status: 204, headers });
    return Response.json(published(site, release.id), { headers });
  }
  if (path.startsWith("/media/")) {
    const id = path.slice(7),
      published = mediaIn(site).has(id);
    requireThat(published || (await auth()), "File unavailable", 404);
    const file = await db
      .prepare("SELECT data,mime FROM media WHERE id=?")
      .bind(id)
      .first<{ mime: string; data: ArrayBuffer }>();
    requireThat(file, "File unavailable", 404);
    return new Response(file.data, {
      headers: {
        "Content-Type": file.mime,
        "Content-Disposition":
          file.mime === "application/pdf"
            ? 'attachment; filename="resume.pdf"'
            : "inline",
        "X-Content-Type-Options": "nosniff",
        ...privateHeaders,
      },
    });
  }
  if (admin) {
    if (path === "/api/admin/state" && !write) {
      const [drafts, history, usage, files] = await db.batch<
        Record<string, unknown>
      >([
        db.prepare("SELECT * FROM drafts"),
        db.prepare(
          "SELECT id,created,note FROM releases ORDER BY id DESC LIMIT 50",
        ),
        db.prepare("SELECT COALESCE(SUM(size),0) AS bytes FROM media"),
        db.prepare("SELECT id,mime,size FROM media ORDER BY rowid DESC"),
      ]);
      return json({
        site,
        environment: local
          ? "Local preview"
          : url.hostname === "iamzubair6-github-io.pages.dev"
            ? "Production"
            : "Cloudflare preview",
        id: release.id,
        drafts: Object.fromEntries(
          drafts.results.map((d) => [
            d.key,
            { version: d.version, value: JSON.parse(String(d.content)) },
          ]),
        ),
        history: history.results,
        bytes: usage.results[0].bytes,
        files: files.results,
      });
    }
    if (path === "/api/admin/media" && write) return upload(req, db);
    if (path === "/api/admin/export" && !write)
      return json({ format: 1, release: release.id, site }, 200, {
        "Content-Disposition": 'attachment; filename="portfolio.json"',
      });
    const preview = path.match(/^\/admin\/preview\/([a-z0-9-]+)(\/.*)?$/);
    if (preview && !write) {
      const draft = await db
        .prepare("SELECT content FROM drafts WHERE key=?")
        .bind(preview[1])
        .first();
      if (draft)
        validated(
          Site,
          applyDraft(site, preview[1], JSON.parse(String(draft.content))),
        );
      const result = render(
        site,
        preview[2] || "/",
        url.origin,
        "/admin/preview/" + preview[1],
      );
      return new Response(result.html, {
        status: result.status,
        headers: { ...htmlHeaders, ...privateHeaders },
      });
    }
    requireThat(write, "Unknown endpoint", 404);
    if (path === "/api/admin/import") {
      const { id, site: raw, dryRun } = await req.json();
      requireThat(id === release.id, conflict, 409);
      const restored = validated(Site, raw);
      const content = JSON.stringify(restored);
      requireThat(
        new TextEncoder().encode(content).length < 900000,
        "Backup exceeds the snapshot limit",
        413,
      );
      if (dryRun === true) return json({ ok: true });
      requireThat(dryRun === false, "Confirm the restore first");
      await checkMedia(restored, db);
      const result = await db
        .prepare(
          "INSERT INTO releases(parent,created,note,content) SELECT ?,?,?,? WHERE (SELECT MAX(id) FROM releases)=?",
        )
        .bind(id, Date.now(), "Imported backup", content, id)
        .run();
      requireThat(result.meta.changes, conflict, 409);
      return json({ ok: true });
    }
    const {
      id,
      key,
      value,
      version,
      restore,
    }: {
      id: number;
      key: string;
      value: unknown;
      version: number;
      restore?: number;
    } = await req.json();
    requireThat(id === release.id, conflict, 409);
    const latest = "(SELECT MAX(id) FROM releases)";
    if (path === "/api/admin/restore") {
      const old = await db
        .prepare("SELECT content FROM releases WHERE id=?")
        .bind(restore)
        .first();
      requireThat(old, "Release unavailable", 404);
      await checkMedia(validated(Site, JSON.parse(String(old.content))), db);
      const result = await db
        .prepare(
          `INSERT INTO releases(parent,created,note,content) SELECT ?,?,?,? WHERE ${latest}=?`,
        )
        .bind(id, Date.now(), "Restored #" + restore, old.content, id)
        .run();
      requireThat(result.meta.changes, conflict, 409);
      return json({ ok: true });
    }
    requireThat(
      validKey(key) && Number.isSafeInteger(version) && version >= 0,
      "Invalid entry",
    );
    const match = `${latest}=? AND COALESCE((SELECT version FROM drafts WHERE key=?),0)=?`;
    if (path === "/api/admin/discard") {
      const discarded = await db
        .prepare(
          "DELETE FROM drafts WHERE key=? AND version=? AND " + latest + "=?",
        )
        .bind(key, version, id)
        .run();
      requireThat(discarded.meta.changes, conflict, 409);
      return json({ ok: true });
    }
    if (path === "/api/admin/save") {
      const entry = validated<unknown>(
        Object.hasOwn(fields, key)
          ? fields[key as keyof typeof fields]
          : Project,
        value,
      );
      const candidate = validated(Site, applyDraft(site, key, entry));
      await checkMedia(candidate, db);
      const next = Math.max(version + 1, Date.now());
      const result = await db
        .prepare(`INSERT OR REPLACE INTO drafts SELECT ?,?,? WHERE ${match}`)
        .bind(key, next, JSON.stringify(entry), id, key, version)
        .run();
      requireThat(result.meta.changes, conflict, 409);
      return json({ version: next });
    }
    if (path === "/api/admin/publish") {
      const draft = await db
        .prepare("SELECT content FROM drafts WHERE key=? AND version=?")
        .bind(key, version)
        .first();
      requireThat(draft, conflict, 409);
      const candidate = validated(
        Site,
        applyDraft(site, key, JSON.parse(String(draft.content))),
      );
      await checkMedia(candidate, db);
      const content = JSON.stringify(candidate);
      requireThat(
        new TextEncoder().encode(content).length < 900000,
        "Content snapshot exceeds 900 KB",
        413,
      );
      // A release is immutable. Its monotonically increasing ID is the public pointer.
      const [result] = await db.batch([
        db
          .prepare(
            `INSERT INTO releases(parent,created,note,content) SELECT ?,?,?,? WHERE ${match}`,
          )
          .bind(id, Date.now(), "Published " + key, content, id, key, version),
        db
          .prepare(
            "DELETE FROM drafts WHERE key=? AND version=? AND changes()=1",
          )
          .bind(key, version),
      ]);
      requireThat(result.meta.changes, conflict, 409);
      return json({ ok: true });
    }
    throw json({ error: "Unknown endpoint" }, 404);
  }
  const isPreview = url.hostname.endsWith(".iamzubair6-github-io.pages.dev");
  if (isPreview && path === "/robots.txt")
    return new Response("User-agent: *\nDisallow: /\n");
  if (path === "/robots.txt")
    return new Response(
      "User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /auth/\nSitemap: " +
        url.origin +
        "/sitemap.xml",
    );
  if (path === "/sitemap.xml") {
    const routes = [
      "/",
      "/work",
      ...site.pages.filter((p) => p.visible).map((p) => "/p/" + p.slug),
      ...site.order
        .filter((k) => !site.projects[k].archived)
        .map((k) => "/work/" + k),
    ];
    return new Response(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        routes
          .map(
            (route) =>
              "<url><loc>" + escape(url.origin + route) + "</loc></url>",
          )
          .join("") +
        "</urlset>",
      { headers: { "Content-Type": "application/xml" } },
    );
  }
  const headers = {
    ...htmlHeaders,
    "Cache-Control": "no-cache",
    ...(isPreview ? { "X-Robots-Tag": "noindex, nofollow" } : {}),
    ETag: `W/"${BUNDLE["main.ts"].split("/").pop()}-${BUNDLE["site.css"].split("/").pop()}-${release.id}-${encodeURIComponent(path)}"`,
  };
  if (req.headers.get("If-None-Match") === headers.ETag)
    return new Response(null, { status: 304, headers });
  const result = render(site, path, url.origin);
  return new Response(result.html, { status: result.status, headers });
}
export default {
  async fetch(req: Request, env: Env) {
    try {
      return await handle(req, env);
    } catch (error) {
      if (error instanceof Response) return error;
      console.error(String(error));
      return json(
        { error: "Storage unavailable. Retry without closing this tab." },
        503,
      );
    }
  },
};
