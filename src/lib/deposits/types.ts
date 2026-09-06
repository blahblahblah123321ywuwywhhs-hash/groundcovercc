export type DepositStatus =
  | "pending"
  | "paid"
  | "fulfilling"
  | "completed"
  | "failed"
  | "refunded";

export interface Deposit {
  id: string;
  userId: string;
  walletAddress: string;
  amountUsdCents: number;
  feeUsdCents: number;
  totalUsdCents: number;
  amountSolLamports: number;
  solUsdRate: number;
  stripeSessionId: string | null;
  stripePaymentIntentId: string | null;
  status: DepositStatus;
  txSignature: string | null;
  failureReason: string | null;
  createdAt: number;
  paidAt: number | null;
  completedAt: number | null;
}

export interface DepositPublicView {
  id: string;
  walletAddress: string;
  amountUsdCents: number;
  feeUsdCents: number;
  totalUsdCents: number;
  amountSol: number;
  solUsdRate: number;
  status: DepositStatus;
  txSignature: string | null;
  failureReason: string | null;
  explorerUrl: string | null;
  createdAt: number;
  paidAt: number | null;
  completedAt: number | null;
}
