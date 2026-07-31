export type DisplayMode = "simplified" | "advanced";

export type SimplifiedMetricKey =
  | "price"
  | "marketCap"
  | "liquidity"
  | "volume"
  | "holders"
  | "topHolderConcentration"
  | "developerAllocation"
  | "vestingStatus"
  | "tokenAge";

export type AdvancedMetricKey =
  | "totalSupply"
  | "supplyStatus"
  | "circulatingSupply"
  | "developerWallet"
  | "teamTreasuryWallets"
  | "holderDistributionChart"
  | "top20Holders"
  | "vestingSchedule"
  | "liquidityPoolAddresses"
  | "liquidityLockStatus"
  | "ownershipRenounced"
  | "freezeAuthority"
  | "blacklistWhitelist"
  | "taxes"
  | "maxTransactionLimits"
  | "priceImpactEstimate"
  | "walletMovementHistory"
  | "contractAuditLinks";

export type MetricKey = SimplifiedMetricKey | AdvancedMetricKey;

export const SIMPLIFIED_METRIC_OPTIONS: {
  key: SimplifiedMetricKey;
  label: string;
}[] = [
  { key: "price", label: "Price" },
  { key: "marketCap", label: "Market cap" },
  { key: "liquidity", label: "Liquidity" },
  { key: "volume", label: "Volume" },
  { key: "holders", label: "Holders" },
  { key: "topHolderConcentration", label: "Top holder concentration" },
  { key: "developerAllocation", label: "Artist allocation" },
  { key: "vestingStatus", label: "Artist token lock status" },
  { key: "tokenAge", label: "Token age" },
];

export const ADVANCED_METRIC_OPTIONS: {
  key: AdvancedMetricKey;
  label: string;
}[] = [
  { key: "totalSupply", label: "Total supply" },
  { key: "supplyStatus", label: "Supply fixed / mintable status" },
  { key: "circulatingSupply", label: "Circulating supply" },
  { key: "developerWallet", label: "Artist wallet address" },
  { key: "teamTreasuryWallets", label: "Artist lock escrow" },
  { key: "holderDistributionChart", label: "Full holder distribution chart" },
  { key: "top20Holders", label: "Top 20 holder list" },
  { key: "vestingSchedule", label: "Detailed vesting schedule" },
  { key: "liquidityPoolAddresses", label: "Liquidity pool addresses" },
  { key: "liquidityLockStatus", label: "Liquidity lock / burn status" },
  { key: "ownershipRenounced", label: "Ownership renounced / authority status" },
  { key: "freezeAuthority", label: "Freeze authority present?" },
  { key: "blacklistWhitelist", label: "Blacklist / whitelist capability" },
  { key: "taxes", label: "Transfer / buy / sell taxes" },
  { key: "maxTransactionLimits", label: "Max transaction limits" },
  { key: "priceImpactEstimate", label: "Estimated price impact calculator" },
  { key: "walletMovementHistory", label: "Large wallet movement history" },
  { key: "contractAuditLinks", label: "Contract source / audit links" },
];

export type EnabledMetrics = Record<MetricKey, boolean>;

export interface TerminalSettings {
  enabledMetrics: EnabledMetrics;
}

export function createDefaultEnabledMetrics(): EnabledMetrics {
  const enabled = {} as EnabledMetrics;

  for (const { key } of SIMPLIFIED_METRIC_OPTIONS) {
    enabled[key] = true;
  }

  for (const { key } of ADVANCED_METRIC_OPTIONS) {
    enabled[key] = false;
  }

  return enabled;
}

export const DEFAULT_SETTINGS: TerminalSettings = {
  enabledMetrics: createDefaultEnabledMetrics(),
};

export const SETTINGS_STORAGE_KEY = "groundcover-settings";

function migrateLegacySettings(
  parsed: Partial<TerminalSettings & { displayMode?: DisplayMode }>,
): TerminalSettings {
  if (parsed.enabledMetrics) {
    return {
      enabledMetrics: {
        ...createDefaultEnabledMetrics(),
        ...parsed.enabledMetrics,
      },
    };
  }

  const enabledMetrics = createDefaultEnabledMetrics();

  if (parsed.displayMode === "advanced") {
    for (const { key } of SIMPLIFIED_METRIC_OPTIONS) {
      enabledMetrics[key] = false;
    }
    for (const { key } of ADVANCED_METRIC_OPTIONS) {
      enabledMetrics[key] = true;
    }
  }

  return { enabledMetrics };
}

export function loadSettings(): TerminalSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;

  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<
      TerminalSettings & { displayMode?: DisplayMode }
    >;
    return migrateLegacySettings(parsed);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: TerminalSettings): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function countEnabledMetrics(enabledMetrics: EnabledMetrics): number {
  return Object.values(enabledMetrics).filter(Boolean).length;
}

// Backwards-compatible exports used elsewhere
export const SIMPLIFIED_METRICS = SIMPLIFIED_METRIC_OPTIONS.map(
  (option) => option.label,
);

export const ADVANCED_METRICS = ADVANCED_METRIC_OPTIONS.map(
  (option) => option.label,
);
