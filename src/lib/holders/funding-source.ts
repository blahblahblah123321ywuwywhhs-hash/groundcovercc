import { Connection, PublicKey } from "@solana/web3.js";

const MAX_SIGNATURES = 20;
const MIN_FUNDING_LAMPORTS = 10_000;

/**
 * Best-effort: find a wallet that first sent meaningful SOL to `wallet`.
 * Used to spot multi-wallet clusters funded from one parent address.
 */
export async function findPrimaryFunder(
  connection: Connection,
  wallet: string,
): Promise<string | null> {
  try {
    const target = new PublicKey(wallet);
    const signatures = await connection.getSignaturesForAddress(target, {
      limit: MAX_SIGNATURES,
    });
    if (signatures.length === 0) return null;

    for (let index = signatures.length - 1; index >= 0; index -= 1) {
      const signature = signatures[index]?.signature;
      if (!signature) continue;

      const tx = await connection.getParsedTransaction(signature, {
        maxSupportedTransactionVersion: 0,
      });
      if (!tx?.meta || tx.meta.err) continue;

      const accountKeys = tx.transaction.message.accountKeys.map((key) =>
        key.pubkey.toBase58(),
      );
      const walletIndex = accountKeys.indexOf(wallet);
      if (walletIndex === -1) continue;

      const pre = tx.meta.preBalances[walletIndex] ?? 0;
      const post = tx.meta.postBalances[walletIndex] ?? 0;
      if (post <= pre) continue;

      for (let senderIndex = 0; senderIndex < accountKeys.length; senderIndex += 1) {
        if (senderIndex === walletIndex) continue;
        const senderPre = tx.meta.preBalances[senderIndex] ?? 0;
        const senderPost = tx.meta.postBalances[senderIndex] ?? 0;
        const sent = senderPre - senderPost;
        if (sent >= MIN_FUNDING_LAMPORTS) {
          const sender = accountKeys[senderIndex];
          if (sender && sender !== wallet) return sender;
        }
      }
    }

    return null;
  } catch {
    return null;
  }
}

export async function findPrimaryFunders(
  connection: Connection,
  wallets: string[],
  concurrency = 4,
): Promise<Map<string, string | null>> {
  const results = new Map<string, string | null>();
  const queue = [...wallets];

  async function worker() {
    while (queue.length > 0) {
      const wallet = queue.shift();
      if (!wallet) return;
      results.set(wallet, await findPrimaryFunder(connection, wallet));
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, wallets.length) }, () => worker()));
  return results;
}
