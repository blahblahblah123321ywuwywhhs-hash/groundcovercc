(() => {
  if (window.__groundcoverPhantomBridge) return;
  window.__groundcoverPhantomBridge = true;

  const SOL_MINT = "So11111111111111111111111111111111111111112";
  const READ_RPC = "https://api.mainnet-beta.solana.com";

  function getProvider() {
    const provider = window.phantom?.solana;
    if (!provider?.isPhantom) {
      throw new Error("Phantom extension not installed or not enabled on this page.");
    }
    return provider;
  }

  async function rpc(method, params) {
    const response = await fetch(READ_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: "groundcover-bridge", method, params }),
    });
    const json = await response.json();
    if (json.error) throw new Error(json.error.message ?? "RPC request failed");
    return json.result;
  }

  window.groundcoverPhantom = {
    version: "1.0.0",
    isAvailable() {
      return Boolean(window.phantom?.solana?.isPhantom);
    },
    async connect() {
      const provider = getProvider();
      const result = await provider.connect({ onlyIfTrusted: false });
      return { publicKey: result.publicKey.toString() };
    },
    async disconnect() {
      const provider = getProvider();
      await provider.disconnect();
      return { ok: true };
    },
    async getPublicKey() {
      const provider = getProvider();
      const key = provider.publicKey?.toString();
      if (!key) throw new Error("Wallet not connected.");
      return { publicKey: key };
    },
    async getBalance() {
      const provider = getProvider();
      const publicKey = provider.publicKey?.toString();
      if (!publicKey) throw new Error("Wallet not connected.");
      const lamports = await rpc("getBalance", [publicKey]);
      return { lamports, sol: lamports / 1_000_000_000 };
    },
    buildJupiterSwapUrl(outputMint, inputMint = SOL_MINT) {
      return `https://jup.ag/swap/${inputMint}-${outputMint}`;
    },
    openSwap(outputMint, side = "buy") {
      const inputMint = side === "buy" ? SOL_MINT : outputMint;
      const swapOutputMint = side === "buy" ? outputMint : SOL_MINT;
      const jupiterUrl = this.buildJupiterSwapUrl(swapOutputMint, inputMint);
      const phantomUrl = `https://phantom.app/ul/browse/${encodeURIComponent(jupiterUrl)}?ref=groundcover`;
      window.open(phantomUrl, "_blank", "noopener,noreferrer");
      return { jupiterUrl, phantomUrl };
    },
    async fetchSwapDeeplink(mint, side = "buy") {
      const response = await fetch(
        `${window.location.origin}/api/wallet/swap-deeplink?mint=${encodeURIComponent(mint)}&side=${encodeURIComponent(side)}`,
        { credentials: "include" },
      );
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Failed to fetch swap deeplink.");
      return json;
    },
  };
})();
