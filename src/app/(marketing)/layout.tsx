import type { ReactNode } from "react";
import { SiteSocialBar } from "@/components/layout/SiteSocialBar";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-black">
      {children}
      <SiteSocialBar fixed />
    </div>
  );
}
