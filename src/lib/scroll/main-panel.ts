const SCROLL_OFFSET_PX = 88;

export function getMainScrollContainer(): HTMLElement | null {
  return document.querySelector("main.app-main-scroll");
}

export function scrollElementInMain(element: HTMLElement, offset = SCROLL_OFFSET_PX): void {
  const container = getMainScrollContainer();
  if (!container) {
    element.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  const containerRect = container.getBoundingClientRect();
  const elementRect = element.getBoundingClientRect();
  const targetTop = container.scrollTop + (elementRect.top - containerRect.top) - offset;
  const maxScroll = container.scrollHeight - container.clientHeight;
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
