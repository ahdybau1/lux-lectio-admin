import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Console Lux Lectio", template: "%s · Console Lux Lectio" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#fbf6f1" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
