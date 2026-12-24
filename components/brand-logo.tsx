import Image from "next/image";
import Link from "next/link";
import wordmark from "@/public/brand/vow-ribbon.webp";

/** The ribbon word from the intro, which flies here when the intro ends. */
export function BrandLogo() {
  return (
    <Link href="/" className="brand" aria-label="VOW home">
      <Image src={wordmark} alt="" priority sizes="140px" />
    </Link>
  );
}
