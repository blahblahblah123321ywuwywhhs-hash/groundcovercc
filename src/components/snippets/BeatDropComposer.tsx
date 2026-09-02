"use client";

import { useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { AudioCropEditor } from "@/components/snippets/AudioCropEditor";
import { BIDDING_HOUR_OPTIONS } from "@/lib/snippets/types";

interface BeatDropComposerProps {
  onCreated: () => void;
}

export function BeatDropComposer({ onCreated }: BeatDropComposerProps) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [kind, setKind] = useState<"beat" | "snippet">("beat");
  const [biddingHours, setBiddingHours] = useState<number>(48);
  const [cropPayload, setCropPayload] = useState<{
    dataUrl: string;
    durationMs: number;
    cropStartMs: number;
    cropEndMs: number;
  } | null>(null);
  const [cropError, setCropError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setSuccess(null);

    if (!cropPayload) {
      setError("Upload and crop your audio first.");
      return;
    }
    if (!title.trim()) {
      setError("Add a title for your announcement.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/snippets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
          kind,
          audioDataUrl: cropPayload.dataUrl,
          durationMs: cropPayload.durationMs,
          cropStartMs: cropPayload.cropStartMs,
          cropEndMs: cropPayload.cropEndMs,
          biddingHours,
        }),
      });

      const json = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Could not publish announcement.");

      setSuccess("Beat drop is live — fans can bid now.");
      setTitle("");
      setDescription("");
      setFile(null);
      setCropPayload(null);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish announcement.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-violet-500/20 bg-[#0a0a0f] p-5">
      <h2 className="text-base font-semibold text-zinc-100">Drop a beat</h2>
      <p className="mt-1 text-sm text-zinc-500">
        Upload an MP3, crop the preview, and open bidding for fans.
      </p>

      <div className="mt-4 space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-zinc-400">Audio file</span>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-purple-900/35 bg-zinc-900/30 px-4 py-6 text-sm text-zinc-400 transition hover:border-violet-500/30 hover:text-violet-200">
            <Upload className="h-4 w-4" />
            {file ? file.name : "Choose MP3, WAV, or WebM"}
            <input
              type="file"
              accept="audio/mpeg,audio/mp3,.mp3,audio/wav,audio/webm,audio/*"
              className="hidden"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setCropPayload(null);
                setCropError(null);
              }}
            />
          </label>
        </label>

        <AudioCropEditor
          file={file}
          onCropped={setCropPayload}
          onError={setCropError}
        />
        {cropError && <p className="text-xs text-rose-400">{cropError}</p>}

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={80}
              placeholder="Midnight drill sketch"
              className="w-full rounded-xl border border-purple-900/30 bg-zinc-900/60 px-3 py-3 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
            />
          </Field>
          <Field label="Type">
            <select
              value={kind}
              onChange={(event) => setKind(event.target.value as "beat" | "snippet")}
              className="w-full rounded-xl border border-purple-900/30 bg-zinc-900/60 px-3 py-3 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
            >
              <option value="beat">Beat</option>
              <option value="snippet">Unreleased snippet</option>
            </select>
          </Field>
        </div>

        <Field label="Description (optional)">
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={300}
            rows={2}
            placeholder="What's this announcement about?"
            className="w-full resize-none rounded-xl border border-purple-900/30 bg-zinc-900/60 px-3 py-3 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
          />
        </Field>

        <Field label="Bidding window">
          <select
            value={biddingHours}
            onChange={(event) => setBiddingHours(Number(event.target.value))}
            className="w-full rounded-xl border border-purple-900/30 bg-zinc-900/60 px-3 py-3 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
          >
            {BIDDING_HOUR_OPTIONS.map((hours) => (
              <option key={hours} value={hours}>
                {hours} hours
              </option>
            ))}
          </select>
        </Field>

        {error && (
          <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}
        {success && (
          <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            {success}
          </p>
        )}

        <button
          type="button"
          onClick={submit}
          disabled={busy || !cropPayload}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 py-3 text-sm font-semibold text-black transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Publish beat drop & open bids
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-zinc-400">{label}</span>
      {children}
    </label>
  );
}
