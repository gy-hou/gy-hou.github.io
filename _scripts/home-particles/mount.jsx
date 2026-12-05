import { createRoot } from "react-dom/client";
import Particles from "./vendor/react-bits/Particles/Particles.jsx";
import { DEFAULT_PARTICLE_VARIANT, getParticlePreset } from "./particle-presets.mjs";

const layer = document.getElementById("intro-particles");
const readingColumn = document.querySelector('body > [role="main"]');
const controls = document.getElementById("home-motion-controls");
const preview = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) && new URL(location.href).searchParams.get("particlePreview") === "1";
const options = controls.querySelector("[data-particle-options]");
const pauseButton = controls.querySelector(".home-motion-toggle");
const unavailable = controls.querySelector("[data-particle-unavailable]");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const preferenceKey = "homepage-motion-paused";
const contentGap = 24;
const minSideWidth = 24;
const sides = [
  { name: "left", variation: 0, visible: false },
  { name: "right", variation: 1, visible: false },
];
let variant = DEFAULT_PARTICLE_VARIANT;
let paused = false;
let supported = Boolean(window.WebGL2RenderingContext && window.ResizeObserver && window.IntersectionObserver);
let root;
let listeners;
let themeObserver;
let sizeObserver;

function readPausePreference() {
  try {
    paused = localStorage.getItem(preferenceKey) === "true";
  } catch {
    // Keep the current choice if storage is unavailable.
  }
}

function readVariant() {
  const requested = new URL(location.href).searchParams.get("bg");
  return preview && ["A", "B", "off"].includes(requested) ? requested : DEFAULT_PARTICLE_VARIANT;
}

function measureMargins() {
  const column = readingColumn.getBoundingClientRect();
  const bounds = layer.getBoundingClientRect();
  let changed = false;
  for (const side of sides) {
    const margin = side.name === "left" ? column.left - bounds.left : bounds.right - column.right;
    const width = Math.max(0, margin - contentGap);
    layer.style.setProperty(`--${side.name}-width`, `${width}px`);
    if (side.name === "right") controls.style.setProperty("--right-width", `${width}px`);
    const visible = width >= minSideWidth;
    if (visible !== side.visible) {
      side.visible = visible;
      changed = true;
    }
  }
  return changed;
}

function render() {
  const props = getParticlePreset(variant);
  const visibleSides = sides.filter((side) => side.visible);
  const active = Boolean(props && supported && visibleSides.length);
  layer.dataset.variant = variant;
  pauseButton.disabled = !active;
  pauseButton.hidden = reduced.matches || !supported;
  pauseButton.querySelector(".motion-pause").hidden = paused;
  pauseButton.querySelector(".motion-resume").hidden = !paused;
  options.hidden = !preview;
  unavailable.hidden = !preview || supported || !props;
  controls.hidden = !visibleSides.length || (!preview && pauseButton.hidden);
  for (const button of options.querySelectorAll("[data-particle-variant]")) {
    button.setAttribute("aria-pressed", String(button.dataset.particleVariant === variant));
  }

  if (!active) {
    root?.unmount();
    root = undefined;
    return;
  }
  root ??= createRoot(layer);
  // The pinned renderer samples reduced motion at mount. Only that OS setting
  // needs new instances; A/B, pause, theme and language keep each side's canvas.
  root.render(
    visibleSides.map(({ name, variation }) => (
      <Particles
        key={`${name}-${reduced.matches}`}
        className={name === "left" ? "home-particles-left" : "home-particles-right"}
        {...props}
        particleCount={100}
        variation={variation}
        paused={paused || reduced.matches}
        lightMode={document.documentElement.dataset.theme !== "dark" && props.lightMode}
      />
    ))
  );
}

function selectVariant(event) {
  const next = event.target.closest("[data-particle-variant]")?.dataset.particleVariant;
  if (!preview || !next || next === variant) return;
  variant = next;
  const url = new URL(location.href);
  url.searchParams.set("bg", next);
  history.replaceState(history.state, "", url);
  render();
}

function togglePause() {
  paused = !paused;
  try {
    localStorage.setItem(preferenceKey, String(paused));
  } catch {
    // The live control also works without persistent storage.
  }
  render();
}

function start() {
  if (listeners) return;
  variant = readVariant();
  readPausePreference();
  listeners = new AbortController();
  const { signal } = listeners;
  pauseButton.addEventListener("click", togglePause, { signal });
  window.addEventListener(
    "storage",
    (event) => {
      if (event.key === preferenceKey || event.key === null) {
        readPausePreference();
        render();
      }
    },
    { signal }
  );
  if (preview) {
    options.addEventListener("click", selectVariant, { signal });
    window.addEventListener(
      "popstate",
      () => {
        variant = readVariant();
        render();
      },
      { signal }
    );
  }
  reduced.addEventListener("change", render, { signal });
  themeObserver = new MutationObserver(render);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  // ResizeObserver covers font, image and language reflow. A viewport resize
  // can also move an otherwise unchanged, fixed-width reading column.
  function refreshMargins() {
    if (measureMargins()) render();
  }
  if (window.ResizeObserver) {
    sizeObserver = new ResizeObserver(refreshMargins);
    sizeObserver.observe(readingColumn);
    sizeObserver.observe(document.documentElement);
  }
  window.addEventListener("resize", refreshMargins, { signal });
  // WebGL can be present in the browser but unavailable on this device. The
  // original component asks its real canvas for a context, without a probe.
  function onContextFailure() {
    supported = false;
    queueMicrotask(() => {
      if (listeners) render();
    });
  }
  for (const name of ["webglcontextcreationerror", "webglcontextlost"]) {
    layer.addEventListener(name, onContextFailure, { capture: true, signal });
  }
  measureMargins();
  render();
}

function stop() {
  listeners?.abort();
  listeners = undefined;
  themeObserver?.disconnect();
  sizeObserver?.disconnect();
  root?.unmount();
  root = undefined;
}
start();
window.addEventListener("pagehide", stop);
window.addEventListener("pageshow", start);
