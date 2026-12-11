import { AppToaster } from "@/components/ui/sonner";
import type { Metadata } from "next";
import "../styles/noto-sans-thai.css";
import "../styles/th-sarabun-psk.css";
import "../styles/globals.css";

export const metadata: Metadata = {
  title: {
    default: "Smart Community Health | โรงพยาบาลอรัญประเทศ",
    template: "%s | โรงพยาบาลอรัญประเทศ",
  },
  description: "ระบบสุขภาพชุมชนของโรงพยาบาลอรัญประเทศ สำหรับค้นหาข้อมูลผู้ป่วยประคับประคองและติดตามประวัติการเยี่ยมบ้าน",
  icons: {
    icon: "/favicons/smartch/favicon.ico",
    apple: "/favicons/smartch/apple-touch-icon.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        {children}
        <AppToaster />
      </body>
    </html>
  );
}
