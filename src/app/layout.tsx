import { siteTheme } from "@/lib/tailwind-theme";
import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/dm-sans";
import "./globals.css";
import { CookieConsent } from "@/components/cookie-consent";
export const metadata: Metadata = {
  title: "müzikleşme — müzik zevkinle tanış.",
  description:
    "Müziğin ortak noktanız olsun. Müzik zevkini seç, anonim olarak tanış.",
  robots: { index: false, follow: false },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr" className={siteTheme}>
      <body>
        {children}
        <CookieConsent />
      </body>
    </html>
  );
}
