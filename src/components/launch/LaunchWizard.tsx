"use client";

import { useCallback, useEffect, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Loader2, Rocket, Settings2, Sparkles } from "lucide-react";
import { SafeguardBadges } from "@/components/launch/SafeguardBadges";
import { buildCreateTokenTransaction } from "@/lib/launch/create-token";
import {
  FAN_GUARDRAIL_POLICY,
  validateLaunchFanGuardrails,
} from "@/lib/launch/fan-guardrails";
import { ARTIST_ALLOCATION_MAX_PCT, LAUNCH_DEFAULTS, LAUNCH_PARTNER_MAX_PCT } from "@/lib/launch/constants";
import {
  buildRecommendedLaunchConfig,
  recommendedLiquiditySol,
  RECOMMENDED_LAUNCH_PRESET,
} from "@/lib/launch/recommended-settings";
import type { RegisteredLaunch } from "@/lib/launch/types";
import {
  allSafeguardsEnabled,
  buildSafeguards,
  computeAllocationAmounts,
  defaultLaunchConfig,
  normalizeLaunchConfig,
  partnerAllocationAmount,
  validateLaunchConfig,
  validateLaunchPartner,
  type AffiliatedWallet,
  type LaunchConfig,
  type LaunchPartner,
} from "@/lib/launch/types";
import { cn } from "@/lib/utils";

type SetupMode = "recommended" | "advanced";

export function LaunchWizard() {
  const { connection } = useConnection();
  const { publicKey, signTransaction, connected } = useWallet();
  const [setupMode, setSetupMode] = useState<SetupMode>("recommended");
  const [config, setConfig] = useState<LaunchConfig>(defaultLaunchConfig());
  const [liquiditySol, setLiquiditySol] = useState(recommendedLiquiditySol());
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [launching, setLaunching] = useState(false);
  const [includePartner, setIncludePartner] = useState(false);
  const [premiereEnabled, setPremiereEnabled] = useState<boolean>(
    RECOMMENDED_LAUNCH_PRESET.premiereEnabled,
  );
  const [premiereDelayHours, setPremiereDelayHours] = useState(
    String(RECOMMENDED_LAUNCH_PRESET.premiereDelayHours),
  );
  const [partner, setPartner] = useState<LaunchPartner>({
    displayName: "",
    wallet: "",
    allocationPct: 2,
    vestingCliffDays: LAUNCH_DEFAULTS.vestingCliffDays,
    vestingDurationDays: LAUNCH_DEFAULTS.vestingDurationDays,
  });
  const [launchBlock, setLaunchBlock] = useState<string | null>(null);
  const [eraPredecessorMint, setEraPredecessorMint] = useState<string | null>(null);
  const [affiliatedWallets, setAffiliatedWallets] = useState<AffiliatedWallet[]>([]);
  const [affiliatedDisclosure, setAffiliatedDisclosure] = useState(false);

  const addAffiliatedWallet = () => {
    setAffiliatedWallets((prev) => {
      if (prev.length >= FAN_GUARDRAIL_POLICY.maxAffiliatedWallets) return prev;
      return [...prev, { label: "", wallet: "", holdCapPct: 0 }];
    });
  };

  const updateAffiliatedWallet = (index: number, patch: Partial<AffiliatedWallet>) => {
    setAffiliatedWallets((prev) =>
      prev.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)),
    );
  };

  const removeAffiliatedWallet = (index: number) => {
    setAffiliatedWallets((prev) => prev.filter((_, i) => i !== index));
  };

  const applyRecommended = useCallback(() => {
    setConfig((prev) =>
      buildRecommendedLaunchConfig({
        name: prev.name,
        symbol: prev.symbol,
        description: prev.description,
        imageUrl: prev.imageUrl,
      }),
    );
    setLiquiditySol(recommendedLiquiditySol());
    setPremiereEnabled(RECOMMENDED_LAUNCH_PRESET.premiereEnabled);
    setPremiereDelayHours(String(RECOMMENDED_LAUNCH_PRESET.premiereDelayHours));
    setIncludePartner(false);
  }, []);

  useEffect(() => {
    if (setupMode === "recommended") applyRecommended();
  }, [setupMode, applyRecommended]);

  useEffect(() => {
    if (!connected) return;
    fetch("/api/launch")
      .then((res) => res.json())
      .then((json: { launches?: RegisteredLaunch[] }) => {
        const launches = json.launches ?? [];
        const live = launches.find(
          (launch) => (launch.lifecycleStatus ?? "live") === "live" && !launch.archivedAt,
        );
        if (live) {
          setLaunchBlock(
            `You already have live coin ${live.config.symbol}. Retire it or start Era II sunset before launching again.`,
          );
          setEraPredecessorMint(null);
          return;
        }
        const sunset = launches.find(
          (launch) =>
            launch.graduatedAt &&
            (launch.lifecycleStatus === "sunset_notice" ||
              launch.lifecycleStatus === "sunset_closing"),
        );
        setEraPredecessorMint(sunset?.mint ?? null);
        setLaunchBlock(null);
      })
      .catch(() => {});
  }, [connected]);

  const safeguards = buildSafeguards(config);
  const artistWallet = publicKey?.toBase58() ?? "";
  const validationErrors = validateLaunchConfig(config);
  const fanGuardrailErrors =
    connected && publicKey
      ? validateLaunchFanGuardrails({
          config,
          affiliatedWallets,
          artistWallet,
          affiliatedDisclosureAt: affiliatedDisclosure ? Date.now() : null,
        })
      : [];
  const partnerErrors = connected && publicKey
    ? validateLaunchPartner(includePartner ? partner : null, artistWallet)
    : [];
  const allErrors = [...validationErrors, ...fanGuardrailErrors, ...partnerErrors];
  const { devAmount, publicAmount } = computeAllocationAmounts(config);

  const updateConfig = useCallback(
    (patch: Partial<LaunchConfig>) => setConfig((prev) => ({ ...prev, ...patch })),
    [],
  );

  const launch = async () => {
    if (!connected || !publicKey || !signTransaction) {
      setError("Connect your Solana wallet to launch");
      return;
    }

    if (allErrors.length > 0) {
      setError(allErrors[0]?.message ?? "Invalid configuration");
      return;
    }

    const parsedLiquidity = Number(liquiditySol);
    if (!Number.isFinite(parsedLiquidity) || parsedLiquidity < config.minLiquiditySol) {
      setError(`Minimum liquidity is ${config.minLiquiditySol} SOL`);
      return;
    }

    if (!allSafeguardsEnabled(safeguards)) {
      setError("All safeguards must be enabled");
      return;
    }

    if (launchBlock) {
      setError(launchBlock);
      return;
    }

    setLaunching(true);
    setError(null);
    setStatus("Building token transaction...");

    try {
      const {
        transaction,
        mintKeypair,
        vestingAccountKeypair,
        mint,
        vestingAccount,
        devAmount: dev,
      } = await buildCreateTokenTransaction({
        connection,
        payer: publicKey,
        config: normalizeLaunchConfig(config),
      });

      transaction.partialSign(mintKeypair, vestingAccountKeypair);
      const signed = await signTransaction(transaction);

      setStatus("Confirming on-chain...");
      const signature = await connection.sendRawTransaction(signed.serialize(), {
        skipPreflight: false,
        maxRetries: 2,
      });
      await connection.confirmTransaction(signature, "confirmed");

      setStatus("Registering launch...");
      const now = Date.now();
      const parsedPremiereDelay = Number(premiereDelayHours);
      const premiereAt =
        premiereEnabled && Number.isFinite(parsedPremiereDelay) && parsedPremiereDelay > 0
          ? now + parsedPremiereDelay * 3_600_000
          : undefined;

      const res = await fetch("/api/launch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: crypto.randomUUID(),
          mint,
          creator: publicKey.toBase58(),
          artistWallet: publicKey.toBase58(),
          ownershipModel: "artist",
          status: "pending_liquidity",
          config: {
            ...normalizeLaunchConfig(config),
            premiereEnabled,
            premiereDelayHours: premiereEnabled ? parsedPremiereDelay : undefined,
          },
          safeguards: {
            fixedSupply: true,
            devAllocation: true,
            vesting: true,
            minLiquidity: true,
            maxWallet: true,
          },
          vesting: {
            totalAmount: dev,
            cliffDays: config.vestingCliffDays,
            durationDays: config.vestingDurationDays,
            startTimestamp: now,
          },
          vestingAccount,
          liquiditySol: parsedLiquidity,
          launchEndsAt: now + config.launchPeriodHours * 3_600_000,
          mintAuthorityRevoked: true,
          onChainVerified: false,
          lpLockVerified: false,
          launchPartner: includePartner
            ? {
                ...partner,
                displayName: partner.displayName.trim(),
                wallet: partner.wallet.trim(),
                vestingCliffDays: config.vestingCliffDays,
                vestingDurationDays: config.vestingDurationDays,
              }
            : null,
          affiliatedWallets: affiliatedWallets.map((entry) => ({
            label: entry.label.trim(),
            wallet: entry.wallet.trim(),
            holdCapPct: entry.holdCapPct,
          })),
          affiliatedDisclosureAt: now,
          premiereAt,
          premiereEnabled,
          createdAt: now,
          ...(eraPredecessorMint ? { predecessorMint: eraPredecessorMint } : {}),
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Registration failed");

      setStatus(
        setupMode === "recommended"
          ? `Coin created (${mint.slice(0, 8)}…). Next step: add ${parsedLiquidity} SOL liquidity and lock the pool — then fans can stack.`
          : `Token created (${mint.slice(0, 8)}...). Next: add liquidity, lock LP, then PATCH launch with pool address to go fully verified.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Launch failed");
      setStatus(null);
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div className="rounded-xl border border-zinc-800/40 bg-[#181818] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            {setupMode === "recommended" ? "Launch your coin" : "Advanced configuration"}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            {setupMode === "recommended"
              ? "Name it, connect wallet, launch — recommended safety is already on."
              : "Full control over vesting, limits, and premiere."}
          </p>
        </div>
        <SafeguardBadges safeguards={safeguards} compact />
      </div>

      <div className="mb-5 grid grid-cols-2 gap-2 rounded-lg border border-zinc-800/50 p-1">
        <button
          type="button"
          onClick={() => setSetupMode("recommended")}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-md py-2.5 text-sm font-medium transition",
            setupMode === "recommended"
              ? "bg-zinc-800/60 text-zinc-200"
              : "text-zinc-500 hover:text-zinc-300",
          )}
        >
          <Sparkles className="h-4 w-4" />
          Recommended
        </button>
        <button
          type="button"
          onClick={() => setSetupMode("advanced")}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-md py-2.5 text-sm font-medium transition",
            setupMode === "advanced"
              ? "bg-zinc-800 text-zinc-200"
              : "text-zinc-500 hover:text-zinc-300",
          )}
        >
          <Settings2 className="h-4 w-4" />
          Advanced
        </button>
      </div>

      {setupMode === "recommended" && (
        <div className="mb-5 rounded-lg border border-zinc-700/40 bg-zinc-800/40 px-3 py-2.5 text-xs leading-relaxed text-zinc-100/90">
          <span className="font-medium text-zinc-200">Recommended pack active.</span> 10% locked
          for 1 year, 2% fan buy cap day 1, premiere countdown, and liquidity minimum — already
          set. Name your coin and list any mod/friend wallets below.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Coin name">
          <input
            value={config.name}
            onChange={(e) => updateConfig({ name: e.target.value })}
            className={inputClass}
            maxLength={64}
            placeholder="e.g. Northside Coin"
          />
        </Field>
        <Field label="Ticker symbol">
          <input
            value={config.symbol}
            onChange={(e) => updateConfig({ symbol: e.target.value.toUpperCase() })}
            className={inputClass}
            maxLength={10}
            placeholder="e.g. NORTH"
          />
        </Field>

        {setupMode === "recommended" ? (
          <>
            <Field label="SOL for the fan pool" className="sm:col-span-2">
              <input
                type="number"
                min={RECOMMENDED_LAUNCH_PRESET.minLiquiditySol}
                value={liquiditySol}
                onChange={(e) => setLiquiditySol(e.target.value)}
                className={inputClass}
              />
              <p className="mt-1.5 text-[11px] text-zinc-600">
                Minimum {RECOMMENDED_LAUNCH_PRESET.minLiquiditySol} SOL. This is what fans trade
                against — not money in your pocket.
              </p>
            </Field>
            <div className="sm:col-span-2 rounded-lg border border-zinc-800/40 bg-zinc-900/30 px-3 py-2.5 text-xs text-zinc-500">
              Premiere countdown: {premiereDelayHours}h · Max wallet day 1:{" "}
              {config.maxWalletPct}% · Your share: {config.devAllocationPct}% (locked)
            </div>
          </>
        ) : (
          <>
            <Field label="Fixed Supply" className="sm:col-span-2">
              <div className="rounded-lg border border-zinc-700/40 bg-zinc-800/40 px-3 py-2.5 text-sm text-zinc-200">
                {LAUNCH_DEFAULTS.totalSupply.toLocaleString()} tokens · mint authority revoked on
                deploy
              </div>
            </Field>
            <Field label={`Artist Allocation (max ${ARTIST_ALLOCATION_MAX_PCT}%)`}>
              <input
                type="number"
                value={config.devAllocationPct}
                onChange={(e) => updateConfig({ devAllocationPct: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
            <Field label="Max Wallet (%)">
              <input
                type="number"
                step="0.1"
                value={config.maxWalletPct}
                onChange={(e) => updateConfig({ maxWalletPct: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
            <Field label="Vesting Cliff (days)">
              <input
                type="number"
                value={config.vestingCliffDays}
                onChange={(e) => updateConfig({ vestingCliffDays: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
            <Field label="Vesting Duration (days)">
              <input
                type="number"
                value={config.vestingDurationDays}
                onChange={(e) => updateConfig({ vestingDurationDays: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
            <Field label="Min Liquidity (SOL)">
              <input
                type="number"
                value={config.minLiquiditySol}
                onChange={(e) => updateConfig({ minLiquiditySol: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
            <Field label="Launch Period (hours)">
              <input
                type="number"
                value={config.launchPeriodHours}
                onChange={(e) => updateConfig({ launchPeriodHours: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>

            <div className="sm:col-span-2 rounded-xl border border-zinc-800/40 bg-zinc-900/30 p-4">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={premiereEnabled}
                  onChange={(event) => setPremiereEnabled(event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-zinc-700/50 bg-zinc-950"
                />
                <div>
                  <p className="text-sm font-medium text-zinc-200">Premiere launch countdown</p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                    Schedule a public drop timer on the Premiere tab before trading goes live.
                  </p>
                </div>
              </label>

              {premiereEnabled && (
                <div className="mt-4">
                  <Field label="Countdown (hours from now)">
                    <input
                      type="number"
                      min={1}
                      max={168}
                      value={premiereDelayHours}
                      onChange={(event) => setPremiereDelayHours(event.target.value)}
                      className={inputClass}
                    />
                  </Field>
                </div>
              )}
            </div>

            <Field label="Initial Liquidity (SOL)" className="sm:col-span-2">
              <input
                type="number"
                value={liquiditySol}
                onChange={(e) => setLiquiditySol(e.target.value)}
                className={inputClass}
              />
            </Field>

            <div className="sm:col-span-2 rounded-xl border border-zinc-800/40 bg-zinc-900/30 p-4">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={includePartner}
                  onChange={(event) => setIncludePartner(event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-zinc-700/50 bg-zinc-950"
                />
                <div>
                  <p className="text-sm font-medium text-zinc-200">Add launch partner (optional)</p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                    Memecoin advisor who helps with strategy and liquidity. Advisory only — no admin
                    keys. Max {LAUNCH_PARTNER_MAX_PCT}% allocation, same vesting rules.
                  </p>
                </div>
              </label>

              {includePartner && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Partner name">
                    <input
                      value={partner.displayName}
                      onChange={(e) =>
                        setPartner((prev) => ({ ...prev, displayName: e.target.value }))
                      }
                      className={inputClass}
                      maxLength={64}
                      placeholder="e.g. Launch advisor"
                    />
                  </Field>
                  <Field label="Partner wallet">
                    <input
                      value={partner.wallet}
                      onChange={(e) =>
                        setPartner((prev) => ({ ...prev, wallet: e.target.value.trim() }))
                      }
                      className={inputClass}
                      placeholder="Solana wallet address"
                    />
                  </Field>
                  <Field label={`Partner allocation (max ${LAUNCH_PARTNER_MAX_PCT}%)`}>
                    <input
                      type="number"
                      value={partner.allocationPct}
                      onChange={(e) =>
                        setPartner((prev) => ({
                          ...prev,
                          allocationPct: Number(e.target.value),
                        }))
                      }
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Partner vesting">
                    <div className="rounded-lg border border-zinc-800/40 bg-zinc-950/60 px-3 py-2.5 text-xs text-zinc-400">
                      {partner.vestingCliffDays}d cliff · {partner.vestingDurationDays}d total
                      (matches artist lock)
                    </div>
                  </Field>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <div className="mt-5 rounded-xl border border-zinc-800/40 bg-zinc-900/30 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-zinc-200">Mods, editors, friends</p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              List wallets that know before fans. Combined cap{" "}
              {FAN_GUARDRAIL_POLICY.affiliatedCombinedHoldMaxPct}% · sell-locked{" "}
              {FAN_GUARDRAIL_POLICY.affiliatedSellLockDays} days · cannot buy during fan launch
              window.
            </p>
          </div>
          <button
            type="button"
            onClick={addAffiliatedWallet}
            disabled={affiliatedWallets.length >= FAN_GUARDRAIL_POLICY.maxAffiliatedWallets}
            className="rounded-md border border-zinc-700/50 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800/60 disabled:opacity-40"
          >
            Add wallet
          </button>
        </div>

        {affiliatedWallets.length > 0 && (
          <div className="mt-3 space-y-3">
            {affiliatedWallets.map((entry, index) => (
              <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_0.7fr_auto]">
                <input
                  value={entry.label}
                  onChange={(e) => updateAffiliatedWallet(index, { label: e.target.value })}
                  className={inputClass}
                  placeholder="Mod, editor…"
                  maxLength={48}
                />
                <input
                  value={entry.wallet}
                  onChange={(e) =>
                    updateAffiliatedWallet(index, { wallet: e.target.value.trim() })
                  }
                  className={inputClass}
                  placeholder="Solana wallet"
                />
                <input
                  type="number"
                  min={0}
                  max={FAN_GUARDRAIL_POLICY.affiliatedCombinedHoldMaxPct}
                  step={0.1}
                  value={entry.holdCapPct}
                  onChange={(e) =>
                    updateAffiliatedWallet(index, { holdCapPct: Number(e.target.value) })
                  }
                  className={inputClass}
                  title="Hold cap %"
                />
                <button
                  type="button"
                  onClick={() => removeAffiliatedWallet(index)}
                  className="rounded-md px-2 text-xs text-zinc-500 hover:text-rose-300"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}

        <label className="mt-4 flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={affiliatedDisclosure}
            onChange={(event) => setAffiliatedDisclosure(event.target.checked)}
            className="mt-1 h-4 w-4 rounded border-zinc-700/50 bg-zinc-950"
          />
          <span className="text-xs leading-relaxed text-zinc-400">
            I listed every mod/editor/friend wallet that might trade this coin, or confirmed there
            are none.
          </span>
        </label>
      </div>

      <div className="mt-4 rounded-lg border border-zinc-800/40 bg-zinc-900/30 p-3 text-xs text-zinc-400">
        <p>Fan pool: {publicAmount.toLocaleString()} {config.symbol || "tokens"}</p>
        <p>Your locked share: {devAmount.toLocaleString()} {config.symbol || "tokens"}</p>
        {includePartner && partner.displayName.trim() && (
          <p>
            Launch partner ({partner.displayName.trim()}):{" "}
            {partnerAllocationAmount(partner).toLocaleString()} {config.symbol || "tokens"} ·
            advisory only
          </p>
        )}
      </div>

      {launchBlock && (
        <p className="mt-4 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {launchBlock}
        </p>
      )}
      {eraPredecessorMint && !launchBlock && (
        <p className="mt-4 rounded-lg border border-zinc-700/40 bg-zinc-800/50 px-3 py-2 text-xs text-zinc-200">
          Era II launch — this coin will link to your Genesis sunset and become the new live coin.
        </p>
      )}

      {error && (
        <p className="mt-4 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}
      {status && (
        <p className="mt-4 rounded-lg border border-zinc-700/40 bg-zinc-800/50 px-3 py-2 text-xs text-zinc-300">
          {status}
        </p>
      )}

      <button
        type="button"
        onClick={launch}
        disabled={launching || allErrors.length > 0 || Boolean(launchBlock)}
        className={cn(
          "mt-5 flex w-full items-center justify-center gap-2 rounded-lg py-3 text-sm font-semibold transition",
          "bg-zinc-200 text-black hover:bg-zinc-300 disabled:cursor-not-allowed disabled:opacity-50",
        )}
      >
        {launching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
        {connected
          ? setupMode === "recommended"
            ? "Launch with recommended settings"
            : "Launch Token"
          : "Connect wallet to launch"}
      </button>
    </div>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-xs uppercase tracking-wide text-zinc-500">{label}</span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-lg border border-zinc-800/50 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-zinc-500/60";
