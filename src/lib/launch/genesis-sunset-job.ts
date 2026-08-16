import { finalizeGenesisAntique, advanceSunsetToClosing } from "@/lib/launch/lifecycle-actions";
import { resolveLifecycleStatus } from "@/lib/launch/lifecycle";
import { getAllLaunches } from "@/lib/launch/registry";

export interface GenesisSunsetJobResult {
  checked: number;
  advancedToClosing: string[];
  finalizedAntique: string[];
  errors: Array<{ mint: string; error: string }>;
}

export async function runGenesisSunsetJob(now = Date.now()): Promise<GenesisSunsetJobResult> {
  const launches = await getAllLaunches();
  const result: GenesisSunsetJobResult = {
    checked: 0,
    advancedToClosing: [],
    finalizedAntique: [],
    errors: [],
  };

  for (const launch of launches) {
    let status = resolveLifecycleStatus(launch);
    if (status !== "sunset_notice" && status !== "sunset_closing") continue;

    result.checked += 1;

    try {
      let current = launch;

      if (status === "sunset_notice") {
        const advanced = await advanceSunsetToClosing(current, now);
        if (advanced) {
          result.advancedToClosing.push(current.mint);
          current = advanced;
          status = "sunset_closing";
        }
      }

      const finalized = await finalizeGenesisAntique(current, now);
      if (finalized) result.finalizedAntique.push(current.mint);
    } catch (error) {
      result.errors.push({
        mint: launch.mint,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  return result;
}
