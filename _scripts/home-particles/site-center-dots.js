import { mountCenterDotsV4 } from "./center-dots-v4.js";

// Protect the actual reading and interaction boxes, leaving inter-paragraph space available.
const contentSelector = [
  "h1, h2, h3, h4, h5, h6, p, li, dt, dd, table, pre, blockquote, figure, figcaption",
  "a, button, input, select, textarea, label, summary, nav, img, video, iframe",
  ".card, .project-row, .home-collaboration, .home-email-addresses, .publication-record",
].join(", ");
const floatingSelector = "#navbar, footer, #toc-sidebar, #home-motion-controls, #ai-chat-btn, #ai-chat-panel, #back-to-top, [role=dialog]";

export function mountSiteCenterDots(host, { color, dark = false, paused = false } = {}) {
  const main = document.querySelector('body > [role="main"]');
  const mobile = window.matchMedia("(max-width: 680px)");
  const abort = new AbortController();
  let refreshFrame = 0;
  let disposed = false;

  const guards = () => [...(main?.querySelectorAll(contentSelector) || []), ...document.querySelectorAll(floatingSelector)];
  const dots = mountCenterDotsV4(host, {
    areaElement: main || host,
    portraitElement: main?.querySelector("img.homepage-portrait"),
    introElement: main?.querySelector(".home-biography"),
    protectedElements: guards(),
    count: mobile.matches ? 8 : 18,
    topInsetExpansion: 30,
    color,
    opacity: dark ? 0.5 : 0.44,
    paused,
    onLayout: ({ portrait, intro, center, total }) => {
      host.dataset.dotsPortrait = portrait;
      host.dataset.dotsIntro = intro;
      host.dataset.dotsCenter = center;
      host.dataset.dotsCount = total;
    },
  });

  function refresh() {
    if (disposed || refreshFrame) return;
    refreshFrame = requestAnimationFrame(() => {
      refreshFrame = 0;
      dots.update({ protectedElements: guards(), count: mobile.matches ? 8 : 18 });
    });
  }

  // Text may reflow without changing the outer column's dimensions. Newly inserted controls,
  // translated text, disclosures and hidden search results also change the protected geometry.
  const changes = new MutationObserver(refresh);
  if (main) changes.observe(main, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "open", "class", "style"] });
  // The scroll progress bar sets body padding after measuring the navbar. The main
  // column and buttons can shift by several pixels without any change to their sizes.
  changes.observe(document.body, { childList: true, attributes: true, attributeFilter: ["class", "style"] });

  const shifts = window.PerformanceObserver?.supportedEntryTypes?.includes("layout-shift") ? new PerformanceObserver(refresh) : null;
  shifts?.observe({ type: "layout-shift" });

  const { signal } = abort;
  mobile.addEventListener("change", refresh, { signal });
  document.addEventListener("site-language-change", refresh, { signal });
  document.addEventListener("toggle", refresh, { signal, capture: true });
  document.addEventListener("load", refresh, { signal, capture: true });
  document.fonts?.addEventListener("loadingdone", refresh, { signal });
  document.fonts?.ready.then(refresh);

  return {
    update({ dark, ...next } = {}) {
      if (dark !== undefined) next.opacity = dark ? 0.5 : 0.44;
      dots.update(next);
    },
    resize: dots.resize,
    getCount: dots.getCount,
    getCountsByZone: dots.getCountsByZone,
    destroy() {
      if (disposed) return;
      disposed = true;
      abort.abort();
      changes.disconnect();
      shifts?.disconnect();
      cancelAnimationFrame(refreshFrame);
      dots.destroy();
      for (const key of ["dotsPortrait", "dotsIntro", "dotsCenter", "dotsCount"]) delete host.dataset[key];
    },
  };
}
