"use client";

import { useEffect, useRef, useState } from "react";

const LANDING_VIDEO = "/landing/background.mp4";

export function LandingBackgroundVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.defaultMuted = true;
    video.muted = true;

    const play = () => {
      void video.play().catch(() => setFailed(true));
    };

    const onError = () => setFailed(true);

    play();
    video.addEventListener("loadeddata", play);
    video.addEventListener("canplay", play);
    video.addEventListener("error", onError);

    return () => {
      video.removeEventListener("loadeddata", play);
      video.removeEventListener("canplay", play);
      video.removeEventListener("error", onError);
    };
  }, []);

  if (failed) {
    return (
      <div
        className="pointer-events-none absolute inset-0 bg-[#3a3a3a]"
        aria-hidden
      />
    );
  }

  return (
    <video
      ref={videoRef}
      className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
      src={LANDING_VIDEO}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden
    />
  );
}
