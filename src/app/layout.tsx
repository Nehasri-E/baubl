import type { Metadata, Viewport } from "next";
import { SiteFooter } from "@/components/shell/site-footer";
import { SiteHeader } from "@/components/shell/site-header";
import { Toaster } from "@/components/shell/toaster";
import { AuthProvider } from "@/lib/auth";
import { siteConfig } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${siteConfig.name}: design your Christmas tree`, template: `%s · ${siteConfig.name}` },
  description: siteConfig.tagline,
};

export const viewport: Viewport = { themeColor: "#0d1830" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
