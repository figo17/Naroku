import Image from "next/image";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Naroku Adventure - Game Edukasi Bahasa Jawa",
  description: "Media pembelajaran interaktif bahasa Jawa berbasis cerita rakyat Grojogan Rara Kuning",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col">
        {children}
        <div
          aria-hidden="true"
          className="fixed top-1.5 right-2 sm:top-2 sm:right-3 z-[80] pointer-events-none select-none"
        >
          <Image
            src="/assets/logo-rara-kuning.png"
            alt="Logo Legenda Rara Kuning"
            width={949}
            height={700}
            priority
            className="w-12 sm:w-14 md:w-16 h-auto object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] opacity-95"
          />
        </div>
      </body>
    </html>
  );
}
