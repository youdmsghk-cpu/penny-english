import type { Metadata, Viewport } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "페니 영어 · 리안과 프리토킹",
  description:
    "리안과 영어로 계속 대화하는 프리토킹 앱. 오픽·생활회화 스크립트, 단어장, 교정 노트, 연습 달력까지 한 곳에.",
  applicationName: "페니 영어",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "페니영어",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#2f6b4f",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
