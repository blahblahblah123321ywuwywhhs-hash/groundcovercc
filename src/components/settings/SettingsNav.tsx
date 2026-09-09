"use client";

import { useCallback, useEffect, useState } from "react";
import {
  SETTINGS_SECTIONS,
  parseSettingsHash,
  settingsSectionId,
} from "@/lib/settings/sections";
import { getMainScrollContainer, scrollElementInMain } from "@/lib/scroll/main-panel";
import { getSettingsSectionAccent } from "@/lib/ui/accent-colors";
import { cn } from "@/lib/utils";

export function SettingsNav() {
  const [activeId, setActiveId] = useState<string>(SETTINGS_SECTIONS[0]?.id ?? "account");
  const [scrollRoot, setScrollRoot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setScrollRoot(getMainScrollContainer());
  }, []);

  const scrollToSection = useCallback((id: string) => {
    setActiveId(id);
    window.history.replaceState(null, "", `#${id}`);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const element = document.getElementById(settingsSectionId(id));
        if (element) scrollElementInMain(element);
      });
    });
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
        <div className="sticky top-20 space-y-0.5 rounded-2xl border border-zinc-800/40 bg-[#181818] p-2">
          {SETTINGS_SECTIONS.map(({ id, label, icon: Icon }) => {
            const accent = getSettingsSectionAccent(id);
            const active = activeId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => scrollToSection(id)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition",
                  active
                    ? "bg-zinc-800/60 text-zinc-200"
                    : "text-zinc-500 hover:bg-zinc-900/60 hover:text-zinc-200",
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? accent.icon : `${accent.icon} opacity-60`,
                  )}
                />
                <span className="leading-snug">{label}</span>
              </button>
            );
          })}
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
                ? "border-zinc-600/50 bg-zinc-800/60 text-zinc-200"
                : "border-zinc-800/50 text-zinc-500",
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
}
