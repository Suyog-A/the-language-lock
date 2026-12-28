import type { Metadata } from "next";
import type { ReactNode } from "react";
import { helpLanguage } from "../data/settings.ts";
import "./styles.css";

export const metadata: Metadata = {
  title: "The language Lock",
  description: "A Marathi and Kannada voice escape room set in an old library.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang={helpLanguage.code}><body>{children}</body></html>;
}
