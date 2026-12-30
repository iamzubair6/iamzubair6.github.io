import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
const server = spawn(process.execPath, ["portfolio/local.ts", "--test"], {
  stdio: ["ignore", "pipe", "inherit"],
});
const base = "http://127.0.0.1:8792";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Server stopped");
    }),
  ]);
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  page.on("console", (m) => {
    if (["warning", "error"].includes(m.type()))
      console.log(m.text().slice(0, 1300));
  });
  page.on("pageerror", (e) => console.log(e.message));
  const shot = async (name: string) =>
    page.screenshot({ path: ".portfolio/review/" + name + ".png" });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto(base);
    await page.waitForSelector(".scene.ready", { timeout: 8000 });
    await page.waitForTimeout(1800);
    await shot("new" + width);
    const poster = await page.locator("canvas").evaluate(
      (canvas) =>
        new Promise<string>((resolve, reject) => {
          let i = 0;
          function grab() {
            const src = (canvas as HTMLCanvasElement).toDataURL(
              "image/webp",
              0.78,
            );
            if (src.length > 28000) resolve(src);
            else if (++i > 20) reject(Error("No scene captured"));
            else requestAnimationFrame(grab);
          }
          requestAnimationFrame(grab);
        }),
    );
    await writeFile(
      "portfolio/client/" + (width === 390 ? "mobile-" : "") + "dusk.webp",
      Buffer.from(poster.split(",")[1], "base64"),
    );
    if (width === 1440)
      for (const name of ["projects", "about", "work", "contact"]) {
        await page.evaluate(
          (id) =>
            document
              .getElementById(id)!
              .scrollIntoView({ behavior: "instant" }),
          name,
        );
        await page.waitForTimeout(940);
        await shot(name);
      }
  }
} finally {
  await browser.close();
  server.kill();
}
