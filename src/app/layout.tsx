import type { Metadata } from "next";
import { Noto_Sans } from "next/font/google";
import type {ReactNode} from "react";
import "./globals.css";

const notoSans = Noto_Sans({
  variable: "--font-noto-sans",
  subsets: ["latin", "latin-ext", "vietnamese", "cyrillic", "cyrillic-ext", "devanagari"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Shop Premium",
  description: "Mua sản phẩm premium, thanh toán QR và nhận hàng tự động.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
  themeColor: "#f7f9ff",
};

export default function RootLayout({children}: {children: ReactNode}) {
  return (
    <html lang="vi" className={notoSans.variable} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
