"use client";

import { useEffect, useRef } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useSession } from "next-auth/react";

export function WalletLinkEffect() {
  const { publicKey, connected } = useWallet();
  const { status } = useSession();
  const lastLinked = useRef<string | null>(null);

  useEffect(() => {
    if (!connected || !publicKey || status !== "authenticated") return;

    const address = publicKey.toBase58();
    if (lastLinked.current === address) return;

    fetch("/api/users/wallet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ walletAddress: address }),
    })
      .then((response) => {
        if (response.ok) lastLinked.current = address;
      })
      .catch(() => {
        // Optional background sync.
      });
  }, [connected, publicKey, status]);

  return null;
}
