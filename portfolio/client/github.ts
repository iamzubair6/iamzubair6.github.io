import { publicFeed } from "../published.ts";

// Start with the complete HTML served by GitHub. Only load the renderer if
// the owner published something after the last code deployment.
async function refresh() {
  const path = location.pathname.replace(/\/(?:index\.html)?$/, "") || "/";
  if (!/^\/(?:work(?:\/[a-z0-9-]+)?|p\/[a-z0-9-]+)?$/.test(path)) return;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const since = Number(document.body.dataset.release);
    const response = await fetch(publicFeed + "?since=" + since, {
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: controller.signal,
    });
    if (response.status !== 200) return;
    const { readSnapshot, githubHtml } = await import("../github-render.ts");
    const data = readSnapshot(await response.json());
    if (data.release <= since) return;
    const html = githubHtml(data, path, {
      "main.ts": "/assets/unused.js",
      "site.css": "/assets/unused.css",
    });
    const doc = new DOMParser().parseFromString(html, "text/html");
    if (!doc.querySelector("#main")) return;
    document.title = doc.title;
    document.head
      .querySelectorAll(
        'meta[name=description],meta[property^="og:"],link[rel=canonical],meta[name=robots]',
      )
      .forEach((el) => el.remove());
    document.head.append(
      ...doc.head.querySelectorAll(
        'meta[name=description],meta[property^="og:"],link[rel=canonical],meta[name=robots]',
      ),
    );
    document.body.replaceWith(doc.body);
    if (location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  } catch {
    /* Offline or incompatible update: keep the last validated build. */
  } finally {
    clearTimeout(timeout);
  }
}
void refresh().then(() => import("./main.ts"));
