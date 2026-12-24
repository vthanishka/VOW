"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { SearchBox } from "@/components/search-box";
import { FIRST_IDEAS } from "@/lib/images/ideas";

export function LandingSearch() {
  const router = useRouter();
  return (
    <>
      <SearchBox className="landing-search" placeholder="Search a place, style or dream" onSearch={(q) => router.push(q ? `/discover?q=${encodeURIComponent(q)}` : "/discover")} />
      <p className="topics">
        <span>Popular</span>
        {FIRST_IDEAS.slice(0, 5).map((idea) => <Link key={idea} href={`/discover?q=${encodeURIComponent(idea)}`}>{idea}</Link>)}
      </p>
    </>
  );
}
