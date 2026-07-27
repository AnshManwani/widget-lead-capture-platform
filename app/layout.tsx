import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WidgetHub — Embeddable Widget & Lead-Capture Platform",
  description: "Create embeddable widgets, capture leads from any website, and manage submissions with built-in spam filtering and geo enrichment.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
