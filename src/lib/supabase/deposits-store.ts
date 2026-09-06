import type { Deposit, DepositStatus } from "@/lib/deposits/types";
import { getSupabaseAdmin } from "@/lib/supabase/server";

interface DepositRow {
  id: string;
  user_id: string;
  wallet_address: string;
  amount_usd_cents: number;
  fee_usd_cents: number;
  total_usd_cents: number;
  amount_sol_lamports: number;
  sol_usd_rate: number;
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  status: DepositStatus;
  tx_signature: string | null;
  failure_reason: string | null;
  created_at: string;
  paid_at: string | null;
  completed_at: string | null;
}

function rowToDeposit(row: DepositRow): Deposit {
  return {
    id: row.id,
    userId: row.user_id,
    walletAddress: row.wallet_address,
    amountUsdCents: row.amount_usd_cents,
    feeUsdCents: row.fee_usd_cents,
    totalUsdCents: row.total_usd_cents,
    amountSolLamports: Number(row.amount_sol_lamports),
    solUsdRate: Number(row.sol_usd_rate),
    stripeSessionId: row.stripe_session_id,
    stripePaymentIntentId: row.stripe_payment_intent_id,
    status: row.status,
    txSignature: row.tx_signature,
    failureReason: row.failure_reason,
    createdAt: new Date(row.created_at).getTime(),
    paidAt: row.paid_at ? new Date(row.paid_at).getTime() : null,
    completedAt: row.completed_at ? new Date(row.completed_at).getTime() : null,
  };
}

function depositToInsert(deposit: Omit<Deposit, "createdAt" | "paidAt" | "completedAt">) {
  return {
    id: deposit.id,
    user_id: deposit.userId,
    wallet_address: deposit.walletAddress,
    amount_usd_cents: deposit.amountUsdCents,
    fee_usd_cents: deposit.feeUsdCents,
    total_usd_cents: deposit.totalUsdCents,
    amount_sol_lamports: deposit.amountSolLamports,
    sol_usd_rate: deposit.solUsdRate,
    stripe_session_id: deposit.stripeSessionId,
    stripe_payment_intent_id: deposit.stripePaymentIntentId,
    status: deposit.status,
    tx_signature: deposit.txSignature,
    failure_reason: deposit.failureReason,
    paid_at: null,
    completed_at: null,
  };
}

export async function supabaseCreateDeposit(
  deposit: Omit<Deposit, "createdAt" | "paidAt" | "completedAt">,
): Promise<Deposit> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("deposits")
    .insert(depositToInsert(deposit))
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return rowToDeposit(data as DepositRow);
}

export async function supabaseGetDepositById(id: string): Promise<Deposit | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("deposits").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? rowToDeposit(data as DepositRow) : null;
}

export async function supabaseGetDepositByStripeSessionId(
  sessionId: string,
): Promise<Deposit | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("deposits")
    .select("*")
    .eq("stripe_session_id", sessionId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? rowToDeposit(data as DepositRow) : null;
}

export async function supabaseGetDepositByPaymentIntentId(
  paymentIntentId: string,
): Promise<Deposit | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("deposits")
    .select("*")
    .eq("stripe_payment_intent_id", paymentIntentId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? rowToDeposit(data as DepositRow) : null;
}

export async function supabaseUpdateDeposit(
  id: string,
  patch: Partial<
    Pick<
      Deposit,
      | "status"
      | "stripeSessionId"
      | "stripePaymentIntentId"
      | "txSignature"
      | "failureReason"
      | "paidAt"
      | "completedAt"
    >
  >,
): Promise<Deposit | null> {
  const supabase = getSupabaseAdmin();
  const row: Record<string, unknown> = {};
  if (patch.status) row.status = patch.status;
  if (patch.stripeSessionId !== undefined) row.stripe_session_id = patch.stripeSessionId;
  if (patch.stripePaymentIntentId !== undefined) {
    row.stripe_payment_intent_id = patch.stripePaymentIntentId;
  }
  if (patch.txSignature !== undefined) row.tx_signature = patch.txSignature;
  if (patch.failureReason !== undefined) row.failure_reason = patch.failureReason;
  if (patch.paidAt !== undefined) {
    row.paid_at = patch.paidAt ? new Date(patch.paidAt).toISOString() : null;
  }
  if (patch.completedAt !== undefined) {
    row.completed_at = patch.completedAt ? new Date(patch.completedAt).toISOString() : null;
  }

  const { data, error } = await supabase
    .from("deposits")
    .update(row)
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? rowToDeposit(data as DepositRow) : null;
}

export async function supabaseListDepositsForUser(
  userId: string,
  limit = 20,
): Promise<Deposit[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("deposits")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data as DepositRow[]).map(rowToDeposit);
}

export async function supabaseSumDepositTotalsSince(
  userId: string,
  sinceMs: number,
): Promise<number> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("deposits")
    .select("total_usd_cents, status")
    .eq("user_id", userId)
    .gte("created_at", new Date(sinceMs).toISOString());
  if (error) throw new Error(error.message);

  const countable = new Set<DepositStatus>([
    "pending",
    "paid",
    "fulfilling",
    "completed",
  ]);

  return (data ?? []).reduce((sum, row) => {
    if (!countable.has(row.status as DepositStatus)) return sum;
    return sum + (row.total_usd_cents as number);
  }, 0);
}
