import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { githubHtml } from "../github-render.ts";
import { cmsOrigin, githubOrigin, published } from "../published.ts";
import { canonicalUrl, publicPaths, sitemap } from "../seo.ts";
import { render } from "../server/render.ts";
import { Site, fields } from "../server/schema.ts";

const site = Site.parse(
  JSON.parse(await readFile(".portfolio/seed.json", "utf8")),
);
const html = (path: string) => githubHtml(published(site, 1), path);
function data(markup: string) {
  const json = markup.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  )?.[1];
  assert.ok(json);
  return JSON.parse(json)["@graph"];
}
const titles = new Set<string>(),
  descriptions = new Set<string>();
const urls = publicPaths(site, true);
for (const path of urls) {
  const canonical = canonicalUrl(path);
  assert.ok(sitemap(site).includes("<loc>" + canonical + "</loc>"));
  const page = html(path);
  assert.equal(page.match(/<h1>/g)?.length, 1);
  assert.doesNotMatch(page, /<img\b(?![^>]+\balt="[^"]+")[^>]*>/);
  for (const markup of [page, render(site, path, cmsOrigin, "", {}).html]) {
    assert.ok(markup.includes('rel="canonical" href="' + canonical + '"'));
    assert.ok(markup.includes('property="og:url" content="' + canonical + '"'));
    assert.ok(
      markup.includes('name="twitter:card" content="summary_large_image"'),
    );
    const [, person, web, trail] = data(markup);
    assert.equal(web.url, canonical);
    assert.equal(person.name, site.profile.name);
    assert.ok(web.name && web.description);
    titles.add(web.name);
    descriptions.add(web.description);
    if (path === "/") assert.equal(web.mainEntity["@id"], person["@id"]);
    else assert.equal(trail.itemListElement.at(-1).item, canonical);
  }
}
assert.equal(
  data(html("/work/maison"))[2].description,
  site.projects.maison.contribution,
);
assert.equal(titles.size, urls.length);
assert.equal(descriptions.size, urls.length);
for (const page of [
  html("/404"),
  render(site, "/", cmsOrigin, "/admin/preview/profile", {}).html,
  render(
    site,
    "/",
    "https://studio-review.iamzubair6-github-io.pages.dev",
    "",
    {},
  ).html,
]) {
  assert.match(page, /noindex/);
  assert.doesNotMatch(page, /rel="canonical"|ld\+json/);
}
site.pages = fields.pages.parse([
  {
    slug: "writing",
    title: "Notes",
    body: "Hello",
    description: "News",
    visible: true,
    seoTitle: "Custom title",
    seoDescription: "</script><script>alert(1)</script>",
  },
]);
const custom = html("/p/writing");
assert.ok(custom.includes("<title>Custom title</title>"));
assert.ok(!custom.includes("<script>alert"));
assert.equal(data(custom)[2].description, site.pages[0].seoDescription);
site.pages[0].noIndex = true;
site.projects.maison.noIndex = true;
site.projects.ouropero.archived = true;
assert.doesNotMatch(sitemap(site), /writing|maison|ouropero/);
assert.match(html("/p/writing"), /noindex/);
assert.match(html("/work/maison"), /noindex/);
assert.equal(render(site, "/work/ouropero", githubOrigin, "", {}).status, 404);
site.projects.maison.noIndex = false;
site.projects.maison.cover = "/media/01234567-1234-1234-1234-123456789abc";
assert.equal(
  data(html("/work/maison"))[2].image,
  cmsOrigin + site.projects.maison.cover,
);
console.log(
  "SEO checks passed for canonical URLs, metadata, structured data, previews, sitemap exclusions and uploaded images.",
);
