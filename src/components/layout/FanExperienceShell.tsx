"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { FanOnboardingWizard } from "@/components/onboarding/FanOnboardingWizard";
import { NativeBottomNav } from "@/components/layout/NativeBottomNav";
import { hasSeenFanOnboarding } from "@/lib/experience/onboarding";
import { useExperience } from "@/lib/experience/useExperience";

export function FanExperienceShell() {
  const { data: session, status } = useSession();
  const { isNative, isFanSimple } = useExperience();
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") return;
    if (session?.user?.mode === "dev") return;
    if (hasSeenFanOnboarding()) return;
    setShowOnboarding(true);
  }, [session?.user?.mode, status]);

  return (
    <>
      {isNative && <NativeBottomNav />}
      {isFanSimple && (
        <FanOnboardingWizard
          open={showOnboarding}
          onClose={() => setShowOnboarding(false)}
        />
      )}
    </>
  );
}
