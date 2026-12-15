const REVEAL_STAGGER_MS = 60;
const REVEAL_STAGGER_STEPS = 3;
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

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

const initMobileNav = () => {
  const nav = document.getElementById("mobile-nav");
  const openButton = document.getElementById("mobile-nav-open");
  const closeButton = document.getElementById("mobile-nav-close");

  if (!nav || !openButton || openButton.dataset.navReady) return;
  openButton.dataset.navReady = "true";

  const setOpen = (open: boolean) => {
    nav.dataset.open = String(open);
    nav.toggleAttribute("inert", !open);
    openButton.setAttribute("aria-expanded", String(open));
  };

  openButton.addEventListener("click", () => {
    setOpen(true);
    closeButton?.focus({ preventScroll: true });
  });

  closeButton?.addEventListener("click", () => {
    setOpen(false);
    openButton.focus({ preventScroll: true });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || nav.dataset.open !== "true") return;
    setOpen(false);
    openButton.focus({ preventScroll: true });
  });

  setOpen(false);
};

const popVote = (button: HTMLButtonElement, counts: HTMLElement[]) => {
  if (prefersReducedMotion()) return;

  if (button.getAnimations().length === 0) {
    button.animate(
      [{ transform: "scale(0.96)" }, { transform: "scale(1.05)" }, { transform: "scale(1)" }],
      { duration: 320, easing: EASE_OUT },
    );
  }

  counts.forEach((count) => {
    count.animate(
      [
        { opacity: 0.4, transform: "translateY(6px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 240, easing: EASE_OUT },
    );
  });
};

const initVotes = () => {
  document.querySelectorAll<HTMLButtonElement>("[data-vote-uid]").forEach((button) => {
    if (button.dataset.voteReady) return;
    button.dataset.voteReady = "true";

    button.addEventListener("click", async () => {
      const response = await fetch(`/api/vote/${button.dataset.voteUid}`, { method: "POST" });
      if (!response.ok) return;

      const { votes } = (await response.json()) as { votes: number };
      const counts = Array.from(document.querySelectorAll<HTMLElement>("[data-vote-count]"));

      counts.forEach((count) => {
        count.textContent = String(votes);
      });

      popVote(button, counts);
    });
  });
};

export const initMotion = () => {
  document.documentElement.dataset.motion = "";
  document.documentElement.dataset.motionReady = "1";
  initReveals();
  initMobileNav();
  initVotes();
};
