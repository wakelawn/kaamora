import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ServiceWorkerRegistration } from "@/components/layout/service-worker";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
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
    icon: [{ url: "/icons/icon-192.png", type: "image/png" }],
    apple: "/icons/apple-touch-icon.png",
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
  themeColor: "#031314",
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
        className={`${inter.variable} ${jakarta.variable} antialiased bg-background text-foreground min-h-screen flex flex-col`}
      >
        {children}
        <Toaster />
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
