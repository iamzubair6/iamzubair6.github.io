import { mkdir, writeFile, copyFile } from "node:fs/promises";
import { publicPaths, robots, sitemap } from "./seo.ts";
import { cmsOrigin, publicFeed } from "./published.ts";
import { githubHtml, readSnapshot } from "./github-render.ts";

export async function githubPages(out: string, assets: typeof BUNDLE) {
  // An unsuccessful build must leave the last good deployment in place.
  const response = await fetch(publicFeed, {
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok)
    throw Error("Cannot load published release: " + response.status);
  const snapshot = readSnapshot(await response.json());
  const paths = publicPaths(snapshot.site);
  for (const path of paths) {
    const dir = path === "/" ? out : out + path;
    await mkdir(dir, { recursive: true });
    await writeFile(dir + "/index.html", githubHtml(snapshot, path, assets));
  }
  await writeFile(out + "/404.html", githubHtml(snapshot, "/404", assets));
  await writeFile(out + "/sitemap.xml", sitemap(snapshot.site));
  await writeFile(out + "/robots.txt", robots);
  // Authentication stays on its registered HTTPS origin. No automatic navigation.
  await mkdir(out + "/admin", { recursive: true });
  await writeFile(
    out + "/admin/index.html",
    `<!doctype html>
 <html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <meta name="robots" content="noindex"><title>Portfolio studio</title><link rel="icon" href="/assets/favicon.svg">
 <link rel="stylesheet" href="${assets["site.css"]}"><style>body{display:grid;min-height:100svh;place-items:center;background:linear-gradient(#040a17ba,#040a17ea),url(/assets/dusk.webp) center/cover}main{padding:34px}h1{font-size:clamp(32px,5vw,50px);margin:20px 0}p{max-width:34ch}</style></head>
 <body><main><a href="/"><img width="54" alt="Portfolio home" src="/assets/favicon.svg"></a><h1>Portfolio studio</h1>
 <p>Sign in on the secure dashboard to edit your portfolio.</p><div class="actions"><a class="button solid" href="${cmsOrigin}/admin">Open dashboard ↗</a><a class="under" href="/">Back home</a></div></main></body></html>`,
  );
  await copyFile(
    "src/assets/RESUME_ZUBAIR_RAHMAN.pdf",
    out + "/assets/RESUME_ZUBAIR_RAHMAN-baab839b.pdf",
  );
  await copyFile(
    "googlefc1eb8b46959d430.html",
    out + "/googlefc1eb8b46959d430.html",
  );
  console.log(
    "Generated",
    paths.length,
    "public pages from CMS release",
    snapshot.release,
  );
}
