import type { ReactNode } from "react";
import { SiteSocialBar } from "@/components/layout/SiteSocialBar";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="marketing-scroll h-dvh overflow-x-hidden overflow-y-auto bg-black">
      {children}
      <SiteSocialBar fixed />
    </div>
  );
}
