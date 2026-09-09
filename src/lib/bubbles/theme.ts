/** Shared market / artist bubble visuals — neutral grey glass style. */

export const ARTIST_RING = "#a1a1aa";
export const ARTIST_GLOW = "rgba(113,113,122,0.32)";
export const ARTIST_FILL =
  "radial-gradient(circle at 32% 26%, rgba(212,212,216,0.22), rgba(39,39,42,0.92) 68%, rgba(24,24,27,0.98) 100%)";

export const ARTIST_HIGHLIGHT_RING = "#e4e4e7";
export const ARTIST_HIGHLIGHT_GLOW = "rgba(161,161,170,0.45)";

export const TOKEN_RING_UP = "#4ade80";
export const TOKEN_RING_DOWN = "#fb7185";

export function artistBubbleShadow(highlighted = false): string {
  if (highlighted) {
    return `0 0 32px ${ARTIST_HIGHLIGHT_GLOW}, inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -8px 20px rgba(0,0,0,0.35)`;
  }
  return `0 0 24px ${ARTIST_GLOW}, inset 0 1px 0 rgba(255,255,255,0.08), inset 0 -8px 18px rgba(0,0,0,0.3)`;
}
