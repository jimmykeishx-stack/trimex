import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trimex Inc. | Feeding Africa and the World",
  description: "Building the digital infrastructure for African agriculture.",
  icons: { icon: [{ url: "/trimex-icon.png?v=2", type: "image/png" }], apple: "/trimex-icon.png?v=2" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><SiteHeader />{children}</body></html>;
}
