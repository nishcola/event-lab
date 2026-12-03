import type { Metadata } from "next";
import "@fontsource-variable/space-grotesk";
import "./globals.css";

export const metadata: Metadata = {
  title: "Event Lab | Spring fundraiser",
  description: "Get a school fundraiser ready to open by finding spreadsheet mistakes and testing your repairs.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
