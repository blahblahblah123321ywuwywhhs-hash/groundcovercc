import { AdminTabs } from "@/components/admin/AdminTabs";
import { GraduationFeesPanel } from "@/components/admin/GraduationFeesPanel";

export default function AdminGraduationFeesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-100">Graduation fees</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Artist 30% birthday share — accrued off-chain, paid from the platform fee wallet.
        </p>
      </div>
      <AdminTabs />
      <GraduationFeesPanel />
    </div>
  );
}
