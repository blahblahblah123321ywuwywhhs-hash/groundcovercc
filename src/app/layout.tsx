import type { Metadata } from "next";
import { AuthSessionProvider } from "@/components/auth/AuthSessionProvider";
import { ClientErrorHandler } from "@/components/ClientErrorHandler";
import { NativeAppProvider } from "@/components/native/NativeAppProvider";
import { BRAND_NAME } from "@/lib/constants";
import "./globals.css";

export const metadata: Metadata = {
  title: BRAND_NAME,
  description: "Discover artist coins, check safety, and manage your vault.",
  robots: { index: false, follow: false },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: BRAND_NAME,
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#030305] font-sans text-zinc-100">
        <ClientErrorHandler />
        <NativeAppProvider>
          <AuthSessionProvider>{children}</AuthSessionProvider>
        </NativeAppProvider>
      </body>
    </html>
  );
}
