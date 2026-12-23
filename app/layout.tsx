import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Visync — where visions connect",
  description: "A creative space for personal visions and shared possibilities.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
