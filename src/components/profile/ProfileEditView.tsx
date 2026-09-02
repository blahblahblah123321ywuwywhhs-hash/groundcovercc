"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, Camera, ImagePlus, Loader2 } from "lucide-react";
import { AvatarCropDialog } from "@/components/profile/AvatarCropDialog";
import {
  BANNER_IMAGE_OPTIONS,
  isAllowedImageType,
  processImageFile,
} from "@/lib/profile/images";
import type { UsernameStatus } from "@/lib/profile/username";
import { cn } from "@/lib/utils";

interface ProfileData {
  username: string | null;
  name: string | null;
  bio: string | null;
  image: string | null;
  banner: string | null;
  twitter: string | null;
  instagram: string | null;
  soundcloud: string | null;
  spotify: string | null;
}

export function ProfileEditView() {
  const router = useRouter();
  const { data: session, status, update } = useSession();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [twitter, setTwitter] = useState("");
  const [instagram, setInstagram] = useState("");
  const [soundcloud, setSoundcloud] = useState("");
  const [spotify, setSpotify] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [savedUsername, setSavedUsername] = useState<string | null>(null);
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus | null>(null);
  const [usernameMessage, setUsernameMessage] = useState<string | null>(null);
  const [avatarCropOpen, setAvatarCropOpen] = useState(false);
  const [avatarCropSource, setAvatarCropSource] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }
    if (status !== "authenticated") return;

    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const response = await fetch("/api/users/profile");
        const json = (await response.json()) as { user?: ProfileData; error?: string };
        if (!response.ok) throw new Error(json.error ?? "Could not load profile.");
        if (cancelled) return;

        const user = json.user;
        setUsername(user?.username ?? session?.user?.username ?? "");
        setSavedUsername(user?.username ?? session?.user?.username ?? null);
        setDisplayName(user?.name ?? session?.user?.name ?? "");
        setBio(user?.bio ?? "");
        setTwitter(user?.twitter ?? "");
        setInstagram(user?.instagram ?? "");
        setSoundcloud(user?.soundcloud ?? "");
        setSpotify(user?.spotify ?? "");
        setImage(user?.image ?? session?.user?.image ?? null);
        setBanner(user?.banner ?? null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load profile.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router, session?.user?.image, session?.user?.name, session?.user?.username, status]);

  useEffect(() => {
    const handle = username.trim().toLowerCase();
    if (!handle) {
      setUsernameStatus(null);
      setUsernameMessage(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/users/username/check?username=${encodeURIComponent(handle)}`,
        );
        const json = (await response.json()) as {
          status?: UsernameStatus;
          message?: string;
        };
        if (response.ok) {
          setUsernameStatus(json.status ?? null);
          setUsernameMessage(json.message ?? null);
        }
      } catch {
        setUsernameStatus(null);
        setUsernameMessage(null);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [username]);

  const closeAvatarCrop = () => {
    setAvatarCropOpen(false);
    setAvatarCropSource((current) => {
      if (current?.startsWith("blob:")) URL.revokeObjectURL(current);
      return null;
    });
  };

  const handleAvatarPick = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setSaved(false);

    if (!isAllowedImageType(file.type)) {
      setError("Use a JPG, PNG, WebP, or GIF image.");
      return;
    }

    setAvatarCropSource((current) => {
      if (current?.startsWith("blob:")) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
    setAvatarCropOpen(true);
  };

  const handleBannerPick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setSaved(false);
    try {
      const dataUrl = await processImageFile(file, BANNER_IMAGE_OPTIONS);
      setBanner(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not use that image.");
    }
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch("/api/users/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim() || undefined,
          name: displayName.trim() || null,
          bio: bio.trim() || null,
          twitter: twitter.trim() || null,
          instagram: instagram.trim() || null,
          soundcloud: soundcloud.trim() || null,
          spotify: spotify.trim() || null,
          image,
          banner,
        }),
      });
      const json = (await response.json()) as { error?: string; user?: ProfileData };
      if (!response.ok) throw new Error(json.error ?? "Could not save profile.");

      await update({
        profile: {
          username: json.user?.username ?? username.trim(),
          name: json.user?.name ?? displayName.trim(),
          image: json.user?.image ?? image,
        },
      });
      setSavedUsername(json.user?.username ?? username.trim().toLowerCase());
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setBusy(false);
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-zinc-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading profile…
      </div>
    );
  }

  const canSaveUsername =
    !username.trim() ||
    usernameStatus === "available" ||
    usernameStatus === "yours" ||
    usernameStatus === null;

  return (
    <div className="mx-auto w-full max-w-2xl">
      <Link
        href="/market"
        className="mb-4 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-zinc-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </Link>

      <div className="overflow-hidden rounded-2xl border border-purple-900/25 bg-[#0a0a0f]">
        <div className="relative h-40 sm:h-48">
          {banner ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={banner} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-violet-900/40 via-[#120818] to-sky-900/20" />
          )}
          <button
            type="button"
            onClick={() => bannerInputRef.current?.click()}
            className="absolute inset-0 flex items-center justify-center bg-black/0 text-sm font-medium text-white transition hover:bg-black/35"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/40 px-4 py-2 backdrop-blur-sm">
              <ImagePlus className="h-4 w-4" />
              Change banner
            </span>
          </button>
          <input
            ref={bannerInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              void handleBannerPick(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>

        <div className="relative px-5 pb-6 pt-0 sm:px-6">
          <div className="-mt-12 mb-5 flex items-end gap-4">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-4 border-[#0a0a0f] bg-zinc-800 shadow-xl"
              aria-label="Change profile picture"
            >
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-zinc-500">
                  {(username || displayName || "?").slice(0, 1).toUpperCase()}
                </div>
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition group-hover:opacity-100">
                <Camera className="h-5 w-5 text-white" />
              </span>
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                handleAvatarPick(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            <div className="min-w-0 pb-1">
              <h1 className="truncate text-xl font-semibold text-zinc-100">Edit profile</h1>
              <p className="text-sm text-zinc-500">
                Tap your photo to crop and zoom, or change the banner from files or camera roll.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <Field label="Username">
              <div className="flex items-center rounded-xl border border-purple-900/30 bg-zinc-900/60 px-3">
                <span className="text-zinc-500">@</span>
                <input
                  value={username}
                  onChange={(event) =>
                    setUsername(
                      event.target.value.replace(/\s/g, "").replace(/[^a-zA-Z0-9_]/g, ""),
                    )
                  }
                  placeholder="handle"
                  maxLength={24}
                  className="w-full bg-transparent px-2 py-3 text-sm text-zinc-100 outline-none"
                />
              </div>
              {usernameMessage && (
                <p
                  className={cn(
                    "mt-2 text-xs",
                    usernameStatus === "available" && "text-emerald-300",
                    usernameStatus === "yours" && "text-violet-300",
                    (usernameStatus === "claimed" ||
                      usernameStatus === "reserved" ||
                      usernameStatus === "invalid") &&
                      "text-rose-300",
                  )}
                >
                  {usernameMessage}
                </p>
              )}
              {savedUsername &&
                savedUsername === username.trim().toLowerCase() &&
                username.trim() && (
                <Link
                  href={`/profile/${savedUsername}`}
                  className="mt-2 inline-block text-xs text-violet-300 hover:underline"
                >
                  View public profile
                </Link>
              )}
              {username.trim() &&
                savedUsername !== username.trim().toLowerCase() &&
                usernameStatus === "available" && (
                  <p className="mt-2 text-xs text-zinc-500">
                    Save changes to claim @{username.trim().toLowerCase()}.
                  </p>
                )}
            </Field>

            <Field label="Display name">
              <input
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                maxLength={48}
                className="w-full rounded-xl border border-purple-900/30 bg-zinc-900/60 px-3 py-3 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
              />
            </Field>

            <Field label="Bio" hint={`${bio.length}/160`}>
              <textarea
                value={bio}
                onChange={(event) => setBio(event.target.value.slice(0, 160))}
                rows={4}
                placeholder="Tell people what you're trading or launching…"
                className="w-full resize-none rounded-xl border border-purple-900/30 bg-zinc-900/60 px-3 py-3 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
              />
            </Field>

            <Field label="Twitter / X" hint="Optional">
              <input
                value={twitter}
                onChange={(event) => setTwitter(event.target.value)}
                placeholder="@handle or https://x.com/you"
                maxLength={80}
                className="w-full rounded-xl border border-purple-900/30 bg-zinc-900/60 px-3 py-3 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
              />
            </Field>

            <Field label="Instagram" hint="Optional">
              <input
                value={instagram}
                onChange={(event) => setInstagram(event.target.value)}
                placeholder="@handle or https://instagram.com/you"
                maxLength={200}
                className="w-full rounded-xl border border-purple-900/30 bg-zinc-900/60 px-3 py-3 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
              />
            </Field>

            <Field label="SoundCloud" hint="Optional">
              <input
                value={soundcloud}
                onChange={(event) => setSoundcloud(event.target.value)}
                placeholder="https://soundcloud.com/you"
                maxLength={200}
                className="w-full rounded-xl border border-purple-900/30 bg-zinc-900/60 px-3 py-3 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
              />
            </Field>

            <Field label="Spotify" hint="Optional">
              <input
                value={spotify}
                onChange={(event) => setSpotify(event.target.value)}
                placeholder="https://open.spotify.com/artist/..."
                maxLength={200}
                className="w-full rounded-xl border border-purple-900/30 bg-zinc-900/60 px-3 py-3 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
              />
            </Field>
          </div>

          {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}
          {saved && <p className="mt-4 text-sm text-emerald-300">Profile saved.</p>}

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={save}
              disabled={busy || !canSaveUsername}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-violet-400 disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {usernameStatus === "available" && username.trim()
                ? "Claim & save"
                : "Save changes"}
            </button>
            {image && (
              <button
                type="button"
                onClick={() => setImage(null)}
                className="rounded-xl border border-purple-900/30 px-4 py-2.5 text-sm text-zinc-400 hover:text-zinc-200"
              >
                Remove photo
              </button>
            )}
            {banner && (
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="rounded-xl border border-purple-900/30 px-4 py-2.5 text-sm text-zinc-400 hover:text-zinc-200"
              >
                Remove banner
              </button>
            )}
          </div>
        </div>
      </div>

      <AvatarCropDialog
        open={avatarCropOpen}
        source={avatarCropSource}
        onClose={closeAvatarCrop}
        onApply={(dataUrl) => {
          setImage(dataUrl);
        }}
        onError={(message) => setError(message)}
      />
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</span>
        {hint && <span className={cn("text-xs text-zinc-600")}>{hint}</span>}
      </div>
      {children}
    </label>
  );
}
