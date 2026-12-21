import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { SmoothScroll } from "@/components/marketing/SmoothScroll";
import "./website.css";

const display = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.vantage.ceo"),
  title: { default: "VANTAGE: The strategic context engine for operating CEOs", template: "%s | VANTAGE" },
  description:
    "General AI starts with a blank page. VANTAGE starts with your company's live context, connects the outside changes that touch it, and helps you make and record the decision. $1,000 a month, 30-day money-back guarantee.",
  openGraph: {
    title: "VANTAGE: The strategic context engine for operating CEOs",
    description: "General AI starts with a blank page. VANTAGE starts with your company's live context.",
    images: [{ url: "/logo.png", width: 1200, height: 630 }],
  },
};

export const viewport: Viewport = { themeColor: "#fbfbfb" };

// Public-site typography and colors are scoped separately from the workspace.
export default function MarketingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <div className={display.variable}><SmoothScroll><MarketingShell>{children}</MarketingShell></SmoothScroll></div>;
}
