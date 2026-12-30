import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import { Site, mediaIn, galleryKeys } from "../server/schema.ts";
import type { SiteData } from "../server/schema.ts";
async function checksum(data: Uint8Array) {
  const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(data));
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
function references(site: SiteData) {
  const refs = new Set([site.profile.resume]);
  for (const p of Object.values(site.projects)) {
    refs.add(p.cover);
    for (const k of galleryKeys)
      if (p[`gallery${k}`]) refs.add(p[`gallery${k}`]);
  }
  return refs;
}
async function file(path: string) {
  const result = await fetch(path, { cache: "no-store" });
  if (!result.ok) throw Error("Could not read a referenced file.");
  return new Uint8Array(await result.arrayBuffer());
}
export async function download() {
  const response = await fetch("/api/admin/export");
  if (!response.ok) throw Error("Sign in again before exporting.");
  const { site, release } = await response.json();
  const files: Record<string, Uint8Array> = {};
  const hashes: Record<string, string> = {};
  for (const path of references(Site.parse(site))) {
    const bytes = await file(path);
    files[path.slice(1)] = bytes;
    hashes[path] = await checksum(bytes);
  }
  files["manifest.json"] = strToU8(
    JSON.stringify({ format: 2, release, hashes, site }, null, 2),
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([new Uint8Array(zipSync(files, { level: 0 }))], {
      type: "application/zip",
    }),
  );
  a.download = "portfolio-" + release + ".zip";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
async function send(data: object | Blob) {
  const media = data instanceof Blob;
  const result = await fetch(media ? "/api/admin/media" : "/api/admin/import", {
    method: "POST",
    headers: {
      "X-Portfolio": "studio",
      "Content-Type": media ? data.type : "application/json",
    },
    body: media ? data : JSON.stringify(data),
  });
  const response = await result.json();
  if (!result.ok) throw Error(response.error || "Restore failed.");
  return response;
}
export async function restore(archive: File, id: number, existing: string[]) {
  if (archive.size > 125000000)
    throw Error("This backup is larger than 125 MB.");
  // Our archives store media without compression. Reject compressed or unexpected entries.
  let total = 0;
  const files = unzipSync(new Uint8Array(await archive.arrayBuffer()), {
    filter(entry) {
      total += entry.originalSize;
      if (
        entry.compression !== 0 ||
        entry.size !== entry.originalSize ||
        total > 125000000 ||
        !/^(manifest\.json|(assets|media)\/[\w.-]+)$/.test(entry.name)
      )
        throw Error("Unsupported backup file.");
      return true;
    },
  });
  const manifest = JSON.parse(strFromU8(files["manifest.json"]));
  if (manifest.format !== 2)
    throw Error("Choose a Portfolio studio ZIP backup.");
  const site = Site.parse(manifest.site);
  const refs = references(site);
  const uploads = mediaIn(site, true);
  for (const path of refs) {
    const data = files[path.slice(1)];
    if (!data || (await checksum(data)) !== manifest.hashes[path])
      throw Error("Backup integrity check failed.");
    if (path.startsWith("/assets/") || existing.includes(path.slice(7))) {
      if ((await checksum(await file(path))) !== manifest.hashes[path])
        throw Error(
          "A file differs from the backup. Restore with the matching code release.",
        );
    }
  }
  await send({ id, site, dryRun: true });
  if (
    !confirm(
      `Validated ${site.order.length} projects, ${site.pages.length} pages and ${refs.size} files. Publish as a new release? Your current release remains in History.`,
    )
  )
    return false;
  const replacements = new Map<string, string>();
  for (const [key, type] of uploads) {
    if (existing.includes(key)) continue;
    const response = await send(
      new Blob([new Uint8Array(files["media/" + key])], {
        type: type === "pdf" ? "application/pdf" : "image/webp",
      }),
    );
    replacements.set("/media/" + key, response.path);
  }
  const replace = (path: string) => replacements.get(path) ?? path;
  site.profile.resume = replace(site.profile.resume);
  for (const p of Object.values(site.projects)) {
    p.cover = replace(p.cover);
    for (const k of galleryKeys) p[`gallery${k}`] = replace(p[`gallery${k}`]);
  }
  await send({ id, site, dryRun: false });
  return true;
}
