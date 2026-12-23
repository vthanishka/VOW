import type { Metadata } from "next";
import { AppNav } from "@/components/app-nav";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Visync", template: "%s · Visync" },
  description: "Collect inspiration, make vision boards and share them with friends.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a href="#content" className="skip-link">Skip to content</a>
        <AppNav />
        <main id="content" tabIndex={-1}>{children}</main>
      </body>
    </html>
  );
}
