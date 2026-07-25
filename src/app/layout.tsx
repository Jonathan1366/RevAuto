import type { Metadata, Viewport } from "next";
import "./globals.css";
import "mapbox-gl/dist/mapbox-gl.css";
import { AppProvider } from "@/providers/app-provider";

export const metadata: Metadata = {
  title: { default: "RevAuto Fleet Command", template: "%s · RevAuto" },
  description: "Platform kendali armada, pengemudi, bengkel, dan operasional kendaraan dalam satu sistem terintegrasi.",
  manifest: "/manifest.webmanifest",
  openGraph: { title: "RevAuto Fleet Command", description: "Kendali armada dalam satu layar.", type: "website" },
};

export const viewport: Viewport = { themeColor: "#05070b", colorScheme: "dark light" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body><AppProvider>{children}</AppProvider></body>
    </html>
  );
}
