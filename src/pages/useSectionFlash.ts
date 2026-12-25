import { useEffect, useRef, type MouseEvent } from "react";

function isInView(element: HTMLElement) {
  const box = element.getBoundingClientRect();
  const height = window.innerHeight;
  // A section longer than the viewport is visible once its beginning is visible.
  return (
    box.top >= 0 &&
    (box.bottom <= height || (box.height > height && box.top < height - 48))
  );
}

/** Navigate to a section only when necessary and briefly mark the destination. */
export function useSectionFlash(articleId?: string) {
  const cancel = useRef<(() => void) | null>(null);
  useEffect(() => () => cancel.current?.(), [articleId]);

  return (event: MouseEvent<HTMLAnchorElement>, hash: string) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    const destination = document.getElementById(hash.slice(1));
    if (!destination) return;
    const container = destination.matches("section")
      ? destination.querySelector<HTMLElement>(":scope > .blocks")
      : null;
    const target = container ?? destination;
    const cards = container
      ? Array.from(container.querySelectorAll<HTMLElement>(":scope > .block"))
      : [];
    const highlights = cards.length ? cards : [target];
    event.preventDefault();
    cancel.current?.();

    let timer: number | undefined;
    let frame: number | undefined;
    const keyboard = event.detail === 0;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    cancel.current = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      highlights.forEach((el) => el.classList.remove("toc-target-flash"));
    };

    function flash() {
      if (!target?.isConnected) return;
      if (keyboard) {
        highlights[0].tabIndex = -1;
        highlights[0].focus({ preventScroll: true });
      }
      highlights.forEach((el) => el.classList.add("toc-target-flash"));
      timer = window.setTimeout(() => {
        highlights.forEach((el) => el.classList.remove("toc-target-flash"));
      }, 1400);
    }

    if (isInView(target)) {
      flash();
      return;
    }

    target.scrollIntoView({
      behavior: reducedMotion ? "instant" : "smooth",
      block: target.offsetHeight > window.innerHeight ? "start" : "nearest",
      inline: "nearest",
    });
    if (reducedMotion) {
      flash();
      return;
    }

    const started = performance.now();
    let lastY = window.scrollY;
    let stableFrames = 0;
    function waitForScroll(now: number) {
      if (!target?.isConnected) return;
      stableFrames =
        Math.abs(window.scrollY - lastY) < 0.5 ? stableFrames + 1 : 0;
      lastY = window.scrollY;
      if (
        (now - started > 100 && (isInView(target) || stableFrames >= 4)) ||
        now - started > 1000
      ) {
        flash();
      } else {
        frame = window.requestAnimationFrame(waitForScroll);
      }
    }
    frame = window.requestAnimationFrame(waitForScroll);
  };
}
