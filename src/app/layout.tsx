import type { Metadata, Viewport } from "next";
import { LanguageProvider } from "@/components/LanguageProvider";
import "./globals.css";
export const viewport:Viewport={themeColor:"#103d34"};
export const metadata: Metadata = {
  manifest:"/atelier.webmanifest",
  appleWebApp:{capable:true,title:"Offer Atelier",statusBarStyle:"default"},
  icons:{icon:"/atelier-icon.svg",apple:"/atelier-icon-192.png"},
  title: "Offer Atelier | إنشاء عروض أسعار عقارية",
  description: "عروض أسعار عقارية احترافية من المخزون المباشر. / Real estate proposals from live inventory."
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" dir="ltr"><body><LanguageProvider>{children}</LanguageProvider></body></html>;
}
