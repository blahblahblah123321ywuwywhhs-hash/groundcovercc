"use client";

import { useSettings } from "@/lib/settings/context";
import {
  ADVANCED_METRIC_OPTIONS,
  SIMPLIFIED_METRIC_OPTIONS,
} from "@/lib/settings/types";
import type { TokenAnalytics } from "@/lib/token/analytics";
import { shortenAddress } from "@/lib/format";
import { cn } from "@/lib/utils";

interface TokenMetricsPanelProps {
  analytics: TokenAnalytics;
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-purple-900/20 py-2.5 last:border-0">
      <span className="text-xs text-zinc-500">{label}</span>
      <span className="max-w-[60%] text-right font-mono text-xs text-zinc-200">{value}</span>
    </div>
  );
}

export function TokenMetricsPanel({ analytics }: TokenMetricsPanelProps) {
  const { isMetricEnabled } = useSettings();
  const { simplified, advanced } = analytics;

  const showSimplified = SIMPLIFIED_METRIC_OPTIONS.some(({ key }) =>
    isMetricEnabled(key),
  );

  const supplyOwnershipKeys = [
    "totalSupply",
    "supplyStatus",
    "circulatingSupply",
    "developerWallet",
    "teamTreasuryWallets",
    "ownershipRenounced",
    "freezeAuthority",
  ] as const;

  const holdersVestingKeys = ["vestingSchedule"] as const;

  const liquiditySafetyKeys = [
    "liquidityPoolAddresses",
    "liquidityLockStatus",
    "blacklistWhitelist",
    "taxes",
    "maxTransactionLimits",
    "priceImpactEstimate",
    "walletMovementHistory",
    "contractAuditLinks",
  ] as const;

  const showSupplyOwnership = supplyOwnershipKeys.some((key) =>
    isMetricEnabled(key),
  );
  const showHoldersVesting =
    holdersVestingKeys.some((key) => isMetricEnabled(key)) ||
    isMetricEnabled("holderDistributionChart") ||
    isMetricEnabled("top20Holders");
  const showLiquiditySafety = liquiditySafetyKeys.some((key) =>
    isMetricEnabled(key),
  );

  const showAdvanced =
    showSupplyOwnership || showHoldersVesting || showLiquiditySafety;

  if (!showSimplified && !showAdvanced) {
    return (
      <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
        <p className="text-sm text-zinc-500">
          No metrics selected. Open settings to choose what to display.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {showSimplified && (
        <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-100">Token Metrics</h3>
            {analytics.verified && (
              <span className="rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium text-violet-300">
                Verified Launch
              </span>
            )}
          </div>
          {isMetricEnabled("price") && (
            <MetricRow label="Price" value={simplified.price} />
          )}
          {isMetricEnabled("marketCap") && (
            <MetricRow label="Market cap" value={simplified.marketCap} />
          )}
          {isMetricEnabled("liquidity") && (
            <MetricRow label="Liquidity" value={simplified.liquidity} />
          )}
          {isMetricEnabled("volume") && (
            <MetricRow label="Volume" value={simplified.volume} />
          )}
          {isMetricEnabled("holders") && (
            <MetricRow label="Holders" value={simplified.holders} />
          )}
          {isMetricEnabled("topHolderConcentration") && (
            <MetricRow
              label="Top holder concentration"
              value={simplified.topHolderConcentration}
            />
          )}
          {isMetricEnabled("developerAllocation") && (
            <MetricRow
              label="Artist allocation"
              value={simplified.developerAllocation}
            />
          )}
          {isMetricEnabled("vestingStatus") && (
            <MetricRow label="Artist token lock" value={simplified.vestingStatus} />
          )}
          {isMetricEnabled("tokenAge") && (
            <MetricRow label="Token age" value={simplified.tokenAge} />
          )}
        </div>
      )}

      {showSupplyOwnership && (
        <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
          <h3 className="mb-3 text-sm font-semibold text-zinc-100">Supply & Ownership</h3>
          {isMetricEnabled("totalSupply") && (
            <MetricRow label="Total supply" value={advanced.totalSupply} />
          )}
          {isMetricEnabled("supplyStatus") && (
            <MetricRow label="Supply fixed / mintable" value={advanced.supplyStatus} />
          )}
          {isMetricEnabled("circulatingSupply") && (
            <MetricRow label="Circulating supply" value={advanced.circulatingSupply} />
          )}
          {isMetricEnabled("developerWallet") && (
            <MetricRow label="Artist wallet" value={advanced.developerWallet} />
          )}
          {isMetricEnabled("teamTreasuryWallets") && (
            <MetricRow label="Artist lock escrow" value={advanced.teamTreasuryWallets} />
          )}
          {isMetricEnabled("ownershipRenounced") && (
            <MetricRow label="Ownership renounced" value={advanced.ownershipRenounced} />
          )}
          {isMetricEnabled("freezeAuthority") && (
            <MetricRow label="Freeze authority" value={advanced.freezeAuthority} />
          )}
        </div>
      )}

      {showHoldersVesting && (
        <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
          <h3 className="mb-3 text-sm font-semibold text-zinc-100">Holders & Vesting</h3>
          {isMetricEnabled("vestingSchedule") && (
            <MetricRow label="Vesting schedule" value={advanced.vestingSchedule} />
          )}
          {(isMetricEnabled("holderDistributionChart") ||
            isMetricEnabled("top20Holders")) && (
            <div className="mt-2">
              <p className="mb-2 text-[10px] uppercase tracking-wider text-zinc-500">
                Top holders
              </p>
              {advanced.topHolders.slice(0, 20).map((holder) => (
                <div
                  key={holder.rank}
                  className="flex items-center justify-between py-1.5 text-xs"
                >
                  <span className="text-zinc-500">#{holder.rank}</span>
                  <span className="font-mono text-zinc-400">
                    {shortenAddress(holder.address, 4)}
                  </span>
                  <span
                    className={cn(
                      "font-mono",
                      holder.percent > 10 ? "text-rose-400" : "text-zinc-300",
                    )}
                  >
                    {holder.percent > 0 ? `${holder.percent}%` : "—"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showLiquiditySafety && (
        <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
          <h3 className="mb-3 text-sm font-semibold text-zinc-100">Liquidity & Safety</h3>
          {isMetricEnabled("liquidityPoolAddresses") && (
            <MetricRow label="Liquidity pool" value={advanced.liquidityPoolAddresses} />
          )}
          {isMetricEnabled("liquidityLockStatus") && (
            <MetricRow label="Liquidity lock / burn" value={advanced.liquidityLockStatus} />
          )}
          {isMetricEnabled("blacklistWhitelist") && (
            <MetricRow label="Blacklist / whitelist" value={advanced.blacklistWhitelist} />
          )}
          {isMetricEnabled("taxes") && (
            <MetricRow label="Buy / sell taxes" value={advanced.taxes} />
          )}
          {isMetricEnabled("maxTransactionLimits") && (
            <MetricRow label="Max transaction limits" value={advanced.maxTransactionLimits} />
          )}
          {isMetricEnabled("priceImpactEstimate") && (
            <MetricRow label="Price impact (1 SOL)" value={advanced.priceImpactEstimate} />
          )}
          {isMetricEnabled("walletMovementHistory") && (
            <MetricRow label="Wallet movement (24h)" value={advanced.walletMovementHistory} />
          )}
          {isMetricEnabled("contractAuditLinks") && (
            <MetricRow label="Contract / audit links" value={advanced.contractAuditLinks} />
          )}
        </div>
      )}
    </div>
  );
}
