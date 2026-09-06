"use client";

import { useState } from "react";
import { CreditCard } from "lucide-react";
import { AddFundsModal } from "@/components/wallet/AddFundsModal";

interface AddFundsButtonProps {
  className?: string;
  label?: string;
}

export function AddFundsButton({
  className,
  label = "Add SOL",
}: AddFundsButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          className ??
          "inline-flex items-center gap-2 rounded-lg border border-zinc-700/50 bg-zinc-900/50 px-3 py-2 text-sm text-zinc-300 transition hover:border-zinc-600/50 hover:text-zinc-100"
        }
      >
        <CreditCard className="h-4 w-4" />
        {label}
      </button>
      <AddFundsModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
