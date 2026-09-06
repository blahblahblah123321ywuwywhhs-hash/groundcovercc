import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { fulfillDeposit } from "@/lib/deposits/fulfill";
import {
  getDepositById,
  getDepositByStripeSessionId,
  updateDeposit,
} from "@/lib/deposits/store";
import { constructStripeDepositEvent } from "@/lib/deposits/stripe-checkout";

export const runtime = "nodejs";

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const depositId = session.metadata?.depositId;
  let deposit = depositId ? await getDepositById(depositId) : null;
  if (!deposit && session.id) {
    deposit = await getDepositByStripeSessionId(session.id);
  }
  if (!deposit) {
    console.error("[deposits] checkout completed but deposit not found", session.id);
    return;
  }

  if (deposit.status === "completed" || deposit.status === "fulfilling") return;

  await updateDeposit(deposit.id, {
    status: "paid",
    stripeSessionId: session.id,
    stripePaymentIntentId:
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id ?? null,
    paidAt: Date.now(),
    failureReason: null,
  });

  try {
    await fulfillDeposit(deposit.id);
  } catch (error) {
    console.error("[deposits] fulfillment failed", deposit.id, error);
  }
}

export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = constructStripeDepositEvent(rawBody, signature);
  } catch (error) {
    console.error("[deposits] webhook verification failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid webhook." },
      { status: 400 },
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
        break;
      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        const depositId = session.metadata?.depositId;
        const deposit = depositId
          ? await getDepositById(depositId)
          : await getDepositByStripeSessionId(session.id);
        if (deposit && deposit.status === "pending") {
          await updateDeposit(deposit.id, {
            status: "failed",
            failureReason: "Checkout expired before payment.",
          });
        }
        break;
      }
      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        const paymentIntentId =
          typeof charge.payment_intent === "string"
            ? charge.payment_intent
            : charge.payment_intent?.id;
        if (paymentIntentId) {
          const { getDepositByPaymentIntentId } = await import("@/lib/deposits/store");
          const deposit = await getDepositByPaymentIntentId(paymentIntentId);
          if (deposit) {
            await updateDeposit(deposit.id, {
              status: "refunded",
              failureReason: "Payment was refunded.",
            });
          }
        }
        break;
      }
      default:
        break;
    }
  } catch (error) {
    console.error("[deposits] webhook handler error", event.type, error);
    return NextResponse.json({ error: "Webhook handler failed." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
