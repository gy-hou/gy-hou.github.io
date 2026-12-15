import { useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import Particles from "./vendor/react-bits/Particles/Particles.jsx";
import { DEFAULT_PARTICLE_VARIANT, getParticlePreset } from "./particle-presets.mjs";
import { mountEvolvingPolyhedron } from "./evolving-polyhedra.js";
import { mountSiteCenterDots } from "./site-center-dots.js";

const layer = document.getElementById("intro-particles");
const readingColumn = document.querySelector('body > [role="main"]');
const controls = document.getElementById("home-motion-controls");
const preview = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) && new URL(location.href).searchParams.get("particlePreview") === "1";
const options = controls?.querySelector("[data-particle-options]");
const pauseButton = controls?.querySelector(".home-motion-toggle");
const unavailable = controls?.querySelector("[data-particle-unavailable]");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const preferenceKey = "homepage-motion-paused";
const contentGap = 24;
const minSideWidth = 24;
const minStructureWidth = 140;
const sides = [
  { name: "left", variation: 0, visible: false, wide: false },
  { name: "right", variation: 1, visible: false, wide: false },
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
  return preview && ["A", "B", "V4", "off"].includes(requested) ? requested : DEFAULT_PARTICLE_VARIANT;
}

function updatePreviewLinks() {
  for (const link of document.querySelectorAll("a[href]:not([download])")) {
    if (link.getAttribute("href").startsWith("#") || link.origin !== location.origin || !link.pathname.endsWith("/")) continue;
    const target = new URL(link.href);
    target.searchParams.set("particlePreview", "1");
    target.searchParams.set("bg", variant);
    link.href = target.href;
  }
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
    const wide = width >= minStructureWidth;
    if (visible !== side.visible || wide !== side.wide) {
      side.visible = visible;
      side.wide = wide;
      changed = true;
    }
  }
  return changed;
}

function DrawingLayer({ className, mount, seed, color, dark, paused }) {
  const host = useRef(null);
  const drawing = useRef(null);
  useLayoutEffect(() => {
    const settings = { seed, color, dark, paused };
    if (drawing.current) drawing.current.update(settings);
    else {
      try {
        drawing.current = mount(host.current, settings);
      } catch (error) {
        console.warn("Could not initialize particle layer", className, error);
      }
    }
  }, [mount, seed, color, dark, paused, className]);
  useLayoutEffect(
    () => () => {
      drawing.current?.destroy();
      drawing.current = null;
    },
    []
  );
  return <div ref={host} className={className} />;
}

function render() {
  const v4 = variant === "V4";
  const calm = layer.dataset.motionIntensity === "calm";
  const props = getParticlePreset(variant);
  const visibleSides = sides.filter((side) => side.visible);
  const active = v4 || Boolean(props && supported && visibleSides.length);
  if (preview && layer.dataset.variant !== variant) updatePreviewLinks();
  layer.dataset.variant = variant;
  pauseButton.disabled = !active;
  pauseButton.hidden = reduced.matches || (!supported && !v4);
  pauseButton.querySelector(".motion-pause").hidden = paused;
  pauseButton.querySelector(".motion-resume").hidden = !paused;
  options.hidden = !preview;
  unavailable.hidden = !preview || supported || !props;
  controls.hidden = !preview && (!active || pauseButton.hidden);
  for (const button of options.querySelectorAll("[data-particle-variant]")) {
    button.setAttribute("aria-pressed", String(button.dataset.particleVariant === variant));
  }

  if (!active) {
    root?.unmount();
    root = undefined;
    return;
  }
  root ??= createRoot(layer);
  const dark = document.documentElement.dataset.theme === "dark";
  const ink = v4 ? getComputedStyle(document.documentElement).getPropertyValue("--global-theme-color").trim() : "";
  const settings = { color: ink, dark, paused: paused || reduced.matches };
  root.render(
    <>
      {visibleSides.map(({ name, variation, wide }) => (
        <div key={name} className={name === "left" ? "motion-gutter home-particles-left" : "motion-gutter home-particles-right"}>
          {supported && (
            <Particles
              key={String(reduced.matches)}
              {...props}
              particleCount={v4 ? (calm ? Math.round(props.particleCount * 0.5) : props.particleCount) : 100}
              speed={calm ? props.speed * 0.55 : props.speed}
              opacity={calm ? props.opacity * 0.65 : props.opacity}
              variation={variation}
              paused={settings.paused}
              lightMode={!dark && props.lightMode}
            />
          )}
          {v4 && wide && !calm && <DrawingLayer className="motion-structure" mount={mountEvolvingPolyhedron} seed={variation} {...settings} />}
        </div>
      ))}
      {v4 && <DrawingLayer className="motion-center" mount={mountSiteCenterDots} {...settings} />}
    </>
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
  if (listeners || !layer || !readingColumn || !options || !pauseButton || !unavailable) return;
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
