import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1100, height: 700 },
    deviceScaleFactor: 0.66,
  });
  await page.goto("http://127.0.0.1:8788/");
  await page.waitForSelector(".scene.ready");
  const points = await page.evaluate(() =>
    ["#intro", "#projects", "#about", "#work", "#contact"].map(
      (id) => document.querySelector(id)!.getBoundingClientRect().top,
    ),
  );
  for (const [i, pos] of [0.44, 0.69, 1.32, 1.68, 2.35, 3.4, 3.9].entries()) {
    const k = Math.floor(pos);
    await page.evaluate(
      (y) => scrollTo({ top: y, behavior: "instant" }),
      points[k] + (points[k + 1] - points[k]) * (pos - k),
    );
    await page.waitForTimeout(650);
    await page.screenshot({ path: ".portfolio/review/frame" + i + ".png" });
  }
} finally {
  await browser.close();
}
