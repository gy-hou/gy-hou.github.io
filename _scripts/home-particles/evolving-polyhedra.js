/**
 * A quiet, continuously forming 3D structure, rendered in a 2D canvas.
 * Owns only its canvas. Parent layout owns the gutter bounds and fade mask.
 * No dependencies, network requests or global assignments.
 */
export function mountEvolvingPolyhedron(host, options = {}) {
  if (!host || typeof host.appendChild !== "function") {
    throw new TypeError("mountEvolvingPolyhedron requires a host element.");
  }
  const defaults = { seed: 0, paused: false, color: "#375f50", dark: false };
  let config = { ...defaults, ...options };
  let width = 0;
  let height = 0;
  let elapsed = 0;
  let lastTime = null;
  let frame = null;
  let destroyed = false;
  let visible = true;
  let model;

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (x) => {
    const t = clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const ramp = (x, a, b) => smooth((x - a) / (b - a));
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const magnitude = (a) => Math.hypot(a[0], a[1], a[2]);
  const normalize = (a) => {
    const n = magnitude(a) || 1;
    return a.map((x) => x / n);
  };
  function seeded(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let n = Math.imul(s ^ (s >>> 15), s | 1);
      n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rotate(p, ax, ay, az) {
    const sx = Math.sin(ax),
      cx = Math.cos(ax);
    const sy = Math.sin(ay),
      cy = Math.cos(ay);
    const sz = Math.sin(az),
      cz = Math.cos(az);
    const x1 = p[0],
      y1 = p[1] * cx - p[2] * sx,
      z1 = p[1] * sx + p[2] * cx;
    const x2 = x1 * cy + z1 * sy,
      y2 = y1,
      z2 = -x1 * sy + z1 * cy;
    return [x2 * cz - y2 * sz, x2 * sz + y2 * cz, z2];
  }
  function makeModel(seed) {
    const phi = (1 + Math.sqrt(5)) / 2;
    const points = [
      [-1, phi, 0],
      [1, phi, 0],
      [-1, -phi, 0],
      [1, -phi, 0],
      [0, -1, phi],
      [0, 1, phi],
      [0, -1, -phi],
      [0, 1, -phi],
      [phi, 0, -1],
      [phi, 0, 1],
      [-phi, 0, -1],
      [-phi, 0, 1],
    ].map(normalize);
    // The regular seed hull has exactly 20 triangular faces and 30 edges.
    const faces = [];
    const epsilon = 1e-7;
    for (let a = 0; a < points.length - 2; a++) {
      for (let b = a + 1; b < points.length - 1; b++) {
        for (let c = b + 1; c < points.length; c++) {
          const normal = cross(sub(points[b], points[a]), sub(points[c], points[a]));
          if (magnitude(normal) < epsilon) continue;
          let positive = false,
            negative = false;
          for (let i = 0; i < points.length; i++) {
            if (i === a || i === b || i === c) continue;
            const distance = dot(normal, sub(points[i], points[a]));
            if (distance > epsilon) positive = true;
            if (distance < -epsilon) negative = true;
          }
          if (positive && negative) continue;
          faces.push(dot(normal, points[a]) >= 0 ? [a, b, c] : [a, c, b]);
        }
      }
    }
    const random = seeded(20261206 + Math.round(Number(seed) || 0) * 7919);
    const edges = new Map();
    for (const face of faces) {
      for (let i = 0; i < 3; i++) {
        const a = Math.min(face[i], face[(i + 1) % 3]);
        const b = Math.max(face[i], face[(i + 1) % 3]);
        const key = a + ":" + b;
        if (!edges.has(key)) edges.set(key, { a, b, order: random() });
      }
    }
    const vertices = points.map((p, i) => {
      const oriented = rotate(p, 0.43, 0.31, 0.17);
      const radial = 0.93 + random() * 0.14;
      const base = [oriented[0] * radial, oriented[1] * radial * 1.08, oriented[2] * radial];
      const angle = Math.atan2(base[1], base[0]) + (random() - 0.5) * 0.65;
      const spread = 0.82 + random() * 0.45;
      return {
        id: i,
        base,
        scatter: [Math.cos(angle) * spread, Math.sin(angle) * spread * 1.05, (random() - 0.5) * 0.13],
        phase: random() * Math.PI * 2,
        radius: 1.3 + random() * 0.35,
      };
    });
    return { vertices, faces, edges: [...edges.values()] };
  }

  const canvas = document.createElement("canvas");
  canvas.className = "evolving-polyhedron-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;";
  const previousPosition = host.style.position;
  const ownsPosition = getComputedStyle(host).position === "static";
  if (ownsPosition) host.style.position = "relative";
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    if (ownsPosition) host.style.position = previousPosition;
    throw new Error("A 2D canvas context is unavailable.");
  }
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  model = makeModel(config.seed);

  function snapshot(atSeconds = elapsed) {
    const seconds = Number.isFinite(atSeconds) ? Math.max(0, atSeconds) : elapsed;
    const parity = Math.abs(Math.round(Number(config.seed) || 0)) % 2;
    const period = parity ? 42 : 38;
    const phase = (((seconds / period + (parity ? 0.38 : 0.74)) % 1) + 1) % 1;
    const assembling = ramp(phase, 0.12, 0.32);
    const releasing = ramp(phase, 0.87, 1);
    const assembled = assembling * (1 - releasing);
    const volume = ramp(phase, 0.46, 0.69) * (1 - ramp(phase, 0.87, 0.985));
    const edgeProgress = ramp(phase, 0.08, 0.39) * (1 - ramp(phase, 0.9, 1));
    const stage =
      phase < 0.12
        ? "points"
        : phase < 0.32
          ? "connecting"
          : phase < 0.46
            ? "planar"
            : phase < 0.69
              ? "unfolding"
              : phase < 0.87
                ? "volume"
                : "reforming";
    const rotation = [
      0.13 + Math.sin(seconds * 0.045 + parity) * 0.08,
      0.22 + Math.sin(seconds * 0.045 + parity * 0.7) * 0.42,
      Math.sin(seconds * 0.035 + parity * 2) * 0.17,
    ];
    const world = model.vertices.map((vertex) => {
      const deform = 1 + Math.sin(seconds * 0.17 + vertex.phase) * 0.025;
      const p = [
        mix(vertex.scatter[0], vertex.base[0] * deform, assembled),
        mix(vertex.scatter[1], vertex.base[1] * deform, assembled),
        mix(vertex.scatter[2], vertex.base[2] * (0.025 + volume * 0.975), assembled),
      ];
      p[0] += Math.sin(seconds * 0.12 + vertex.phase) * 0.025;
      p[1] += Math.cos(seconds * 0.1 + vertex.phase) * 0.025;
      return rotate(p, ...rotation);
    });
    const cameraDistance = 5.4;
    const raw = world.map((p) => {
      const perspective = cameraDistance / (cameraDistance - p[2]);
      return { x: p[0] * perspective, y: p[1] * perspective, z: p[2], cameraDepth: cameraDistance - p[2] };
    });
    const cx = width * (parity ? 0.53 : 0.47) + Math.sin(seconds * 0.06 + parity) * Math.min(7, width * 0.02);
    const cy = height * (parity ? 0.62 : 0.42) + Math.cos(seconds * 0.055 + parity * 1.8) * Math.min(10, height * 0.02);
    const targetWidth = Math.min(300, Math.max(120, width * 0.76));
    const targetHeight = Math.min(340, Math.max(160, height * 0.46));
    const sx = targetWidth / 2;
    const sy = targetHeight / 2.08;
    const maxX = Math.max(0.001, ...raw.map((p) => Math.abs(p.x * sx)));
    const maxY = Math.max(0.001, ...raw.map((p) => Math.abs(p.y * sy)));
    const fit = Math.max(0, Math.min(1, Math.max(0, Math.min(cx, width - cx) - 14) / maxX, Math.max(0, Math.min(cy, height - cy) - 14) / maxY));
    const zMin = Math.min(...world.map((p) => p[2]));
    const zMax = Math.max(...world.map((p) => p[2]));
    const depthSpan = Math.max(0.15, zMax - zMin);
    const frontness = (z) => clamp((z - zMin) / depthSpan, 0, 1);
    const points = raw.map((p, i) => ({
      id: i,
      x: cx + p.x * sx * fit,
      y: cy - p.y * sy * fit,
      z: p.z,
      world: [...world[i]],
      cameraDepth: p.cameraDepth,
      radius: model.vertices[i].radius + frontness(p.z) * 0.48,
      alpha: (0.46 + frontness(p.z) * 0.3) * (config.dark ? 1.02 : 1),
    }));
    const edges = model.edges.map((edge) => {
      const depth = (points[edge.a].z + points[edge.b].z) / 2;
      const front = frontness(depth);
      const reveal = 0.045 + 0.955 * smooth((edgeProgress - edge.order * 0.72) / 0.28);
      return {
        a: edge.a,
        b: edge.b,
        depth,
        alpha: (0.065 + Math.pow(front, 1.45) * 0.245) * reveal * (config.dark ? 1.03 : 1),
        width: 0.68 + front * 0.34,
      };
    });
    const faces = model.faces.map((ids) => {
      const a = world[ids[0]],
        b = world[ids[1]],
        c = world[ids[2]];
      const normal = normalize(cross(sub(b, a), sub(c, a)));
      const centroid = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
      const viewDirection = normalize([-centroid[0], -centroid[1], cameraDistance - centroid[2]]);
      const facing = dot(normal, viewDirection);
      return {
        ids: [...ids],
        depth: centroid[2],
        facing,
        alpha: (config.dark ? 0.038 : 0.032) * ramp(facing, 0.4, 0.92) * ramp(volume, 0.18, 0.8) * edgeProgress,
      };
    });
    const xs = points.map((p) => p.x),
      ys = points.map((p) => p.y);
    return {
      seconds,
      phase,
      stage,
      assembled,
      volume,
      edgeProgress,
      width,
      height,
      points,
      edges,
      faces,
      bounds: { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) },
    };
  }

  function render() {
    if (destroyed) return;
    ctx.clearRect(0, 0, width, height);
    if (!width || !height) return;
    const geometry = snapshot();
    ctx.fillStyle = config.color;
    ctx.strokeStyle = config.color;
    ctx.lineCap = "round";
    // Translucent front-facing facets are deliberately sparse and very faint.
    for (const face of geometry.faces.filter((f) => f.alpha > 0.001).sort((a, b) => a.depth - b.depth)) {
      ctx.globalAlpha = face.alpha;
      ctx.beginPath();
      face.ids.forEach((id, i) => {
        const p = geometry.points[id];
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fill();
    }
    for (const edge of geometry.edges.slice().sort((a, b) => a.depth - b.depth)) {
      if (edge.alpha < 0.006) continue;
      const a = geometry.points[edge.a],
        b = geometry.points[edge.b];
      ctx.globalAlpha = edge.alpha;
      ctx.lineWidth = edge.width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (const p of geometry.points.slice().sort((a, b) => a.z - b.z)) {
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function canAnimate() {
    return !destroyed && !config.paused && !motion.matches && !document.hidden && visible && width > 0 && height > 0;
  }
  function animate(now) {
    frame = null;
    if (!canAnimate()) {
      lastTime = null;
      return;
    }
    if (lastTime !== null) elapsed += clamp((now - lastTime) / 1000, 0, 0.1);
    lastTime = now;
    render();
    frame = requestAnimationFrame(animate);
  }
  function syncMotion() {
    if (destroyed) return;
    if (!canAnimate()) {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      lastTime = null;
    } else if (frame === null) {
      lastTime = null;
      frame = requestAnimationFrame(animate);
    }
  }
  function resize() {
    if (destroyed) return;
    width = Math.max(0, host.clientWidth);
    height = Math.max(0, host.clientHeight);
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render();
    syncMotion();
  }
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  observer?.observe(host);
  const intersection =
    typeof IntersectionObserver === "function"
      ? new IntersectionObserver((entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          syncMotion();
        })
      : null;
  intersection?.observe(host);
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", syncMotion);
  if (motion.addEventListener) motion.addEventListener("change", syncMotion);
  else motion.addListener(syncMotion);
  resize();

  function update(next = {}) {
    if (destroyed) return;
    const changedSeed = Object.prototype.hasOwnProperty.call(next, "seed") && next.seed !== config.seed;
    config = { ...config, ...next };
    if (changedSeed) model = makeModel(config.seed);
    render();
    syncMotion();
  }
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (frame !== null) cancelAnimationFrame(frame);
    observer?.disconnect();
    intersection?.disconnect();
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", syncMotion);
    if (motion.removeEventListener) motion.removeEventListener("change", syncMotion);
    else motion.removeListener(syncMotion);
    canvas.remove();
    if (ownsPosition && host.style.position === "relative") host.style.position = previousPosition;
  }
  return { update, destroy, getSnapshot: snapshot };
}
