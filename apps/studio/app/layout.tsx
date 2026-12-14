import type { Metadata, Viewport } from "next";
import { sans, serif } from "./fonts";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "KhabarCloud — News website, e-paper & ads for Indian publishers", template: "%s · KhabarCloud" },
  description: "Launch a fast Hindi/English news website, design your daily e-paper and sell local ads — in minutes.",
  metadataBase: new URL("http://localhost:4101"),
};

export const viewport: Viewport = { themeColor: "#E11D48", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${serif.variable}`}>
      <body className="min-h-dvh antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
