"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Globe,
  History,
  LayoutGrid,
  Palette,
  SlidersHorizontal,
  TrendingUp,
  User,
} from "lucide-react";
import { DictionaryPanel } from "@/components/dictionary/DictionaryPanel";
import { ThemeEditorPanel } from "@/components/settings/ThemeEditorPanel";
import { BuyPresetsEditor } from "@/components/settings/BuyPresetsEditor";
import { HistoryView } from "@/components/history/HistoryView";
import { MetricCheckbox } from "@/components/settings/MetricCheckbox";
import { SettingsNav } from "@/components/settings/SettingsNav";
import { useSettings } from "@/lib/settings/context";
import { settingsSectionId } from "@/lib/settings/sections";
import { ALL_NAV_ITEMS } from "@/lib/navigation";
import {
  ADVANCED_METRIC_OPTIONS,
  CURRENCY_OPTIONS,
  LANGUAGE_OPTIONS,
  SIMPLIFIED_METRIC_OPTIONS,
  type AppCurrency,
  type AppLanguage,
  type ChartThemePreference,
  normalizeBuyOrderPresets,
} from "@/lib/settings/types";
import { getSettingsSectionAccent } from "@/lib/ui/accent-colors";
import { cn } from "@/lib/utils";

type MetricsTab = "simplified" | "advanced";

export function SettingsView() {
  const {
    settings,
    enabledMetrics,
    toggleMetric,
    toggleNavItem,
    resetNavItems,
    updateSettings,
    enabledCount,
    isNavItemVisible,
  } = useSettings();
  const [metricsTab, setMetricsTab] = useState<MetricsTab>("simplified");

  const metricOptions =
    metricsTab === "simplified" ? SIMPLIFIED_METRIC_OPTIONS : ADVANCED_METRIC_OPTIONS;

  return (
    <div className="mx-auto w-full max-w-6xl xl:max-w-7xl">
      <div className="space-y-6 pb-6">
        <Link
          href="/market"
          className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-zinc-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        <div>
          <h1 className="text-2xl font-semibold text-zinc-100">Settings</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Language, appearance, trade history, dictionary, and what shows on token pages.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[13rem_minmax(0,1fr)] xl:gap-10">
        <SettingsNav />

        <div className="min-w-0 space-y-6 pb-16 min-h-[calc(100vh-12rem)]">
          <SettingsSection
            id="account"
            icon={User}
            title="Account"
            description="Profile, username, banner, and bio."
          >
            <Link
              href="/profile/edit"
              className="inline-flex rounded-xl border border-zinc-800/50 bg-zinc-900/40 px-4 py-2.5 text-sm text-zinc-300 transition hover:border-zinc-600/50 hover:text-zinc-200"
            >
              Edit profile
            </Link>
          </SettingsSection>

          <SettingsSection
            id="language"
            icon={Globe}
            title="Language & region"
            description="Display language and quote currency."
          >
            <SelectRow
              label="Language"
              value={settings.language}
              onChange={(value) => updateSettings({ language: value as AppLanguage })}
              options={LANGUAGE_OPTIONS.map(({ id, label }) => ({ value: id, label }))}
            />
            <SelectRow
              label="Currency"
              value={settings.currency}
              onChange={(value) => updateSettings({ currency: value as AppCurrency })}
              options={CURRENCY_OPTIONS.map(({ id, label }) => ({ value: id, label }))}
            />
          </SettingsSection>

          <SettingsSection
            id="appearance"
            icon={Palette}
            title="Appearance"
            description="How Charcoal looks on your device."
          >
            <SelectRow
              label="Chart theme"
              value={settings.chartTheme}
              onChange={(value) => updateSettings({ chartTheme: value as ChartThemePreference })}
              options={[
                { value: "dark", label: "Dark" },
                { value: "light", label: "Light" },
                { value: "system", label: "System" },
              ]}
            />
            <ThemeEditorPanel
              theme={settings.terminalTheme}
              onChange={(terminalTheme) =>
                updateSettings({
                  terminalTheme,
                  backgroundTheme: terminalTheme.interfacePreset,
                })
              }
            />
            <ToggleRow
              label="Compact layout"
              description="Tighter spacing on feeds and tables."
              checked={settings.compactLayout}
              onChange={(checked) => updateSettings({ compactLayout: checked })}
            />
          </SettingsSection>

          <SettingsSection
            id="trading"
            icon={TrendingUp}
            title="Trading"
            description="Customize quick-buy SOL buttons on swap panels."
          >
            <BuyPresetsEditor
              presets={settings.buyOrderPresets}
              onChange={(buyOrderPresets) =>
                updateSettings({ buyOrderPresets: normalizeBuyOrderPresets(buyOrderPresets) })
              }
            />
          </SettingsSection>

          <SettingsSection
            id="notifications"
            icon={Bell}
            title="Notifications"
            description="Alerts from artists you follow on Premiere."
          >
            <ToggleRow
              label="Notification bell"
              description="Master switch — or double-click the bell in the header to pause."
              checked={settings.notificationsEnabled}
              onChange={(checked) => updateSettings({ notificationsEnabled: checked })}
            />
            <ToggleRow
              label="Premiere alerts"
              description="Premiere drops from followed artists in your bell feed."
              checked={settings.premiereAlerts}
              onChange={(checked) => updateSettings({ premiereAlerts: checked })}
            />
            <ToggleRow
              label="Announcement alerts"
              description="Videos and live streams from followed artists."
              checked={settings.announcementAlerts}
              onChange={(checked) => updateSettings({ announcementAlerts: checked })}
            />
            <ToggleRow
              label="New follower alerts"
              description="When someone follows your Rap Dev profile (artists only)."
              checked={settings.followerAlerts}
              onChange={(checked) => updateSettings({ followerAlerts: checked })}
            />
            <ToggleRow
              label="Beat drop bid alerts"
              description="When someone outbids you on an unreleased snippet."
              checked={settings.snippetBidAlerts}
              onChange={(checked) => updateSettings({ snippetBidAlerts: checked })}
            />
            <ToggleRow
              label="Price alert sounds"
              description="Play a sound on big moves (coming soon)."
              checked={settings.priceAlertSounds}
              onChange={(checked) => updateSettings({ priceAlertSounds: checked })}
            />
          </SettingsSection>

          <SettingsSection
            id="sidebar"
            icon={LayoutGrid}
            title="Sidebar navigation"
            description="Hide items you do not use. Remaining links auto-scale to fill the sidebar."
          >
            <ul className="space-y-2">
              {ALL_NAV_ITEMS.map(({ href, label, pinned, devOnly }) => (
                <li key={href}>
                  <MetricCheckbox
                    label={`${label}${devOnly ? " (Rap Dev)" : ""}${pinned ? " — pinned" : ""}`}
                    checked={pinned ? true : isNavItemVisible(href)}
                    onChange={(checked) => toggleNavItem(href, checked)}
                    disabled={Boolean(pinned)}
                    indicator="circle"
                  />
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={resetNavItems}
              className="rounded-xl border border-zinc-800/50 px-4 py-2.5 text-sm text-zinc-400 transition hover:border-zinc-600/50 hover:text-zinc-200"
            >
              Reset sidebar to default
            </button>
          </SettingsSection>

          <SettingsSection
            id="history"
            icon={History}
            title="Trade history"
            description="Your wins, losses, buys, sells, and sends in one feed."
          >
            <HistoryView embedded />
          </SettingsSection>

          <SettingsSection
            id="dictionary"
            icon={BookOpen}
            title="Dictionary"
            description="Memecoin and trading terms explained in plain language."
          >
            <DictionaryPanel embedded />
          </SettingsSection>

          <SettingsSection id="data" icon={LayoutGrid} title="Data" description="Refresh and cache behavior.">
            <ToggleRow
              label="Auto-refresh market data"
              description="Keep bubbles and feeds updating in the background."
              checked={settings.autoRefreshFeed}
              onChange={(checked) => updateSettings({ autoRefreshFeed: checked })}
            />
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.localStorage.removeItem("groundcover-search-history");
                  window.localStorage.removeItem("groundcover-watchlist");
                }
              }}
              className="rounded-xl border border-zinc-800/50 px-4 py-2.5 text-sm text-zinc-400 transition hover:border-rose-500/30 hover:text-rose-300"
            >
              Clear local watchlist & search history
            </button>
          </SettingsSection>

          <SettingsSection
            id="metrics"
            icon={SlidersHorizontal}
            title="Token page metrics"
            description={`${enabledCount} metric${enabledCount === 1 ? "" : "s"} visible on token pages.`}
          >
            <div className="mb-3 flex rounded-lg border border-zinc-800/40 p-1">
              {(["simplified", "advanced"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setMetricsTab(value)}
                  className={cn(
                    "flex-1 rounded-md py-2 text-xs font-medium capitalize transition",
                    metricsTab === value
                      ? "bg-zinc-800/60 text-zinc-200"
                      : "text-zinc-500 hover:text-zinc-300",
                  )}
                >
                  {value}
                </button>
              ))}
            </div>
            <ul className="space-y-2">
              {metricOptions.map(({ key, label }) => (
                <li key={key}>
                  <MetricCheckbox
                    label={label}
                    checked={enabledMetrics[key]}
                    onChange={(checked) => toggleMetric(key, checked)}
                  />
                </li>
              ))}
            </ul>
          </SettingsSection>
        </div>
      </div>
    </div>
  );
}

function SettingsSection({
  id,
  icon: Icon,
  title,
  description,
  children,
}: {
  id: string;
  icon: typeof Globe;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  const accent = getSettingsSectionAccent(id);

  return (
    <section
      id={settingsSectionId(id)}
      className="scroll-mt-24 rounded-2xl border border-zinc-800/40 bg-app-panel/95 p-5 lg:p-6"
    >
      <div className="mb-4 flex items-start gap-3">
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
            accent.badge,
          )}
        >
          <Icon className={cn("h-4 w-4", accent.icon)} />
        </span>
        <div>
          <h2 className="text-base font-semibold text-zinc-100">{title}</h2>
          <p className="text-sm text-zinc-500">{description}</p>
        </div>
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function SelectRow({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex items-center justify-between gap-4 rounded-xl border border-zinc-800/40 bg-zinc-900/30 px-4 py-3">
      <span className="text-sm text-zinc-300">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-lg border border-zinc-800/50 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-100 outline-none focus:border-zinc-500/50"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={(event) => {
        onChange(!checked);
        event.currentTarget.blur();
      }}
      className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border border-zinc-800/40 bg-zinc-900/30 px-4 py-3 text-left transition hover:border-zinc-700/50"
    >
      <span>
        <span className="block text-sm text-zinc-300">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-zinc-600">{description}</span>}
      </span>
      <span
        aria-hidden
        className={cn(
          "h-4 w-4 shrink-0 rounded-sm border transition",
          checked
            ? "border-emerald-500/50 bg-emerald-400/90"
            : "border-zinc-700/50 bg-zinc-950",
        )}
      />
    </button>
  );
}
