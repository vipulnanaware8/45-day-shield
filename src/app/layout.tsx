import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SaveWarning } from "@/components/layout/save-warning";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { StoreProvider } from "@/components/store-provider";
import { SITE_URL } from "@/lib/site";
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
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "/" },
  title: {
    default: "45-Day Shield — MSME payment compliance (Section 43B(h))",
    template: "%s · 45-Day Shield",
  },
  description:
    "Track 45-day MSME payment deadlines, quantify tax at risk under Section 43B(h), forecast cash and plan which suppliers to pay first.",
  applicationName: "45-Day Shield",
  openGraph: {
    title: "45-Day Shield — never lose a deduction on a late MSME payment",
    description:
      "Section 43B(h) compliance and cash-flow intelligence for Indian businesses. Runs entirely in your browser.",
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: "45-Day Shield",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-emerald-700 px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to main content
        </a>
        <StoreProvider>
          <SiteHeader />
          <SaveWarning />
          <div className="flex flex-1 flex-col">{children}</div>
          <SiteFooter />
        </StoreProvider>
      </body>
    </html>
  );
}
