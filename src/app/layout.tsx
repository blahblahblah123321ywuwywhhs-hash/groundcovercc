import type { Metadata } from "next";
import { AuthSessionProvider } from "@/components/auth/AuthSessionProvider";
import { ClientErrorHandler } from "@/components/ClientErrorHandler";
import { NativeAppProvider } from "@/components/native/NativeAppProvider";
import { JsonLd } from "@/components/seo/JsonLd";
import { BackgroundThemeBoot } from "@/components/settings/BackgroundThemeBoot";
import { getRootMetadata } from "@/lib/seo/site";
import "./globals.css";

export const metadata: Metadata = getRootMetadata();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="h-full overflow-hidden bg-background font-sans text-zinc-100">
        <BackgroundThemeBoot />
        <JsonLd />
        <ClientErrorHandler />
        <NativeAppProvider>
          <AuthSessionProvider>{children}</AuthSessionProvider>
        </NativeAppProvider>
      </body>
    </html>
  );
}
