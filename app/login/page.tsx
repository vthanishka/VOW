import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { Login } from "@/components/account/login";
import { BrandLogo } from "@/components/brand-logo";
import bouquet from "@/public/photos/bouquet.jpg";

export const metadata: Metadata = { title: "Log in" };

export default function Page() {
  return (
    <div className="login-page">
      <Image className="login-photo" src={bouquet} alt="" priority sizes="(max-width: 800px) 100vw, 50vw" />
      <main>
        <BrandLogo />
        <Suspense><Login /></Suspense>
      </main>
    </div>
  );
}
