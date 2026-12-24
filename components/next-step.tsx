import Link from "next/link";
import { ArrowRight } from "lucide-react";

/** Says where to go from here, so each part of VOW leads to the next. */
export function NextStep({ children, href, link }: { children: string; href: string; link: string }) {
  return <p className="next-step"><span>{children}</span> <Link href={href}>{link} <ArrowRight size={16} aria-hidden /></Link></p>;
}
