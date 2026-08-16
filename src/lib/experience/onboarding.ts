export const FAN_ONBOARDING_KEY = "groundcover-fan-onboarding-v2";

export function hasSeenFanOnboarding(): boolean {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem(FAN_ONBOARDING_KEY) === "1";
}

export function markFanOnboardingSeen(): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(FAN_ONBOARDING_KEY, "1");
}
