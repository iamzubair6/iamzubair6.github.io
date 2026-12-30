import { ribbons } from "../mark.ts";
import * as T from "three";
import {
  screenVertex,
  panorama,
  water,
  metalVertex,
  metalFragment,
} from "./landscape.ts";
const tau = 2 * Math.PI;
const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
const mix = T.MathUtils.lerp;

export function setup(stage: HTMLElement, canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: true,
    powerPreference: "low-power",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(46, 1, 0.03, 75);
  const small = () => innerWidth < 720;
  const skyBuffer = new T.WebGLRenderTarget(
    small() ? 1024 : 2048,
    small() ? 512 : 896,
    { depthBuffer: false },
  );
  const quad = new T.PlaneGeometry(2, 2);
  const sky = new T.Mesh(
    quad,
    new T.ShaderMaterial({
      vertexShader: screenVertex,
      fragmentShader: panorama,
      depthTest: false,
    }),
  );
  sky.frustumCulled = false;
  renderer.setRenderTarget(skyBuffer);
  renderer.render(sky, camera);
  renderer.setRenderTarget(null);
  sky.material.dispose();
  const env = {
    sky: { value: skyBuffer.texture },
    time: { value: 0 },
    aspect: { value: 1 },
    progress: { value: 0 },
    level: { value: 0.28 },
    zoom: { value: 1 },
    center: { value: new T.Vector2() },
    radius: { value: 0.24 },
    pan: { value: new T.Vector2() },
  };
  const sea = new T.Mesh(
    quad,
    new T.ShaderMaterial({
      uniforms: env,
      vertexShader: screenVertex,
      fragmentShader: water,
      depthTest: false,
      depthWrite: false,
    }),
  );
  sea.renderOrder = -20;
  sea.frustumCulled = false;
  scene.add(sea);
  const metal = (dark: number) =>
    new T.ShaderMaterial({
      uniforms: { dark: { value: dark } },
      vertexShader: metalVertex,
      fragmentShader: metalFragment,
    });
  const silver = metal(0.15),
    steel = metal(0.85),
    black = new T.MeshBasicMaterial({ color: 0x111a29 });
  const glow = new T.MeshBasicMaterial({ color: 0xc1f4ff }),
    blue = new T.MeshBasicMaterial({ color: 0x248bff });
  const root = new T.Group(),
    outer = new T.Group(),
    inner = new T.Group(),
    dial = new T.Group(),
    symbol = new T.Group();
  scene.add(root);
  root.add(outer, inner, dial, symbol);
  function band(
    group: T.Group,
    r: number,
    tube: number,
    z: number,
    material: T.Material,
    length = tau,
    angle = 0,
  ) {
    const mesh = new T.Mesh(
      new T.TorusGeometry(r, tube, 12, Math.ceil(length * 29), length),
      material,
    );
    mesh.rotation.z = angle;
    mesh.position.z = z;
    group.add(mesh);
  }
  // Bevelled, open sectors allow a view into the two concentric rotors.
  function sectors(
    group: T.Group,
    r: number,
    w: number,
    h: number,
    z: number,
    count: number,
    material: T.Material,
    gap: number,
  ) {
    const profile = [
      [0, -h],
      [0.04 * w, -1.13 * h],
      [w * 0.84, -1.13 * h],
      [w, -h * 0.82],
      [w, h * 0.72],
      [w * 0.84, h],
      [0.18 * w, h],
      [0, h * 0.73],
      [0, -h],
    ];
    const geometry = new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(r + x, y)),
      Math.max(5, Math.floor(180 / count)),
      0,
      tau / count - gap,
    );
    geometry.rotateX(Math.PI / 2);
    const batch = new T.InstancedMesh(geometry, material, count);
    for (let i = 0; i < count; i++)
      batch.setMatrixAt(
        i,
        new T.Matrix4().makeRotationZ((i * tau) / count).setPosition(0, 0, z),
      );
    group.add(batch);
  }
  function ticks(
    group: T.Group,
    count: number,
    r: number,
    w: number,
    h: number,
    z: number,
    material: T.Material,
  ) {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(w, h, 0.024),
      material,
      count,
    );
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count;
      mesh.setMatrixAt(
        i,
        new T.Matrix4()
          .makeRotationZ(a)
          .setPosition(r * Math.cos(a), r * Math.sin(a), z),
      );
    }
    group.add(mesh);
  }
  sectors(outer, 1.09, 0.145, 0.092, 0, 12, silver, 0.024);
  sectors(outer, 1.218, 0.039, 0.064, 0, 72, steel, 0.011);
  band(outer, 1.078, 0.028, 0.006, black);
  band(outer, 1.071, 0.017, 0.031, blue);
  band(outer, 1.069, 0.008, 0.045, glow);
  band(outer, 1.19, 0.005, 0.099, black);
  ticks(outer, 240, 1.155, 0.036, 0.006, 0.097, black);
  ticks(outer, 24, 1.145, 0.053, 0.011, 0.102, glow);
  sectors(inner, 0.925, 0.088, 0.048, 0, 6, steel, 0.08);
  band(inner, 0.92, 0.016, 0.01, silver);
  band(inner, 0.899, 0.008, 0.015, glow);
  ticks(inner, 96, 0.972, 0.022, 0.009, 0.048, silver);
  band(dial, 0.798, 0.015, 0, silver);
  band(dial, 0.815, 0.005, 0.008, blue);
  for (let i = 0; i < 3; i++)
    band(dial, 0.84, 0.012, 0, glow, 0.47, (i * tau) / 3);
  ticks(dial, 48, 0.775, 0.024, 0.008, 0, steel);
  // Machine both strokes from the same profile as the navigation mark.
  for (const [i, corners] of ribbons.entries()) {
    const shape = new T.Shape();
    corners.forEach(([x, y], j) => {
      const u = (x - 35) * 0.014,
        v = (22 - y) * 0.014;
      if (j === 0) shape.moveTo(u, v);
      else shape.lineTo(u, v);
    });
    shape.closePath();
    const mesh = new T.Mesh(
      new T.ExtrudeGeometry(shape, {
        depth: 0.075,
        bevelSegments: 3,
        bevelThickness: 0.009,
        bevelSize: 0.008,
      }),
      i ? [blue, silver] : silver,
    );
    mesh.position.z = i ? -0.046 : -0.037;
    symbol.add(mesh);
  }
  let wantedX = 0,
    wantedY = 0,
    x = 0,
    y = 0,
    s = 0,
    goal = 0,
    time = 0,
    last = 0,
    frame = 0,
    paused = false,
    dead = false;
  let width = 0,
    height = 0;
  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        small() ? 1.3 : 1.45,
        Math.sqrt(2200000 / (width * height)),
      ),
    );
    renderer.setSize(width, height, false);
    env.aspect.value = camera.aspect;
    request();
  }
  const speed =
    document.body.dataset.speed === "Slow"
      ? 0.5
      : document.body.dataset.speed === "Fast"
        ? 1.6
        : 1;
  function draw(now: number) {
    frame = 0;
    if (dead || document.hidden) return;
    if (
      !paused &&
      now - last < 31 &&
      Math.abs(s - goal) < 0.001 &&
      Math.abs(x - wantedX) + Math.abs(y - wantedY) < 0.005
    ) {
      request();
      return;
    }
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    if (!paused) time += dt * speed;
    const ease = 1 - Math.exp(-dt * 9);
    x += (wantedX - x) * ease;
    y += (wantedY - y) * ease;
    s += (goal - s) * (1 - Math.exp(-dt * 15));
    const phone = small(),
      through = smooth(s),
      exit = smooth((s - 1) / 0.8),
      orbit = smooth((s - 1.8) / 1.2),
      end = smooth((s - 3.62) / 0.38);
    const daylight = through * (1 - exit * 0.35) - end * 0.5;
    const cx = mix(
      mix(phone ? 0.5 : 0.685, 0.5, through),
      mix(phone ? 0.5 : 0.236, phone ? 0.5 : 0.754, end),
      exit,
    );
    const cy = mix(
      mix(phone ? 0.662 : 0.536, 0.5, through),
      mix(phone ? 0.65 : 0.369, phone ? 0.693 : 0.5, end),
      exit,
    );
    const radius = mix(
      phone
        ? Math.min(0.365 * camera.aspect, 0.192)
        : Math.min(0.278, 0.194 * camera.aspect),
      phone ? 0.15 : 0.194,
      exit,
    );
    const distance =
      1.25 / (radius * 2 * Math.tan((camera.fov * Math.PI) / 360));
    const z = mix(mix(distance, 0.51, through), distance * 1.1, exit);
    const bob = Math.sin(time * 1.08) * 0.024;
    camera.position.set(0, 0, z);
    root.position.set(
      (cx - 0.5) * camera.aspect * 0.849 * z + x * 0.095,
      (cy - 0.5) * 0.849 * z + bob + y * 0.055,
      0,
    );
    root.rotation.set(
      0.22 + y * 0.16 - through * 0.2 + 0.47 * orbit - 0.25 * end,
      -0.6 + x * 0.33 + 0.61 * through + exit * 0.44 - end * 0.83,
      0,
    );
    outer.rotation.z = time * 0.07 + s * 1.68;
    inner.rotation.set(
      0.39 * Math.sin(time * 0.42) + through * 0.62 - exit * 1.05,
      0.33 + Math.sin(time * 0.39) * 0.36 + exit * 1.3 - end * 1.55,
      -time * 0.125 - s * 2.6,
    );
    dial.rotation.set(
      -0.39 + Math.sin(time * 0.39) * 0.17 + orbit * 0.76,
      -0.21 + 0.48 * Math.sin(time * 0.31) + s * 2.2,
      time * 0.22 + s * 0.9,
    );
    symbol.rotation.set(
      -0.14 + 0.12 * Math.sin(time * 0.53),
      0.35 + 0.21 * Math.sin(time * 0.62) + through * Math.PI * 2 + orbit * tau,
      0,
    );
    symbol.scale.setScalar(Math.max(0.001, 1 - smooth(s * 1.87) + exit));
    symbol.visible = s < 0.54 || s > 1.05;
    root.visible = s < 0.94 || s > 1.08;
    env.pan.value.set(
      0.008 * x + 0.075 * Math.sin(s * 1.53),
      0.006 * y + 0.013 * Math.sin(s * 2.1),
    );
    env.level.value = (phone ? 0.46 : 0.27) - 0.065 * through + 0.08 * end;
    env.radius.value = radius * (1 + through * (1 - exit) * 1.7);
    env.center.value.set(cx, cy);
    env.time.value = time;
    env.progress.value = daylight;
    env.zoom.value = 1 - 0.39 * through + 0.34 * exit;
    renderer.render(scene, camera);
    if (
      !paused ||
      Math.abs(s - goal) > 0.0001 ||
      Math.abs(x - wantedX) + Math.abs(y - wantedY) > 0.001
    )
      request();
  }
  function request() {
    if (!dead && !frame && !document.hidden)
      frame = requestAnimationFrame(draw);
  }
  function pointer(e: PointerEvent) {
    if (paused || e.pointerType !== "mouse") return;
    wantedX = e.clientX / innerWidth - 0.5;
    wantedY = 0.5 - e.clientY / innerHeight;
    request();
  }
  function dispose() {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(frame);
    stage.classList.remove("ready");
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", pointer);
    document.removeEventListener("visibilitychange", request);
    canvas.removeEventListener("webglcontextlost", dispose);
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        for (const mat of [o.material].flat()) mat.dispose();
        if (o instanceof T.InstancedMesh) o.dispose();
      }
    });
    skyBuffer.dispose();
    renderer.dispose();
  }
  resize();
  stage.classList.add("ready");
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", pointer, { passive: true });
  document.addEventListener("visibilitychange", request);
  canvas.addEventListener("webglcontextlost", dispose);
  return {
    dispose,
    pause(value: boolean) {
      paused = value;
      request();
    },
    seek(value: number) {
      goal = value;
      request();
    },
  };
}
