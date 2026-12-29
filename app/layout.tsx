import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { helpLanguage } from "../data/settings.ts";
import "./styles.css";

const bodoni = localFont({
  src: "./fonts/bodoni-moda.ttf",
  variable: "--font-bodoni",
  weight: "400 900",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const corben = localFont({
  src: [
    { path: "./fonts/corben-regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/corben-bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-corben",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
});

export const metadata: Metadata = {
  title: "The language Lock",
  description: "Marathi and Kannada voice stories with English help.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang={helpLanguage.code} className={`${bodoni.variable} ${corben.variable}`}><body>{children}</body></html>;
}
