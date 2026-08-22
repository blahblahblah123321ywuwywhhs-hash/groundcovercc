"use client";

import { useCallback, useEffect, useState } from "react";
import {
  SETTINGS_SECTIONS,
  parseSettingsHash,
  settingsSectionId,
} from "@/lib/settings/sections";
import { cn } from "@/lib/utils";

interface SettingsNavProps {
  scrollRoot?: HTMLElement | null;
}

export function SettingsNav({ scrollRoot }: SettingsNavProps) {
  const [activeId, setActiveId] = useState<string>(SETTINGS_SECTIONS[0]?.id ?? "account");

  const scrollToSection = useCallback((id: string) => {
    const element = document.getElementById(settingsSectionId(id));
    element?.scrollIntoView({ behavior: "smooth", block: "start" });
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
    const elements = SETTINGS_SECTIONS.map((section) =>
      document.getElementById(settingsSectionId(section.id)),
    ).filter(Boolean) as HTMLElement[];

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        const top = visible[0]?.target.id.replace(/^settings-/, "");
        if (top) setActiveId(top);
      },
      {
        root: scrollRoot ?? null,
        rootMargin: "-20% 0px -55% 0px",
        threshold: [0.15, 0.35, 0.6],
      },
    );

    for (const element of elements) observer.observe(element);
    return () => observer.disconnect();
  }, [scrollRoot]);

  return (
    <>
      <nav
        className="hidden shrink-0 lg:block lg:w-44 xl:w-52"
        aria-label="Settings sections"
      >
        <div className="sticky top-4 space-y-1 rounded-2xl border border-purple-900/25 bg-[#0a0a0f] p-2">
          {SETTINGS_SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => scrollToSection(id)}
              className={cn(
                "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition",
                activeId === id
                  ? "bg-violet-500/15 text-violet-200"
                  : "text-zinc-500 hover:bg-zinc-900/60 hover:text-zinc-200",
              )}
            >
              <Icon className="h-4 w-4 shrink-0 opacity-80" />
              {label}
            </button>
          ))}
        </div>
      </nav>

      <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden scrollbar-none">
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
