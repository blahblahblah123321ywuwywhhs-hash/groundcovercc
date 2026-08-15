"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useSession } from "next-auth/react";
import { CheckCircle2, Loader2, Mail, Music2, X } from "lucide-react";
import { RapDevOnboardingWizard } from "@/components/auth/RapDevOnboardingWizard";
import { enterRapDevMode } from "@/lib/auth/rap-dev-access-client";
import { formatCompactNumber } from "@/lib/format";
import type { RapDevStatus } from "@/lib/users/types";

interface RapDevStatusResponse {
  status: RapDevStatus;
  approved: boolean;
  isAdmin?: boolean;
  spotifyArtistName?: string | null;
  spotifyArtistUrl?: string | null;
  spotifyMonthlyListeners?: number | null;
  spotifyFollowers?: number | null;
}

interface RapDevVerificationDialogProps {
  open: boolean;
  onClose: () => void;
  onApproved?: () => void | Promise<void>;
}

export function RapDevVerificationDialog({
  open,
  onClose,
  onApproved,
}: RapDevVerificationDialogProps) {
  const { update } = useSession();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [spotifyUrl, setSpotifyUrl] = useState("");
  const [status, setStatus] = useState<RapDevStatusResponse | null>(null);
  const [onboardingComplete, setOnboardingComplete] = useState(false);

  useEffect(() => {
    if (!open) setOnboardingComplete(false);
  }, [open]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch("/api/users/rap-dev")
      .then(async (response) => {
        const json = (await response.json()) as RapDevStatusResponse & { error?: string };
        if (!response.ok) {
          throw new Error(json.error ?? "Could not load Rap Dev status.");
        }
        if (!cancelled) setStatus(json);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load Rap Dev status.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  const submitRequest = async () => {
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/users/rap-dev", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spotifyUrl }),
      });
      const json = (await response.json()) as RapDevStatusResponse & { error?: string };
      if (!response.ok) {
        throw new Error(json.error ?? "Request failed.");
      }

      setStatus({
        status: json.status ?? "pending",
        approved: false,
        spotifyArtistName: json.spotifyArtistName,
        spotifyArtistUrl: json.spotifyArtistUrl,
        spotifyMonthlyListeners: json.spotifyMonthlyListeners,
        spotifyFollowers: json.spotifyFollowers,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const enterDevMode = async () => {
    setSubmitting(true);
    setError(null);

    try {
      await enterRapDevMode(update);
      await onApproved?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not enter Rap Dev.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!open || !mounted) return null;

  const needsOnboarding =
    !loading &&
    status != null &&
    !onboardingComplete &&
    (Boolean(status.isAdmin) ||
      (!status.approved && status.status !== "pending"));

  if (needsOnboarding) {
    return (
      <RapDevOnboardingWizard
        open
        onClose={onClose}
        onComplete={() => setOnboardingComplete(true)}
        finishLabel={
          status.isAdmin || status.approved ? "Continue" : "Continue to verification"
        }
      />
    );
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close verification dialog"
        className="absolute inset-0 bg-black/60 backdrop-blur-xl"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        className="relative z-[101] w-full max-w-md rounded-xl border border-purple-900/30 bg-[#0a0a0f] p-8 text-center shadow-2xl shadow-black/60"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-md p-1 text-zinc-500 transition hover:bg-violet-500/10 hover:text-zinc-300"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-violet-500/15 text-violet-400">
          {status?.approved ? (
            <CheckCircle2 className="h-5 w-5" />
          ) : (
            <Mail className="h-5 w-5" />
          )}
        </div>

        <h2 className="font-boring-time text-3xl text-zinc-100">Rap Dev</h2>

        {loading ? (
          <div className="mt-6 flex justify-center text-zinc-500">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : status?.approved ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm text-zinc-400">
              {status.isAdmin
                ? "Admin access — you're verified for Rap Dev without Spotify review."
                : "Your account is approved for Rap Dev."}
            </p>
            {status.spotifyArtistName && (
              <p className="text-sm text-violet-300">{status.spotifyArtistName}</p>
            )}
            <button
              type="button"
              onClick={enterDevMode}
              disabled={submitting}
              className="w-full rounded-lg border border-violet-500/40 bg-violet-500/15 px-4 py-3 text-sm font-medium text-violet-100 transition hover:bg-violet-500/25 disabled:opacity-60"
            >
              {submitting ? "Switching..." : "Enter Rap Dev"}
            </button>
          </div>
        ) : status?.status === "pending" ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-zinc-400">
              Request submitted. An admin will review your Spotify profile.
            </p>
            {status.spotifyArtistName && (
              <div className="rounded-lg border border-purple-900/25 bg-zinc-900/50 p-3 text-left text-sm">
                <p className="font-medium text-zinc-200">{status.spotifyArtistName}</p>
                {status.spotifyMonthlyListeners != null && (
                  <p className="mt-1 text-zinc-500">
                    {formatCompactNumber(status.spotifyMonthlyListeners)} monthly listeners
                  </p>
                )}
                {status.spotifyFollowers != null && (
                  <p className="text-zinc-500">
                    {formatCompactNumber(status.spotifyFollowers)} followers
                  </p>
                )}
              </div>
            )}
          </div>
        ) : status?.status === "rejected" ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm text-rose-300">
              Your Rap Dev request was not approved. Submit a new Spotify artist link below.
            </p>
            <SpotifyRequestForm
              spotifyUrl={spotifyUrl}
              setSpotifyUrl={setSpotifyUrl}
              submitting={submitting}
              onSubmit={submitRequest}
            />
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <p className="text-sm text-zinc-400">
              Paste your Spotify artist link. We pull monthly listeners for admin review.
            </p>
            <SpotifyRequestForm
              spotifyUrl={spotifyUrl}
              setSpotifyUrl={setSpotifyUrl}
              submitting={submitting}
              onSubmit={submitRequest}
            />
          </div>
        )}

        {error && (
          <p className="mt-4 text-sm text-rose-300">{error}</p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-lg border border-purple-900/30 bg-zinc-900/80 px-4 py-3 text-sm font-medium text-zinc-100 transition hover:border-violet-500/40 hover:bg-violet-500/10"
        >
          Close
        </button>
      </div>
    </div>,
    document.body,
  );
}

function SpotifyRequestForm({
  spotifyUrl,
  setSpotifyUrl,
  submitting,
  onSubmit,
}: {
  spotifyUrl: string;
  setSpotifyUrl: (value: string) => void;
  submitting: boolean;
  onSubmit: () => void;
}) {
  return (
    <div className="space-y-3 text-left">
      <label className="block text-xs text-zinc-500">
        Spotify artist URL
        <div className="mt-1 flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2">
          <Music2 className="h-4 w-4 shrink-0 text-violet-400" />
          <input
            value={spotifyUrl}
            onChange={(event) => setSpotifyUrl(event.target.value)}
            placeholder="https://open.spotify.com/artist/..."
            className="w-full bg-transparent text-sm text-zinc-100 outline-none"
          />
        </div>
      </label>
      <button
        type="button"
        onClick={onSubmit}
        disabled={submitting || spotifyUrl.trim().length < 8}
        className="w-full rounded-lg border border-violet-500/40 bg-violet-500/15 px-4 py-3 text-sm font-medium text-violet-100 transition hover:bg-violet-500/25 disabled:opacity-60"
      >
        {submitting ? "Submitting..." : "Submit for review"}
      </button>
    </div>
  );
}
