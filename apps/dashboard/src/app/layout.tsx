import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({ 
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "Ghost Corporation | Protect. Moderate. Automate.",
  description: "Create the most secure, fastest, AI-powered, enterprise-grade Discord bot ever built. Ghost protects, moderates, and automates your server with zero lag.",
  icons: {
    icon: "/favicon.ico",
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <body className={`${outfit.className} bg-[#050508] text-zinc-100 overflow-x-hidden antialiased`}>
        {children}
      </body>
    </html>
  );
}
