import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ServiceWorkerRegistration } from "@/components/layout/service-worker";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "KAAMORA — Making Local Work",
    template: "%s · KAAMORA",
  },
  description:
    "KAAMORA connects households, businesses and communities with trusted local professionals across India's Tier 2 and Tier 3 cities — repairs, maintenance and essential services, closer to home.",
  keywords: [
    "KAAMORA",
    "local services",
    "home repair",
    "plumber",
    "electrician",
    "Tier 2 cities India",
    "service marketplace",
  ],
  authors: [{ name: "KAAMORA" }],
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/brand/logo-mark.svg", type: "image/svg+xml" }],
    apple: "/icons/icon-192.png",
  },
  openGraph: {
    title: "KAAMORA — Making Local Work",
    description:
      "Find trusted local professionals for everyday repairs, maintenance and essential services — wherever you call home.",
    siteName: "KAAMORA",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#151C08",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} antialiased bg-background text-foreground min-h-screen flex flex-col`}
      >
        {children}
        <Toaster />
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
