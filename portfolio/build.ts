import sharp from "sharp";
import { favicon } from "./mark.ts";
import { build } from "esbuild";
import fs from "node:fs/promises";
import { basename } from "node:path";
import { Site } from "./server/schema.ts";
const dest = process.argv.includes("--release")
  ? await fs.mkdtemp(".portfolio/deploy-")
  : ".portfolio/site";
if (dest !== ".portfolio/site")
  await fs.writeFile(".portfolio/deploy-target", dest);
await fs.mkdir(dest + "/assets", { recursive: true });
// Read the original project data without executing the old UI or shipping unused images.
await build({
  entryPoints: ["portfolio/seed.ts"],
  outfile: ".portfolio/seed.mjs",
  format: "esm",
  bundle: true,
  plugins: [
    {
      name: "asset-paths",
      setup(builder) {
        builder.onLoad({ filter: /\.(png|webp|svg)$/ }, ({ path }) => ({
          contents:
            "export default " + JSON.stringify("/assets/" + basename(path)),
        }));
      },
    },
  ],
});
const site = Site.parse(
  (await import(new URL("../.portfolio/seed.mjs", import.meta.url).href))
    .default,
);
await fs.writeFile(".portfolio/seed.json", JSON.stringify(site, null, 2));
for (const path of [
  site.profile.resume,
  ...Object.values(site.projects).map((p) => p.cover),
])
  await fs.copyFile("src" + path, dest + path);
for (const { cover } of Object.values(site.projects)) {
  const img = sharp("src" + cover);
  await img
    .clone()
    .resize(1200, 675, { fit: "cover" })
    .webp({ quality: 85 })
    .toFile(dest + cover + ".preview.webp");
  await img
    .clone()
    .resize(228, 144, { fit: "cover" })
    .webp({ quality: 80 })
    .toFile(dest + cover + ".thumb.webp");
}
await fs.writeFile(dest + "/assets/favicon.svg", favicon);
for (const [source, file, name] of [
  [
    "@fontsource-variable/space-grotesk",
    "space-grotesk-latin-wght-normal",
    "space",
  ],
  ["@fontsource/ibm-plex-mono", "ibm-plex-mono-latin-400-normal", "plex"],
]) {
  const root = "portfolio/node_modules/" + source;
  await fs.copyFile(
    root + "/files/" + file + ".woff2",
    dest + "/assets/" + name + ".woff2",
  );
  await fs.copyFile(
    root + "/LICENSE",
    dest + "/assets/" + name + "-license.txt",
  );
}
for (const file of ["dusk.webp", "mobile-dusk.webp"])
  await fs.copyFile("portfolio/client/" + file, dest + "/assets/" + file);
const result = await build({
  entryPoints: [
    "portfolio/client/main.ts",
    "portfolio/client/admin.tsx",
    "portfolio/client/site.css",
    "portfolio/client/editor.css",
  ],
  format: "esm",
  splitting: true,
  jsx: "automatic",
  bundle: true,
  minify: true,
  metafile: true,
  entryNames: "[name]-[hash]",
  chunkNames: "[name]-[hash]",
  external: ["/assets/*"],
  outdir: dest + "/assets",
  target: "es2020",
});
const paths = Object.fromEntries(
  Object.entries(result.metafile.outputs)
    .filter(([, v]) => v.entryPoint)
    .map(([key, v]) => [basename(v.entryPoint!), key.slice(dest.length)]),
);
await build({
  entryPoints: ["portfolio/server/worker.ts"],
  bundle: true,
  minify: true,
  format: "esm",
  outfile: dest + "/_worker.js",
  define: { BUNDLE: JSON.stringify(paths) },
  target: "es2022",
});
await fs.writeFile(
  dest + "/_routes.json",
  JSON.stringify({ version: 1, include: ["/*"], exclude: ["/assets/*"] }),
);
console.log("Built portfolio", paths);
