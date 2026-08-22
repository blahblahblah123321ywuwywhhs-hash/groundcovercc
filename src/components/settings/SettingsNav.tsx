"use client";

import { useCallback, useEffect, useState } from "react";
import {
  SETTINGS_SECTIONS,
  parseSettingsHash,
  settingsSectionId,
} from "@/lib/settings/sections";
import { cn } from "@/lib/utils";

const SCROLL_OFFSET_PX = 88;

function getMainScrollContainer(): HTMLElement | null {
  return document.querySelector("main.app-main-scroll");
}

function scrollElementInMain(element: HTMLElement, offset = SCROLL_OFFSET_PX): void {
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

export function SettingsNav() {
  const [activeId, setActiveId] = useState<string>(SETTINGS_SECTIONS[0]?.id ?? "account");
  const [scrollRoot, setScrollRoot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setScrollRoot(getMainScrollContainer());
  }, []);

  const scrollToSection = useCallback((id: string) => {
    const element = document.getElementById(settingsSectionId(id));
    if (element) scrollElementInMain(element);
    setActiveId(id);
    window.history.replaceState(null, "", `#${id}`);
  }, []);

  useEffect(() => {
    const fromHash = parseSettingsHash(window.location.hash);
    if (fromHash) {
      requestAnimationFrame(() => scrollToSection(fromHash));
    }
  }, [scrollToSection]);

  useEffect(() => {
    const onHashChange = () => {
      const fromHash = parseSettingsHash(window.location.hash);
      if (fromHash) scrollToSection(fromHash);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [scrollToSection]);

  useEffect(() => {
    const root = scrollRoot ?? getMainScrollContainer();
    if (!root) return;

    const elements = SETTINGS_SECTIONS.map((section) =>
      document.getElementById(settingsSectionId(section.id)),
    ).filter(Boolean) as HTMLElement[];

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const top = visible[0]?.target.id.replace(/^settings-/, "");
        if (top) setActiveId(top);
      },
      {
        root,
        rootMargin: "-88px 0px -45% 0px",
        threshold: [0.12, 0.35],
      },
    );

    for (const element of elements) observer.observe(element);
    return () => observer.disconnect();
  }, [scrollRoot]);

  return (
    <>
      <nav
        className="hidden shrink-0 lg:block lg:w-48 xl:w-52"
        aria-label="Settings sections"
      >
        <div className="sticky top-20 space-y-0.5 rounded-2xl border border-purple-900/25 bg-[#0a0a0f] p-2">
          {SETTINGS_SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => scrollToSection(id)}
              className={cn(
                "flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition",
                activeId === id
                  ? "bg-violet-500/15 text-violet-200"
                  : "text-zinc-500 hover:bg-zinc-900/60 hover:text-zinc-200",
              )}
            >
              <Icon className="h-4 w-4 shrink-0 opacity-80" />
              <span className="leading-snug">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:hidden scrollbar-none">
        {SETTINGS_SECTIONS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => scrollToSection(id)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition",
              activeId === id
                ? "border-violet-500/40 bg-violet-500/15 text-violet-200"
                : "border-purple-900/30 text-zinc-500",
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
}
