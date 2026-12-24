import Link from "next/link";

/** VOW in a selection box, the way the intro leaves it. */
export function VowMark() {
  return <span className="vow-mark" aria-hidden>VOW<i /><i /><i /><i /></span>;
}

export function BrandLogo() {
  return <Link href="/" className="brand" aria-label="VOW home"><VowMark /></Link>;
}
