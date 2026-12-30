import "./auth.ts";
import { flow } from "./flow.ts";
import { chromium, webkit } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = ".portfolio/review/";
await mkdir(dir, { recursive: true });
const server = spawn(process.execPath, ["portfolio/local.ts", "--test"], {
  stdio: ["ignore", "pipe", "inherit"],
});
const base = "http://127.0.0.1:8792";
let browser;
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Server stopped");
    }),
  ]);
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  await flow(browser, base, dir);
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir, size: { width: 1152, height: 720 } },
  });
  const errors: string[] = [];
  page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 220));
  });
  assert.equal((await page.goto(base))!.status(), 200);
  await page.waitForSelector(".scene.ready");
  await page.waitForSelector('link[rel="icon"][href^="data:image/png"]', {
    state: "attached",
  });
  await page.waitForSelector('link[rel="icon"][href$="favicon.svg"]', {
    state: "attached",
  });
  await page.waitForTimeout(150);
  await page.screenshot({ path: dir + "desktop.png" });
  console.log(
    "Local Chrome lab",
    await page.evaluate(() => ({
      loadMs: (
        performance.getEntriesByType(
          "navigation",
        )[0] as PerformanceNavigationTiming
      ).loadEventEnd,
      bytes: performance
        .getEntriesByType("resource")
        .reduce((n, r) => n + (r as PerformanceResourceTiming).transferSize, 0),
    })),
  );
  await page.mouse.move(970, 360);
  await page.waitForTimeout(380);
  await page.mouse.move(65, 600, { steps: 8 });
  const travel = async (id: string, ms: number) =>
    page.evaluate(
      ({ id, ms }) =>
        new Promise<void>((resolve) => {
          const y = scrollY,
            dist = document.querySelector(id)!.getBoundingClientRect().top;
          const start = performance.now();
          function frame(t: number) {
            const f = Math.max(0, Math.min(1, (t - start) / ms));
            scrollTo({
              top: Math.round(y + (dist * (1 - Math.cos(f * Math.PI))) / 2),
              behavior: "instant",
            });
            if (f < 1) requestAnimationFrame(frame);
            else resolve();
          }
          requestAnimationFrame(frame);
        }),
      { id, ms },
    );
  await travel("#projects", 2850);
  await page.waitForTimeout(450);
  await page.screenshot({ path: dir + "work.png" });
  await page.locator(".row").nth(1).hover();
  await page.waitForTimeout(700);
  assert.equal(
    await page.locator(".cover").getAttribute("href"),
    base + "/work/ouropero",
  );
  await page.locator(".row").first().focus();
  assert.equal(
    await page.locator(".cover").getAttribute("href"),
    base + "/work/maison",
  );
  await travel("#about", 2000);
  await page.waitForTimeout(450);
  await travel("#work", 1400);
  await page.waitForTimeout(450);
  await travel("#contact", 2450);
  await page.waitForTimeout(600);
  const video = page.video()!;
  await page.close();
  await video.saveAs(dir + "interaction.webm");
  await video.delete();
  assert.equal(errors.length, 0, errors.join("\n"));
  for (const width of [320, 390, 414, 768, 1440, 1920]) {
    const device = await browser.newPage({
      viewport: { width, height: width < 500 ? 844 : 900 },
      hasTouch: width < 768,
    });
    await device.goto(base);
    await device.waitForSelector(".scene.ready", { timeout: 5000 });
    assert.equal(
      await device.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    if (width === 390) {
      await device.waitForTimeout(1300);
      await device.screenshot({ path: dir + "mobile.png" });
      await device.locator(".menu").tap();
      assert.ok(await device.locator("nav").isVisible());
      await device.locator(".menu").tap();
      await device.locator(".motion").tap();
      assert.equal(
        await device.locator(".motion").getAttribute("aria-pressed"),
        "true",
      );
    }
    await device.close();
  }
  const navigation = await browser.newPage();
  navigation.on("pageerror", (e) => errors.push(e.message));
  await navigation.goto(base + "/work");
  await navigation.locator(".row").first().click();
  await navigation.waitForURL("**/work/maison");
  await navigation.waitForTimeout(850);
  assert.equal(errors.length, 0, errors.join("\n"));
  await navigation.close();
  const reduced = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 900 },
  });
  await reduced.goto(base);
  assert.ok(!(await reduced.locator("canvas").isVisible()));
  await reduced.screenshot({ path: dir + "reduced.png" });
  const fallback = await browser.newPage({ javaScriptEnabled: false });
  for (const path of [
    "/",
    "/work",
    "/work/maison",
    "/sitemap.xml",
    "/robots.txt",
    "/assets/RESUME_ZUBAIR_RAHMAN.pdf",
  ])
    assert.equal((await fallback.request.get(base + path))!.status(), 200);
  assert.equal((await fallback.goto(base + "/work/missing"))!.status(), 404);
  await fallback.goto(base + "/work/maison");
  assert.equal(await fallback.locator("h1").innerText(), "Maison");
  await fallback.screenshot({ path: dir + "case.png" });
  await browser.close();
  browser = await webkit.launch();
  const phone = await browser.newPage({
    viewport: { width: 414, height: 896 },
    isMobile: true,
    hasTouch: true,
  });
  await phone.goto(base);
  await phone.waitForTimeout(500);
  assert.equal(
    await phone.evaluate(() => document.documentElement.scrollWidth),
    414,
  );
  await phone.screenshot({ path: dir + "webkit.png" });
  await phone.locator(".menu").tap();
  await phone.locator("nav a").first().tap();
  assert.ok(phone.url().endsWith("#projects"));
  console.log(
    "Six Chrome widths, reduced motion, routing, JS off and mobile WebKit passed",
  );
} finally {
  await browser?.close();
  server.kill();
}
