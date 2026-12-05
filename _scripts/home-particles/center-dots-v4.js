/**
 * Deterministic floating dots with portrait, introduction, and central-space priorities.
 * Coordinates are local CSS pixels, including when a preview is CSS-scaled.
 * Pass actual text / control / portrait elements as protectedElements.
 */
export function mountCenterDotsV4(host, options = {}) {
  if (!host || typeof host.getBoundingClientRect !== "function") {
    throw new TypeError("mountCenterDotsV4 requires a host element.");
  }

  const defaults = {
    areaElement: host,
    protectedElements: [],
    portraitElement: null,
    introElement: null,
    topInsetExpansion: 30,
    count: 18,
    paused: false,
    color: "#3e665b",
    opacity: 0.38,
  };
  let config = { ...defaults, ...options };
  let destroyed = false;
  let dots = [];
  let width = 0;
  let height = 0;
  let elapsed = 0;
  let lastTime = null;
  let animationFrame = 0;
  let resizeFrame = 0;
  let protectedNodes = [];
  let observedArea = host;
  let portraitNode = null;
  let introNode = null;

  const canvas = document.createElement("canvas");
  canvas.className = "center-dots-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:0;";
  const previousPosition = host.style.position;
  const ownsPosition = getComputedStyle(host).position === "static";
  if (ownsPosition) host.style.position = "relative";
  host.appendChild(canvas);
  const context = canvas.getContext("2d");
  if (!context) {
    canvas.remove();
    if (ownsPosition) host.style.position = previousPosition;
    throw new Error("A 2D canvas context is unavailable.");
  }

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (value, lower, upper) => Math.min(upper, Math.max(lower, value));
  const asElements = (value) => {
    const resolved = typeof value === "function" ? value() : value;
    const values = resolved && typeof resolved.getBoundingClientRect === "function" ? [resolved] : Array.from(resolved || []);
    return [...new Set(values.filter((node) => node && typeof node.getBoundingClientRect === "function"))];
  };
  const seeded = (seed) => {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let n = Math.imul(state ^ (state >>> 15), state | 1);
      n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
  };

  function render() {
    context.clearRect(0, 0, width, height);
    context.fillStyle = typeof config.color === "string" ? config.color : defaults.color;
    const alpha = Number(config.opacity);
    context.globalAlpha = Number.isFinite(alpha) ? clamp(alpha, 0, 1) : defaults.opacity;
    for (const dot of dots) {
      // The axes turn a quarter cycle apart, so a horizontal turn still has visible vertical motion.
      const angle = dot.phase + (dot.direction * elapsed * Math.PI * 2) / dot.period;
      const x = dot.x + Math.sin(angle) * dot.ax;
      const y = dot.y + Math.cos(angle) * dot.ay;
      context.beginPath();
      context.arc(x, y, dot.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function canAnimate() {
    return !destroyed && !config.paused && !motionQuery.matches && !document.hidden && dots.length > 0;
  }

  function animate(now) {
    animationFrame = 0;
    if (!canAnimate()) {
      lastTime = null;
      return;
    }
    // Use real foreground seconds even on low-frame-rate devices. Pausing or hiding resets lastTime.
    if (lastTime !== null) elapsed += (now - lastTime) / 1000;
    lastTime = now;
    render();
    animationFrame = requestAnimationFrame(animate);
  }

  function syncMotion() {
    if (destroyed) return;
    config.onLayout?.(getCountsByZone());
    if (!canAnimate()) {
      if (animationFrame) cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      lastTime = null;
      render();
    } else if (!animationFrame) {
      lastTime = null;
      animationFrame = requestAnimationFrame(animate);
    }
  }

  function resize() {
    if (destroyed) return;
    width = host.clientWidth;
    height = host.clientHeight;
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    const pixelWidth = Math.max(1, Math.round(width * dpr));
    const pixelHeight = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    context.setTransform(width ? canvas.width / width : 1, 0, 0, height ? canvas.height / height : 1, 0, 0);
    dots = [];
    if (!width || !height) {
      syncMotion();
      return;
    }

    const hostRect = host.getBoundingClientRect();
    // offsetWidth includes borders; the canvas's containing box starts inside them.
    const scaleX = hostRect.width / (host.offsetWidth || width);
    const scaleY = hostRect.height / (host.offsetHeight || height);
    if (!(scaleX > 0 && scaleY > 0)) {
      syncMotion();
      return;
    }
    const originX = hostRect.left + host.clientLeft * scaleX;
    const originY = hostRect.top + host.clientTop * scaleY;
    const localRect = (element) => {
      const rect = element.getBoundingClientRect();
      return {
        left: (rect.left - originX) / scaleX,
        right: (rect.right - originX) / scaleX,
        top: (rect.top - originY) / scaleY,
        bottom: (rect.bottom - originY) / scaleY,
        visible:
          rect.width > 0 &&
          rect.height > 0 &&
          rect.bottom > hostRect.top &&
          rect.top < hostRect.bottom &&
          rect.right > hostRect.left &&
          rect.left < hostRect.right &&
          element.getClientRects().length > 0,
      };
    };
    const area = localRect(observedArea);
    if (!area.visible) {
      syncMotion();
      return;
    }
    const expansion = Number(config.topInsetExpansion);
    const topExpansion = Number.isFinite(expansion) ? clamp(expansion, 0, 100) : 30;
    const bounds = {
      left: Math.max(0, area.left),
      right: Math.min(width, area.right),
      top: Math.max(0, area.top - topExpansion),
      bottom: Math.min(height, area.bottom),
    };
    const portrait = portraitNode ? localRect(portraitNode) : null;
    const intro = introNode ? localRect(introNode) : null;
    const obstacles = protectedNodes.map(localRect).filter((rect) => rect.visible);
    // The portrait is always protected, including when omitted from protectedElements.
    if (portrait?.visible && !protectedNodes.includes(portraitNode)) obstacles.push(portrait);
    const requested = Number(config.count);
    const targetCount = Number.isFinite(requested) ? clamp(Math.round(requested), 0, 80) : defaults.count;
    const portraitTarget = portrait?.visible ? Math.min(3, targetCount) : 0;
    const introTarget = intro?.visible ? Math.min(5, targetCount - portraitTarget) : 0;
    // Failed near-content slots are intentionally not moved to the bottom of the page.
    const centerTarget = targetCount - portraitTarget - introTarget;
    const random = seeded(20261207);
    const padding = 5;
    const centerSpacing = 56;
    const nearSpacing = 43;

    function intersect(a, b) {
      return {
        left: Math.max(a.left, b.left),
        right: Math.min(a.right, b.right),
        top: Math.max(a.top, b.top),
        bottom: Math.min(a.bottom, b.bottom),
      };
    }

    function sampleRegion(region, dot) {
      const marginX = dot.ax + dot.radius + padding;
      const marginY = dot.ay + dot.radius + padding;
      // Only the overall area needs a full motion-envelope inset. A candidate
      // strip can be thinner than that envelope if adjacent free space is safe.
      const safeBounds = {
        left: bounds.left + marginX,
        right: bounds.right - marginX,
        top: bounds.top + marginY,
        bottom: bounds.bottom - marginY,
      };
      const space = intersect(region, safeBounds);
      if (space.right <= space.left || space.bottom <= space.top) return null;
      const x = space.left + random() * (space.right - space.left);
      const y = space.top + random() * (space.bottom - space.top);
      if (obstacles.some((rect) => x >= rect.left - marginX && x <= rect.right + marginX && y >= rect.top - marginY && y <= rect.bottom + marginY))
        return null;
      let separationScore = Infinity;
      for (const other of dots) {
        const minimum = dot.zone === "center" || other.zone === "center" ? centerSpacing : nearSpacing;
        const distance = Math.hypot(x - other.x, y - other.y);
        if (distance < minimum) return null;
        separationScore = Math.min(separationScore, distance / minimum);
      }
      return { ...dot, x, y, separationScore };
    }

    function portraitRegion(attempt) {
      const ring = 60;
      switch (attempt % 4) {
        case 0:
          return { left: portrait.left - ring, right: portrait.left, top: portrait.top - 24, bottom: portrait.bottom + 24 };
        case 1:
          return { left: portrait.right, right: portrait.right + ring, top: portrait.top - 24, bottom: portrait.bottom + 24 };
        case 2:
          return { left: portrait.left - 24, right: portrait.right + 24, top: portrait.top - 42, bottom: portrait.top };
        default:
          return { left: portrait.left - 24, right: portrait.right + 24, top: portrait.bottom, bottom: portrait.bottom + 42 };
      }
    }

    function introRegion(attempt) {
      switch (attempt % 5) {
        case 0:
          return { left: intro.left, right: intro.right, top: intro.top - 30, bottom: intro.top + 4 };
        // Protected paragraph rectangles carve safe inter-paragraph gaps out of this area.
        case 1:
          return { left: intro.left, right: intro.right, top: intro.top, bottom: intro.bottom };
        case 2:
          return { left: intro.left - 36, right: intro.left + 4, top: intro.top - 12, bottom: intro.bottom + 12 };
        case 3:
          return { left: intro.right - 4, right: intro.right + 36, top: intro.top - 12, bottom: intro.bottom + 12 };
        default:
          return { left: intro.left, right: intro.right, top: intro.bottom - 4, bottom: intro.bottom + 34 };
      }
    }

    function placeOne(zone, regionForAttempt) {
      let best = null;
      let bestScore = -1;
      for (let attempt = 0; attempt < 260; attempt++) {
        const nearby = zone !== "center";
        const dot = {
          zone,
          radius: 1.2 + random() * 0.4,
          ax: nearby ? 4 + random() * 3 : 8 + random() * 4,
          ay: nearby ? 5 + random() * 3 : 10 + random() * 6,
          period: nearby ? 7 + random() * 2.5 : 9 + random() * 4,
          phase: random() * Math.PI * 2,
          direction: random() < 0.5 ? -1 : 1,
        };
        const candidate = sampleRegion(regionForAttempt(attempt), dot);
        if (!candidate || candidate.separationScore <= bestScore) continue;
        best = candidate;
        bestScore = candidate.separationScore;
        if (!dots.length) break;
      }
      if (!best) return false;
      delete best.separationScore;
      dots.push(best);
      return true;
    }

    for (let index = 0; index < portraitTarget; index++) placeOne("portrait", portraitRegion);
    for (let index = 0; index < introTarget; index++) placeOne("intro", introRegion);

    // Allocate central slots across thirds. A blocked upper band does not send
    // all of its quota to the bottom; fewer visible dots is preferable.
    const bandOrder = [0, 1, 2, 1, 0, 2, 0, 1, 2, 1];
    const bandHeight = (bounds.bottom - bounds.top) / 3;
    for (let index = 0; index < centerTarget; index++) {
      const band = bandOrder[index % bandOrder.length];
      const region = {
        left: bounds.left,
        right: bounds.right,
        top: bounds.top + band * bandHeight,
        bottom: bounds.top + (band + 1) * bandHeight,
      };
      placeOne("center", () => region);
    }

    render();
    syncMotion();
  }

  function scheduleResize() {
    if (destroyed || resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      resize();
    });
  }

  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(scheduleResize) : null;
  function observeGeometry() {
    protectedNodes = asElements(config.protectedElements);
    observedArea = config.areaElement && typeof config.areaElement.getBoundingClientRect === "function" ? config.areaElement : host;
    portraitNode = config.portraitElement && typeof config.portraitElement.getBoundingClientRect === "function" ? config.portraitElement : null;
    introNode = config.introElement && typeof config.introElement.getBoundingClientRect === "function" ? config.introElement : null;
    if (observer) {
      observer.disconnect();
      for (const element of new Set([host, observedArea, portraitNode, introNode, ...protectedNodes].filter(Boolean))) {
        observer.observe(element);
      }
    }
  }

  function update(next = {}) {
    if (destroyed) return;
    const geometryChanged = ["areaElement", "protectedElements", "portraitElement", "introElement", "topInsetExpansion", "count"].some(
      (key) => Object.prototype.hasOwnProperty.call(next, key) && next[key] !== config[key]
    );
    config = { ...config, ...next };
    if (geometryChanged) {
      observeGeometry();
      resize();
    } else {
      render();
      syncMotion();
    }
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (animationFrame) cancelAnimationFrame(animationFrame);
    if (resizeFrame) cancelAnimationFrame(resizeFrame);
    observer?.disconnect();
    window.removeEventListener("resize", scheduleResize);
    document.removeEventListener("scroll", scheduleResize, true);
    document.removeEventListener("visibilitychange", syncMotion);
    if (motionQuery.removeEventListener) motionQuery.removeEventListener("change", syncMotion);
    else motionQuery.removeListener(syncMotion);
    canvas.remove();
    if (ownsPosition && host.style.position === "relative") host.style.position = previousPosition;
    dots = [];
  }

  observeGeometry();
  window.addEventListener("resize", scheduleResize, { passive: true });
  document.addEventListener("scroll", scheduleResize, { passive: true, capture: true });
  document.addEventListener("visibilitychange", syncMotion);
  if (motionQuery.addEventListener) motionQuery.addEventListener("change", syncMotion);
  else motionQuery.addListener(syncMotion);
  resize();

  function getCountsByZone() {
    const counts = { portrait: 0, intro: 0, center: 0, total: dots.length };
    for (const dot of dots) counts[dot.zone]++;
    return counts;
  }

  return { update, resize, destroy, getCount: () => dots.length, getCountsByZone };
}
