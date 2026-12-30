import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
export async function flow(
  browser: import("playwright").Browser,
  base: string,
  dir: string,
) {
  const page = await browser.newPage({
    viewport: { width: 1320, height: 920 },
  });
  page.setDefaultTimeout(5000);
  page.on("pageerror", (error) => console.error(error.message));
  page.on("response", async (response) => {
    if (response.status() >= 400 && response.url().includes("/api/"))
      console.log(response.status(), await response.text().catch(() => ""));
  });
  const request = page.request;
  const post = (path: string, data: object) =>
    request.post(base + path, {
      data,
      headers: { Origin: base, "X-Portfolio": "studio" },
    });
  const state = async () =>
    (await request.get(base + "/api/admin/state")).json();
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const wait = (name: string) =>
    page.getByText(name, { exact: true }).first().waitFor();
  const anonymous = await browser.newPage();
  const publicGet = (path: string) => anonymous.request.get(base + path);
  for (const path of [
    "/api/admin/state",
    "/api/admin/export",
    "/admin/preview/maison/",
  ])
    assert.equal((await publicGet(path)).status(), 401);
  await page.goto(base + "/admin");
  await page
    .getByLabel("Owner key")
    .fill(await readFile(".portfolio/test-key", "utf8"));
  await click("Sign in");
  await wait("Overview");
  await page.screenshot({ path: dir + "studio.png" });
  await click("Projects");
  await page.getByLabel("Search projects").fill("Maison");
  assert.equal(await page.locator(".record").count(), 1);
  await click("Edit Maison");
  await wait("Private preview");
  await page.waitForTimeout(200);
  await page.screenshot({ path: dir + "editor.png" });
  await click("Duplicate");
  await page.getByLabel("URL ending").fill("copy-maison");
  await click("Create draft");
  await wait("Saved");
  const copy = await state();
  assert.equal(copy.drafts["copy-maison"].value.name, "Maison copy");
  assert.equal(copy.drafts.maison, undefined);
  await click("SEO");
  await page
    .getByLabel("Search title (optional)")
    .fill("A private search title");
  await page.getByLabel("Keep public but exclude").check();
  await wait("Saved");
  const searchDraft = (await state()).drafts["copy-maison"].value;
  assert.equal(searchDraft.seoTitle, "A private search title");
  assert.equal(searchDraft.noIndex, true);
  assert.ok(
    !(await (await publicGet("/api/published")).text()).includes(
      "A private search title",
    ),
  );
  page.once("dialog", (d) => d.accept());
  await click("Discard draft");
  await wait("All changes published");
  await click("Projects");
  await click("New project");
  await page.getByLabel("Project name").fill("Test case");
  await page.getByLabel("URL ending").fill("test-case");
  await page.getByLabel("Short description").fill("Testing a new project");
  await page.getByLabel("Technology stack").fill("TypeScript");
  await click("Create draft");
  await wait("Saved");
  assert.equal((await state()).drafts["test-case"].value.name, "Test case");
  assert.equal((await publicGet("/work/test-case")).status(), 404);
  page.once("dialog", (d) => d.accept());
  await click("Discard draft");
  await wait("All changes published");
  await click("Navigation");
  await page.getByLabel("Label", { exact: true }).first().fill("Selected");
  await wait("Saved");
  await click("Private preview");
  await page
    .frameLocator("iframe")
    .locator("nav")
    .getByText("Selected")
    .waitFor();
  assert.ok(!(await (await publicGet("/")).text()).includes(">Selected</a>"));
  await click("Edit");
  page.once("dialog", (d) => d.accept());
  await click("Discard draft");
  await wait("All changes published");
  await click("Projects");
  await click("Edit Maison");
  const original = await state();
  assert.equal(original.id, 1);
  const other = {
    id: 1,
    key: "ouropero",
    version: 0,
    value: { ...original.site.projects.ouropero, name: "Other draft" },
  };
  assert.equal((await post("/api/admin/save", other)).status(), 200);
  assert.equal((await post("/api/admin/save", other)).status(), 409);
  assert.equal(
    (
      await post("/api/admin/save", {
        ...other,
        key: "nope",
        value: { ...other.value, live: "javascript:alert(1)" },
      })
    ).status(),
    422,
  );
  assert.equal(
    (await post("/api/admin/media", Buffer.alloc(1000001))).status(),
    413,
  );
  assert.equal(
    (await request.post(base + "/api/admin/save", { data: other })).status(),
    403,
  );
  const endpoint = base + "/api/published";
  const feed = await anonymous.request.get(endpoint);
  assert.equal(
    feed.headers()["access-control-allow-origin"],
    "https://iamzubair6.github.io",
  );
  assert.ok(!feed.headers()["access-control-allow-credentials"]);
  assert.ok(!(await feed.text()).includes("Other draft"));
  assert.equal(
    (await anonymous.request.get(endpoint + "?since=1")).status(),
    204,
  );
  assert.equal((await post("/api/published", {})).status(), 403);
  await page.getByLabel("Name", { exact: true }).fill("Private Maison");
  await wait("Saved");
  await click("Media");
  await page
    .locator("input[type=file]")
    .setInputFiles("src/assets/ouropero.png");
  await page.waitForSelector('.media img[src^="/media/"]');
  await wait("Saved");
  const draft = (await state()).drafts.maison;
  const img = draft.value.cover;
  assert.equal((await publicGet(img)).status(), 404);
  assert.equal((await request.get(base + img)).status(), 200);
  await click("Private preview");
  const frame = page.frameLocator("iframe");
  await frame.getByRole("heading", { name: "Private Maison" }).waitFor();
  await click("Mobile width");
  assert.equal(await page.locator("iframe").getAttribute("width"), "390");
  assert.ok(
    !(await (await publicGet("/work/maison")).text()).includes(
      "Private Maison",
    ),
  );
  const time = performance.now();
  await click("Publish");
  await wait("View ↗");
  await anonymous.goto(base + "/work/maison");
  assert.equal(await anonymous.locator("h1").innerText(), "Private Maison");
  console.log(
    "Publish to signed-out page (ms)",
    Math.round(performance.now() - time),
  );
  assert.equal((await publicGet(img)).status(), 200);
  assert.ok(!(await (await publicGet("/work")).text()).includes("Other draft"));
  const live = await state();
  assert.equal(live.id, 2);
  const freshFeed = await (
    await anonymous.request.get(endpoint + "?since=1")
  ).json();
  assert.equal(freshFeed.site.projects.maison.name, "Private Maison");
  assert.equal(
    freshFeed.site.projects.ouropero.name,
    original.site.projects.ouropero.name,
  );
  assert.deepEqual(Object.keys(freshFeed), ["release", "site"]);
  assert.ok(live.drafts.ouropero && !live.drafts.maison);
  assert.equal(
    (
      await post("/api/admin/publish", {
        ...other,
        version: live.drafts.ouropero.version,
      })
    ).status(),
    409,
  );
  await click("Media library");
  assert.ok((await page.locator(".library img").count()) >= 8);
  await click("History");
  const download = page.waitForEvent("download", { timeout: 12000 });
  await click("Download backup");
  const file = await download;
  const backupPath = await file.path();
  assert.ok(backupPath);
  assert.ok((await readFile(backupPath)).length > 100000);

  page.once("dialog", (d) => d.accept());
  await click("Restore");
  await wait("Restored");
  await anonymous.reload();
  assert.equal(await anonymous.locator("h1").innerText(), "Maison");
  assert.equal((await publicGet(img)).status(), 404);
  assert.deepEqual((await state()).site, original.site);
  await click("History");
  page.once("dialog", (d) => d.accept());
  await page.locator(".backup input").setInputFiles(backupPath);
  await wait("Imported backup");
  assert.equal((await state()).site.projects.maison.name, "Private Maison");
  assert.equal((await publicGet(img)).status(), 200);
  const restored = await state();
  assert.equal(
    (
      await post("/api/admin/restore", { id: restored.id, restore: 1 })
    ).status(),
    200,
  );
  await page.reload();
  await wait("Overview");
  const fresh = await state();
  const custom = {
    slug: "services",
    title: "Services",
    description: "Studio work",
    body: "This is private.\n\n<em>Escaped</em>",
    visible: true,
  };
  const draftPage = await post("/api/admin/save", {
    id: fresh.id,
    key: "pages",
    version: 0,
    value: [custom],
  });
  assert.equal(draftPage.status(), 200);
  const version = (await draftPage.json()).version;
  assert.equal((await publicGet("/p/services")).status(), 404);
  const preview = await request.get(base + "/admin/preview/pages/p/services");
  assert.equal(preview.status(), 200);
  assert.ok((await preview.text()).includes("&lt;em&gt;Escaped&lt;/em&gt;"));
  assert.equal(
    (
      await post("/api/admin/publish", { id: fresh.id, key: "pages", version })
    ).status(),
    200,
  );
  assert.equal((await publicGet("/p/services")).status(), 200);
  assert.ok(
    (await (await publicGet("/sitemap.xml")).text()).includes("/p/services"),
  );
  assert.equal(
    (
      await post("/api/admin/restore", { id: (await state()).id, restore: 1 })
    ).status(),
    200,
  );
  await page.reload();
  await wait("Overview");
  console.log(
    "ZIP integrity, import, custom pages, private previews and sitemap passed",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Studio menu");
  await click("Projects");
  await click("Edit Maison");
  await page.screenshot({ path: dir + "editor-mobile.png" });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await click("Studio menu");
  await click("Drafts");
  await page.locator(".record").first().click();
  await page.getByText("Discard draft", { exact: true }).waitFor();
  page.once("dialog", (d) => d.accept());
  await click("Discard draft");
  await wait("All changes published");
  await click("Studio menu");
  await click("Sign out");
  await wait("Sign in");
  assert.equal((await request.get(base + "/api/admin/state")).status(), 401);
  await anonymous.close();
  await page.close();
  console.log(
    "Private preview, upload, isolation, conflict, publish, rollback, sign-out passed",
  );
}
