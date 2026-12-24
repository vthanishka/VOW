"use client";

import { useRouter } from "next/navigation";
import { SearchBox } from "@/components/search-box";

export function LandingSearch() {
  const router = useRouter();
  return <SearchBox className="landing-search" placeholder="Search a place, style or dream" onSearch={(q) => router.push(q ? `/discover?q=${encodeURIComponent(q)}` : "/discover")} />;
}
