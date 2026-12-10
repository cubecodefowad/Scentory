import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ScentoryProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "Scentory — fragrance catalogue and notes",
  description:
    "Browse a fragrance catalogue, ask for recommendations, and keep a private record of what you own and wear.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const themeScript = `try{var t=localStorage.getItem('scentory.theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ScentoryProvider>{children}</ScentoryProvider>
      </body>
    </html>
  );
}
