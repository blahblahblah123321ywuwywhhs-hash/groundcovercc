"use client";

import { DemoAudiencePanel } from "@/components/demo/DemoAudiencePanel";

/** Static cohort picker for the public pitch page (live tape on /demo). */
export function PitchAudienceBlock() {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#181818]">
      <DemoAudiencePanel liveTapeMix={[]} className="border-t-0" />
    </div>
  );
}
