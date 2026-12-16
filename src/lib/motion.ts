const REVEAL_STAGGER_MS = 60;
const REVEAL_STAGGER_STEPS = 3;

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry, index) => {
          const element = entry.target as HTMLElement;
          const step = Math.min(index, REVEAL_STAGGER_STEPS);
          element.style.setProperty("--reveal-delay", `${step * REVEAL_STAGGER_MS}ms`);
          reveal(element);
          observer.unobserve(element);
        });
    },
    { rootMargin: "0px 0px -12% 0px" },
  );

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

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.setAttribute("data-revealed", "");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -10% 0px" },
  );
  headings.forEach((heading) => observer.observe(heading));
};

const initMagnetic = () => {
  if (!finePointer() || prefersReducedMotion()) return;

  document.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((element) => {
    if (element.dataset.magneticReady) return;
    element.dataset.magneticReady = "true";

    element.addEventListener("pointermove", (event) => {
      const rect = element.getBoundingClientRect();
      const x = (event.clientX - (rect.left + rect.width / 2)) / rect.width;
      const y = (event.clientY - (rect.top + rect.height / 2)) / rect.height;
      element.classList.add("is-tracking");
      element.style.setProperty("--mag-x", `${(x * 12).toFixed(2)}px`);
      element.style.setProperty("--mag-y", `${(y * 10).toFixed(2)}px`);
    });

    element.addEventListener("pointerleave", () => {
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
      const rect = media.getBoundingClientRect();
      glow.style.setProperty("--gx", `${event.clientX - rect.left}px`);
      glow.style.setProperty("--gy", `${event.clientY - rect.top}px`);
    });
  });
};

const initReadProgress = () => {
  const bar = document.querySelector<HTMLElement>("[data-read-progress]");
  if (!bar || prefersReducedMotion() || supportsScrollTimeline() || bar.dataset.progressReady)
    return;
  bar.dataset.progressReady = "true";

  let frame = 0;
  const update = () => {
    frame = 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!frame) frame = requestAnimationFrame(update);
    },
    { passive: true },
  );
  update();
};

const initCounts = () => {
  document.querySelectorAll<HTMLElement>("[data-count]").forEach((element) => {
    if (element.dataset.countReady) return;
    element.dataset.countReady = "true";
    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;

    const target = Number(element.textContent);
    if (!Number.isFinite(target)) return;
    element.style.display = "inline-block";
    element.style.minWidth = `${element.offsetWidth}px`;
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

const initMobileNav = () => {
  const nav = document.getElementById("mobile-nav");
  const openButton = document.getElementById("mobile-nav-open");
  const closeButton = document.getElementById("mobile-nav-close");

  if (!nav || !openButton || openButton.dataset.navReady) return;
  openButton.dataset.navReady = "true";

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

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || nav.dataset.open !== "true") return;
    setOpen(false);
    openButton.focus({ preventScroll: true });
  });

  setOpen(false);
};

export const initMotion = () => {
  document.documentElement.dataset.motion = "";
  document.documentElement.dataset.motionReady = "1";
  initReveals();
  initSplit();
  initMobileNav();
  initMagnetic();
  initCardGlow();
  initReadProgress();
  initCounts();
};
