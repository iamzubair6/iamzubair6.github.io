import { animateIcon } from "./icon.ts";
const find = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
const menu = find<HTMLButtonElement>(".menu"),
  nav = find("nav"),
  cover = find<HTMLAnchorElement>(".cover"),
  stage = find(".scene");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const animate = () =>
  !motion.matches && document.body.dataset.motion === "true";
document.body.classList.add("js");
menu.hidden = !nav.childElementCount;
function toggle(open: boolean) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.textContent = open ? "Close" : "Menu";
}
menu.onclick = () => toggle(!nav.classList.contains("open"));
nav.onclick = () => toggle(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    toggle(false);
    menu.focus();
  }
});
const copy = find("button.copy");
if (navigator.clipboard) {
  copy.hidden = false;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(find(".email").innerText);
      copy.textContent = "Copied!";
    } catch {
      copy.textContent = "Select email to copy";
    }
    setTimeout(() => (copy.textContent = "Copy email"), 2500);
  };
}
const rows = document.querySelectorAll<HTMLAnchorElement>(".row");
let ticket = 0;
function select(row: HTMLAnchorElement) {
  const id = ++ticket;
  if (cover.href === row.href) return;
  const image = new Image();
  image.src = row.dataset.cover!;
  image.alt = row.dataset.alt!;
  image.width = 1200;
  image.height = 675;
  const apply = () => {
    if (id !== ticket) return;
    rows.forEach((r) => r.classList.toggle("active", r === row));
    cover.href = row.href;
    cover.querySelector("img")!.replaceWith(image);
    cover.querySelector("span")!.textContent = row.dataset.stack!;
    if (animate())
      image.animate(
        [
          { opacity: 0.35, transform: "rotateY(-9deg) translateY(9px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 380, easing: "cubic-bezier(.16,1,.3,1)" },
      );
  };
  if (image.complete) apply();
  else image.onload = apply;
}
let active: HTMLAnchorElement | undefined;
for (const row of rows) {
  row.onfocus = () => {
    active = row;
    select(row);
  };
  row.onpointermove = (e) => {
    if (e.pointerType === "mouse" && row !== active) {
      active = row;
      select(row);
    }
  };
}
rows[0]?.classList.add("active");
const sections = Array.from(
  document.querySelectorAll<HTMLElement>(
    "#intro,#projects,#about,#work,#contact",
  ),
);
const edges = () =>
  sections.map((node, i) =>
    i ? node.getBoundingClientRect().top + scrollY : 0,
  );
let points = edges();
const clock = find("time");
if (clock) {
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const update = () => (clock.textContent = format.format(new Date()));
  update();
  setInterval(update, 1000);
}
let engine: ReturnType<typeof import("./scene.ts").setup> | undefined;
function scroll() {
  document.body.classList.toggle("scrolled", scrollY > 60);
  if (!stage) return;
  const last = points.length - 1;
  let i = 0;
  while (i < last && scrollY >= points[i + 1]) i++;
  const end =
    i + 1 === last
      ? Math.min(
          points[last],
          document.documentElement.scrollHeight - innerHeight,
        )
      : points[i + 1];
  const fraction =
    i === last
      ? 0
      : Math.min(
          1,
          Math.max(0, (scrollY - points[i]) / (end - points[i] || 1)),
        );
  const s = i + fraction;
  // Keep the work list readable as the camera exits the mechanism.
  const dim = Math.max(0, Math.min(1, (s - 0.95) / 0.28, (1.94 - s) / 0.26));
  stage.style.setProperty("--shade", String(dim * 0.72));
  if (!document.body.classList.contains("paused"))
    engine?.seek(s <= 1 ? s : 1 + (3 * (s - 1)) / (last - 1));
  const chapter = Math.max(
    1,
    Math.round(s <= 1 ? s : 1 + (3 * (s - 1)) / (last - 1)),
  );
  find(".tracker b").textContent = "0" + chapter;
  find(".tracker i").style.setProperty(
    "--portion",
    String(0.06 + (0.94 * s) / last),
  );
  for (const link of nav.querySelectorAll("a")) {
    if (link.hash === "#" + sections[Math.round(s)]?.id)
      link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
new ResizeObserver(() => {
  points = edges();
  scroll();
}).observe(document.body);
window.addEventListener("scroll", scroll, { passive: true });
scroll();
let cleanup: (() => void) | undefined,
  epoch = 0;
async function mount() {
  const run = ++epoch;
  cleanup?.();
  if (!animate()) return;
  const { enhance } = await import("./motion.ts");
  if (run !== epoch) return;
  const stopIcon = animateIcon();
  let stopMotion = enhance();
  const stop = () => {
    stopIcon();
    stopMotion();
    document.body.classList.remove("paused");
  };
  cleanup = stop;
  if (!stage) return;
  const pause = find<HTMLButtonElement>(".motion");
  try {
    const { setup } = await import("./scene.ts");
    if (run !== epoch) return;
    engine = setup(stage, find<HTMLCanvasElement>("canvas"));
    scroll();
    pause.hidden = false;
    function toggleMotion(paused: boolean) {
      if (paused) stopMotion();
      else if (document.body.classList.contains("paused"))
        stopMotion = enhance();
      engine?.pause(paused);
      pause.setAttribute("aria-pressed", String(paused));
      pause.lastChild!.textContent = paused ? "Play motion" : "Pause motion";
      document.body.classList.toggle("paused", paused);
      scroll();
    }
    toggleMotion(false);
    pause.onclick = () =>
      toggleMotion(pause.getAttribute("aria-pressed") !== "true");
    cleanup = () => {
      stop();
      engine?.dispose();
      engine = undefined;
      pause.hidden = true;
      pause.onclick = null;
    };
  } catch (error) {
    console.warn("Using still scene", error);
  }
}
motion.addEventListener("change", mount);
window.addEventListener("pagehide", () => {
  epoch++;
  cleanup?.();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) mount();
});
mount();
