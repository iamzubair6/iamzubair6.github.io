import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
await mkdir(".portfolio/review", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
    });
    await page.route("**/*", (route) =>
      route.request().url().startsWith("http://127.0.0.1:4174/")
        ? route.continue()
        : route.abort(),
    );
    page.on("pageerror", (e) => console.error(e.message));
    await page.goto("http://127.0.0.1:4174/");
    await page.waitForTimeout(2200);
    console.log((await page.locator("body").innerText()).slice(0, 150));
    await page.screenshot({
      path: ".portfolio/review/original-" + width + ".png",
    });
    await page.close();
  }
} finally {
  await browser.close();
}
