"use client";

import { useEffect, useRef } from "react";

const LANDING_VIDEO = "/landing/background.mov";

export function LandingBackgroundVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    const play = () => {
      void video.play().catch(() => {
        // Autoplay blocked — retry once on first interaction.
      });
    };

    play();
    video.addEventListener("loadeddata", play);

    return () => video.removeEventListener("loadeddata", play);
  }, []);

  return (
    <video
      ref={videoRef}
      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden
    >
      <source src={LANDING_VIDEO} type="video/quicktime" />
      <source src={LANDING_VIDEO} type="video/mp4" />
    </video>
  );
}
