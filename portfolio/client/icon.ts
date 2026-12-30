import { paths } from "../mark.ts";
export function animateIcon() {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!link || !ctx || !window.Path2D || !ctx.roundRect) return () => {};
  const still = link.href;
  const elements = paths.map((p) => new Path2D(p));
  // One short sweep on arrival, then release the animation frame entirely.
  let frame = 0,
    last = -100;
  const start = performance.now();

  function finish() {
    cancelAnimationFrame(frame);
    link!.href = still;
  }
  function draw(now: number) {
    const ms = now - start;
    if (
      document.hidden ||
      ms > 1500 ||
      document.body.classList.contains("paused")
    ) {
      finish();
      return;
    }
    frame = requestAnimationFrame(draw);
    if (ms - last < 65) return;
    last = ms;
    const g = ctx!;
    g.resetTransform();
    g.clearRect(0, 0, 64, 64);
    g.scale(0.8, 0.8);
    g.fillStyle = "#071326";
    g.beginPath();
    g.roundRect(0, 0, 80, 80, 18);
    g.fill();
    g.translate(5, 18);
    const x = (ms / 1500) * 140 - 34;
    elements.forEach((path, index) => {
      const tint = index ? "#78b7ff" : "#f6f9ff";
      const shine = g.createLinearGradient(x - 16, 8, x + 12, 22);
      shine.addColorStop(0, tint);
      shine.addColorStop(0.49, index ? "#fff" : "#5fb3ff");
      shine.addColorStop(1, tint);
      g.save();
      g.translate(0, (index ? 1 : -1) * Math.sin((ms * Math.PI) / 1500) * 4);
      g.fillStyle = shine;
      g.fill(path);
      g.restore();
    });
    link!.href = canvas.toDataURL("image/png");
  }
  frame = requestAnimationFrame(draw);
  return finish;
}
