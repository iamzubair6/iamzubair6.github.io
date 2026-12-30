import { mkdir, writeFile, copyFile } from "node:fs/promises";
import { favicon } from "./mark.ts";

const origin = "https://iamzubair6-github-io.pages.dev";
const out = ".portfolio/github-pages";
const route = /^\/(?:work(?:\/[a-z0-9-]+)?|p\/[a-z0-9-]+|admin)?$/;
const paths = new Set(["/", "/work", "/admin"]);

// Prebuild the current public routes. The custom 404 handles pages added later.
try {
  const response = await fetch(origin + "/sitemap.xml", {
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw Error("Sitemap returned " + response.status);
  for (const match of (await response.text()).matchAll(
    /<loc>([^<]+)<\/loc>/g,
  )) {
    const url = new URL(match[1]);
    if (url.origin === origin && route.test(url.pathname))
      paths.add(url.pathname);
  }
} catch (error) {
  console.warn("Using built-in routes and the dynamic fallback.", error);
}

function page(path: string, fallback = false) {
  const target = origin + path;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <title>Zubair Rahman — Frontend Engineer</title>
  <link rel="icon" href="/favicon.svg">
  <link rel="canonical" href="${target}">
  <meta property="og:title" content="Zubair Rahman — Frontend Engineer">
  <meta property="og:image" content="${origin}/assets/dusk.webp">
  <meta property="og:url" content="${target}">
  <script>
    const target = new URL("${target}");
    ${
      fallback
        ? `const path = location.pathname.replace(/\\/$/, "");
    if (${route}.test(path)) target.pathname = path;`
        : ""
    }
    if (/^#[a-z0-9_-]+$/i.test(location.hash)) target.hash = location.hash;
    location.replace(target.href);
  </script>
  <noscript><meta http-equiv="refresh" content="0; url=${target}"></noscript>
  <style>body{margin:0;min-height:100svh;display:grid;place-items:center;background:#071326;color:#eef5ff;font:16px system-ui}a{color:inherit}</style>
</head>
<body><a href="${target}">Open ${path === "/admin" ? "Portfolio studio" : "Zubair Rahman’s portfolio"} ↗</a></body>
</html>`;
}

await mkdir(out + "/assets", { recursive: true });
for (const path of paths) {
  await mkdir(out + path, { recursive: true });
  await writeFile(
    out + path + (path === "/" ? "" : "/") + "index.html",
    page(path),
  );
}
await writeFile(out + "/404.html", page("/", true));
await writeFile(out + "/favicon.svg", favicon);
await writeFile(out + "/robots.txt", "User-agent: *\nAllow: /\n");
await copyFile(
  "src/assets/RESUME_ZUBAIR_RAHMAN.pdf",
  out + "/assets/RESUME_ZUBAIR_RAHMAN-baab839b.pdf",
);
await copyFile(
  "googlefc1eb8b46959d430.html",
  out + "/googlefc1eb8b46959d430.html",
);
console.log("Prepared GitHub Pages links for", paths.size, "routes.");
