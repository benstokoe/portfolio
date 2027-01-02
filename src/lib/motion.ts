const REVEAL_STAGGER_MS = 60;
const REVEAL_STAGGER_STEPS = 3;

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let revealObserver: IntersectionObserver | null = null;
let splitObserver: IntersectionObserver | null = null;

/*
 * Everything below is attached to document or window, so it has to survive
 * ClientRouter navigations exactly once: observers are module-level and dropped
 * on swap, and every listener is registered behind a one-shot guard.
 */
const disconnectObservers = () => {
  revealObserver?.disconnect();
  revealObserver = null;
  splitObserver?.disconnect();
  splitObserver = null;
};

const initReveals = () => {
  const pending = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]")).filter(
    (element) => !element.hasAttribute("data-revealed"),
  );

  if (pending.length === 0) return;

  const reveal = (element: HTMLElement) => {
    element.setAttribute("data-revealed", "");
  };

  if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
    pending.forEach(reveal);
    return;
  }

  // Stagger by document order rather than the order entries arrive in a batch.
  const order = new Map(pending.map((element, index) => [element, index]));
  let remaining = pending.length;

  revealObserver?.disconnect();
  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .map((entry) => entry.target as HTMLElement)
        .sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0))
        .forEach((element, index) => {
          const step = Math.min(index, REVEAL_STAGGER_STEPS);
          element.style.setProperty("--reveal-delay", `${step * REVEAL_STAGGER_MS}ms`);
          reveal(element);
          observer.unobserve(element);
          remaining -= 1;
        });

      if (remaining <= 0) {
        observer.disconnect();
        if (revealObserver === observer) revealObserver = null;
      }
    },
    { rootMargin: "0px 0px -12% 0px" },
  );
  revealObserver = observer;

  pending.forEach((element) => observer.observe(element));
};

const supportsScrollTimeline = () => CSS.supports("animation-timeline: scroll()");
const finePointer = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

const initSplit = () => {
  const headings = Array.from(document.querySelectorAll<HTMLElement>("[data-split]")).filter(
    (element) => !element.hasAttribute("data-split-ready"),
  );
  if (headings.length === 0) return;

  const reduced = prefersReducedMotion() || typeof IntersectionObserver === "undefined";

  headings.forEach((heading) => {
    const words = (heading.textContent ?? "").trim().split(/\s+/);
    heading.replaceChildren(
      ...words.flatMap((word, index) => {
        const outer = document.createElement("span");
        outer.className = "word";
        outer.style.setProperty("--w", String(index));
        const inner = document.createElement("span");
        inner.textContent = word;
        outer.appendChild(inner);
        return index < words.length - 1 ? [outer, document.createTextNode(" ")] : [outer];
      }),
    );
    heading.setAttribute("data-split-ready", "");
    if (reduced) heading.setAttribute("data-revealed", "");
  });

  if (reduced) return;

  let remaining = headings.length;

  splitObserver?.disconnect();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.setAttribute("data-revealed", "");
        observer.unobserve(entry.target);
        remaining -= 1;
      });

      if (remaining <= 0) {
        observer.disconnect();
        if (splitObserver === observer) splitObserver = null;
      }
    },
    { rootMargin: "0px 0px -10% 0px" },
  );
  splitObserver = observer;

  headings.forEach((heading) => observer.observe(heading));
};

/*
 * Pointer handlers measure their target once per hover, not once per move: a
 * read after writing a custom property would otherwise force the layout flush
 * the previous move just invalidated. Scroll and resize drop the cache.
 */
const pointerRects = new Map<HTMLElement, DOMRect>();
let pointerRectsBound = false;

const hoverRect = (element: HTMLElement) => {
  if (!pointerRectsBound) {
    pointerRectsBound = true;
    const clear = () => pointerRects.clear();
    window.addEventListener("scroll", clear, { passive: true });
    window.addEventListener("resize", clear);
    document.addEventListener("astro:before-swap", clear);
  }

  let rect = pointerRects.get(element);
  if (!rect) {
    rect = element.getBoundingClientRect();
    pointerRects.set(element, rect);
  }
  return rect;
};

const initMagnetic = () => {
  if (!finePointer() || prefersReducedMotion()) return;

  document.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((element) => {
    if (element.dataset.magneticReady) return;
    element.dataset.magneticReady = "true";

    element.addEventListener("pointermove", (event) => {
      const rect = hoverRect(element);
      const x = (event.clientX - (rect.left + rect.width / 2)) / rect.width;
      const y = (event.clientY - (rect.top + rect.height / 2)) / rect.height;
      element.classList.add("is-tracking");
      element.style.setProperty("--mag-x", `${(x * 12).toFixed(2)}px`);
      element.style.setProperty("--mag-y", `${(y * 10).toFixed(2)}px`);
    });

    element.addEventListener("pointerleave", () => {
      pointerRects.delete(element);
      element.classList.remove("is-tracking");
      element.style.removeProperty("--mag-x");
      element.style.removeProperty("--mag-y");
    });
  });
};

const initCardGlow = () => {
  if (!finePointer() || prefersReducedMotion()) return;

  document.querySelectorAll<HTMLElement>("[data-glow]").forEach((card) => {
    if (card.dataset.glowReady) return;
    const media = card.querySelector<HTMLElement>(".card-media");
    const glow = card.querySelector<HTMLElement>(".card-glow");
    if (!media || !glow) return;
    card.dataset.glowReady = "true";

    media.addEventListener("pointermove", (event) => {
      const rect = hoverRect(media);
      glow.style.setProperty("--gx", `${event.clientX - rect.left}px`);
      glow.style.setProperty("--gy", `${event.clientY - rect.top}px`);
    });

    media.addEventListener("pointerleave", () => {
      pointerRects.delete(media);
    });
  });
};

/*
 * One scroll listener for the whole document, not one per article visited.
 * scrollHeight is read on resize and page load instead of inside the frame, so
 * scrolling costs no layout.
 */
const progressBars = new Set<HTMLElement>();
let progressFrame = 0;
let progressBound = false;
let documentHeight = 0;

const measureDocument = () => {
  documentHeight = document.documentElement.scrollHeight;
};

const updateProgress = () => {
  progressFrame = 0;

  if (documentHeight === 0) measureDocument();

  const max = documentHeight - window.innerHeight;
  const scale = max > 0 ? Math.min(window.scrollY / max, 1) : 0;

  progressBars.forEach((bar) => {
    if (!bar.isConnected) {
      progressBars.delete(bar);
      return;
    }
    bar.style.transform = `scaleX(${scale})`;
  });
};

const onProgressScroll = () => {
  if (!progressFrame) progressFrame = requestAnimationFrame(updateProgress);
};

const initReadProgress = () => {
  const bar = document.querySelector<HTMLElement>("[data-read-progress]");
  if (!bar || prefersReducedMotion() || supportsScrollTimeline()) return;

  bar.dataset.progressReady = "true";
  progressBars.add(bar);
  measureDocument();
  updateProgress();

  if (progressBound) return;
  progressBound = true;

  window.addEventListener("scroll", onProgressScroll, { passive: true });
  window.addEventListener("resize", measureDocument, { passive: true });
};

const initCounts = () => {
  const pending = Array.from(document.querySelectorAll<HTMLElement>("[data-count]")).filter(
    (element) => !element.dataset.countReady,
  );

  if (pending.length === 0 || prefersReducedMotion() || typeof IntersectionObserver === "undefined")
    return;

  const animated = pending.flatMap((element) => {
    element.dataset.countReady = "true";

    const target = Number(element.textContent);
    if (!Number.isFinite(target)) return [];

    element.style.display = "inline-block";
    return [{ element, target }];
  });

  if (animated.length === 0) return;

  // Read every width before writing any of them back, so the loop settles in one
  // layout instead of forcing a reflow per element.
  const widths = animated.map(({ element }) => element.offsetWidth);

  animated.forEach(({ element, target }, index) => {
    element.style.minWidth = `${widths[index]}px`;
    element.style.textAlign = "right";
    element.style.fontVariantNumeric = "tabular-nums";
    element.textContent = "0";

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const duration = 900;
        const tick = (now: number) => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 4);
          element.textContent = String(Math.round(target * eased));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    observer.observe(element);
  });
};

/*
 * The client band scrolls on a CSS animation; scroll velocity briefly raises
 * its playback rate so the band leans into fast scrolling and eases back to
 * its resting pace. One scroll listener drives every track on the page.
 */
const MARQUEE_BASE_SPEED = 1;
const MARQUEE_FAST_SPEED = 42 / 17;
const marqueeTracks = new Set<HTMLElement>();
const marqueeSpeeds = new Map<HTMLElement, number>();
const marqueeAnimations = new Map<HTMLElement, Animation[]>();
let marqueeFrame = 0;
let marqueeTarget = MARQUEE_BASE_SPEED;
let marqueeLastY = 0;
let marqueeSettleTimer = 0;
let marqueeBound = false;

const stepMarquee = () => {
  marqueeFrame = 0;
  let moving = false;

  marqueeTracks.forEach((track) => {
    if (!track.isConnected) {
      marqueeTracks.delete(track);
      marqueeSpeeds.delete(track);
      marqueeAnimations.delete(track);
      return;
    }

    const current = marqueeSpeeds.get(track) ?? MARQUEE_BASE_SPEED;
    const next = current + (marqueeTarget - current) * 0.14;
    const settled = Math.abs(marqueeTarget - next) < 0.005;
    const value = settled ? marqueeTarget : next;

    marqueeSpeeds.set(track, value);
    let animations = marqueeAnimations.get(track);
    if (!animations || animations.length === 0) {
      animations = track.getAnimations();
      if (animations.length > 0) marqueeAnimations.set(track, animations);
    }
    animations.forEach((animation) => {
      animation.playbackRate = value;
    });

    if (!settled || Math.abs(value - MARQUEE_BASE_SPEED) > 0.01) moving = true;
  });

  if (moving) marqueeFrame = requestAnimationFrame(stepMarquee);
};

const onMarqueeScroll = () => {
  if (marqueeTracks.size === 0) return;

  const y = window.scrollY;
  const delta = Math.abs(y - marqueeLastY);
  marqueeLastY = y;
  const boost = Math.min(delta / 18, 1);
  marqueeTarget = MARQUEE_BASE_SPEED + boost * (MARQUEE_FAST_SPEED - MARQUEE_BASE_SPEED);

  if (!marqueeFrame) marqueeFrame = requestAnimationFrame(stepMarquee);
  window.clearTimeout(marqueeSettleTimer);
  marqueeSettleTimer = window.setTimeout(() => {
    marqueeTarget = MARQUEE_BASE_SPEED;
    if (!marqueeFrame) marqueeFrame = requestAnimationFrame(stepMarquee);
  }, 180);
};

const initClientMarquee = () => {
  const tracks = Array.from(document.querySelectorAll<HTMLElement>(".client-track"));
  if (tracks.length === 0 || prefersReducedMotion()) return;

  tracks.forEach((track) => {
    marqueeTracks.add(track);
    marqueeSpeeds.set(track, MARQUEE_BASE_SPEED);
  });

  marqueeLastY = window.scrollY;
  if (marqueeBound) return;
  marqueeBound = true;
  window.addEventListener("scroll", onMarqueeScroll, { passive: true });
};

/*
 * The drawer's own listeners live on elements that ClientRouter replaces, but
 * Escape has to be caught on document. One listener, pointed at whichever nav is
 * current.
 */
let closeCurrentNav: (() => void) | null = null;
let navKeydownBound = false;

const initMobileNav = () => {
  const nav = document.getElementById("mobile-nav");
  const openButton = document.getElementById("mobile-nav-open");
  const closeButton = document.getElementById("mobile-nav-close");

  if (!nav || !openButton) return;
  if (nav.dataset.navReady) return;
  nav.dataset.navReady = "true";

  const backdrop = [document.getElementById("main"), document.getElementById("site-footer")].filter(
    (element): element is HTMLElement => element !== null,
  );

  const focusables = () =>
    Array.from(nav.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")).filter(
      (element) => element.getClientRects().length > 0,
    );

  const setOpen = (open: boolean) => {
    nav.dataset.open = String(open);
    nav.toggleAttribute("inert", !open);
    openButton.setAttribute("aria-expanded", String(open));
    backdrop.forEach((element) => element.toggleAttribute("inert", open));
    document.documentElement.classList.toggle("nav-open", open);
  };

  openButton.addEventListener("click", () => {
    setOpen(true);
    closeButton?.focus({ preventScroll: true });
  });

  closeButton?.addEventListener("click", () => {
    setOpen(false);
    openButton.focus({ preventScroll: true });
  });

  nav.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || nav.dataset.open !== "true") return;
    const items = focusables();
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  closeCurrentNav = () => {
    if (!nav.isConnected || nav.dataset.open !== "true") return;
    setOpen(false);
    openButton.focus({ preventScroll: true });
  };

  if (!navKeydownBound) {
    navKeydownBound = true;
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      closeCurrentNav?.();
    });
  }

  setOpen(false);
};

document.addEventListener("astro:before-swap", () => {
  disconnectObservers();
  progressBars.clear();
  marqueeTracks.clear();
  marqueeSpeeds.clear();
  marqueeAnimations.clear();
  marqueeTarget = MARQUEE_BASE_SPEED;
  window.clearTimeout(marqueeSettleTimer);
  if (marqueeFrame) cancelAnimationFrame(marqueeFrame);
  marqueeFrame = 0;
  closeCurrentNav = null;
  documentHeight = 0;
});

document.addEventListener("astro:page-load", measureDocument);

export const initMotion = () => {
  document.documentElement.dataset.motion = "";
  document.documentElement.dataset.motionReady = "1";
  initReveals();
  initSplit();
  initMobileNav();
  initMagnetic();
  initCardGlow();
  initClientMarquee();
  initReadProgress();
  initCounts();
};
