import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "I Love Pets Protectores",
  description: "Demana cita per conèixer animals de protectores: adopció, acollida i passejos.",
  icons: { icon: "/brand/logo_heart.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ca" className={`${nunito.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers>
          <Header />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
