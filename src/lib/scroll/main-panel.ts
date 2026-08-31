const SCROLL_OFFSET_PX = 88;

export function getMainScrollContainer(): HTMLElement | null {
  return document.querySelector("main.app-main-scroll");
}

export function scrollElementInMain(element: HTMLElement, offset = SCROLL_OFFSET_PX): void {
  const container = getMainScrollContainer();
  if (!container) {
    // Body scroll is disabled app-wide; retry once the main scroller mounts.
    requestAnimationFrame(() => {
      const retry = getMainScrollContainer();
      if (retry) scrollElementInMain(element, offset);
    });
    return;
  }

  const containerRect = container.getBoundingClientRect();
  const elementRect = element.getBoundingClientRect();
  const targetTop = container.scrollTop + (elementRect.top - containerRect.top) - offset;
  const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
  container.scrollTo({
    top: Math.min(Math.max(0, targetTop), maxScroll),
    behavior: "smooth",
  });
}

export function scrollToHashSection(hash: string, offset = SCROLL_OFFSET_PX): void {
  const id = hash.replace(/^#/, "").trim();
  if (!id) return;
  const element = document.getElementById(id);
  if (element) scrollElementInMain(element, offset);
}
