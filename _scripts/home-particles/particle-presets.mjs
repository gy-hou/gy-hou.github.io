/**
 * The public V4 particle field and the local A/B comparison presets.
 * A and B were captured from the React Bits live preview on 2026-12-06.
 * The renderer is supplied separately by the pinned official source.
 * Use particle-source-lock.json for the source URL and checksums.
 *
 * These values are component parameters, not literal CSS pixel sizes.
 * Keep the official lightMode color transform.
 */

export const DEFAULT_PARTICLE_VARIANT = "V4";

export const COMMON_PARTICLE_PROPS = Object.freeze({
  particleCount: 200,
  particleSpread: 10,
  particleBaseSize: 25,
  sizeRandomness: 1,
  speed: 0.08,

  shape: "circle",
  glow: 0,
  twinkle: 0,
  depthOfField: 0,
  alphaParticles: false,

  connections: true,
  cameraDistance: 20,
  disableRotation: false,
  drift: "none",
  driftSpeed: 1,
  variation: 0,

  hoverEffect: "parallax",
  hoverRadius: 140,
  clickBurst: false,
  intro: false,
  lightMode: true,
  opacity: 1,
  paused: false,

  // pixelRatio intentionally omitted:
  // preserve the renderer's device-pixel-ratio handling, capped at 2.
});

const A = Object.freeze({
  ...COMMON_PARTICLE_PROPS,
  // Three white inputs reproduce the three white color slots in the demo.
  // With lightMode=true the official renderer maps these to dark ink.
  particleColors: Object.freeze(["#ffffff", "#ffffff", "#ffffff"]),
  connectionDistance: 110,
  moveParticlesOnHover: false,
  particleHoverFactor: 1, // inactive while moveParticlesOnHover=false
});

const B = Object.freeze({
  ...A,
  // B overrides exactly these four component properties.
  particleColors: Object.freeze(["#397c7f", "#4f808c", "#668a99"]),
  connectionDistance: 120,
  moveParticlesOnHover: true,
  particleHoverFactor: 0.2,
});

const V4 = Object.freeze({
  ...A,
  particleCount: 120,
  particleBaseSize: 42,
  connectionDistance: 175,
  opacity: 0.55,
});

export const PARTICLE_PRESETS = Object.freeze({ V4, A, B });

export const PARTICLE_PREVIEW_URLS = Object.freeze({
  A: "https://www.reactbits.dev/backgrounds/particles?moveParticlesOnHover=false&clickBurst=false&intro=false&lightMode=true&particleBaseSize=25&glow=0&twinkle=0&connections=true&speed=0.08",
  B: "https://www.reactbits.dev/backgrounds/particles?clickBurst=false&intro=false&lightMode=true&particleBaseSize=25&glow=0&twinkle=0&connections=true&speed=0.08&particleColors=397c7f,4f808c,668a99&connectionDistance=120&particleHoverFactor=0.2",
});

/**
 * Return fresh props without mutating the frozen baseline.
 * "off" disables the local preview.
 * The local toolbar should keep the same Particles instance for A/B.
 */
export function getParticlePreset(variant = DEFAULT_PARTICLE_VARIANT) {
  const key = String(variant).toUpperCase();
  if (key === "OFF") return null;
  if (!Object.prototype.hasOwnProperty.call(PARTICLE_PRESETS, key)) {
    throw new RangeError("Particle variant must be V4, A, B, or off.");
  }
  const preset = PARTICLE_PRESETS[key];
  return { ...preset, particleColors: [...preset.particleColors] };
}
