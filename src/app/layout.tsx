import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthSessionProvider } from "@/components/auth/AuthSessionProvider";
import { ClientErrorHandler } from "@/components/ClientErrorHandler";
import { NativeAppProvider } from "@/components/native/NativeAppProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Groundcover",
  description: "Discover artist coins, check safety, and manage your vault.",
  robots: { index: false, follow: false },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Groundcover",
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
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#030305] font-sans text-zinc-100">
        <ClientErrorHandler />
        <NativeAppProvider>
          <AuthSessionProvider>{children}</AuthSessionProvider>
        </NativeAppProvider>
      </body>
    </html>
  );
}
