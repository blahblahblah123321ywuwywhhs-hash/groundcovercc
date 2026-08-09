import type { Metadata } from "next";
import { AdminTabs } from "@/components/admin/AdminTabs";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Admin",
  description: "GroundCover admin tools for Rap Dev approvals and platform settings.",
  path: "/admin",
  index: false,
});

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <AdminTabs />
      {children}
    </div>
  );
}
