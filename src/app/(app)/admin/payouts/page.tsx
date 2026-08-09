import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { PayoutsPanel } from "@/components/admin/PayoutsPanel";

function PayoutsFallback() {
  return (
    <div className="flex justify-center py-16 text-zinc-500">
      <Loader2 className="h-6 w-6 animate-spin" />
    </div>
  );
}

export default function AdminPayoutsPage() {
  return (
    <Suspense fallback={<PayoutsFallback />}>
      <PayoutsPanel />
    </Suspense>
  );
}
