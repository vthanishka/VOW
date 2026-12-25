"use client";

import { useRouter } from "next/navigation";
import { SearchBox } from "@/components/search-box";

export function LandingSearch({ onText }: { onText?: (text: string) => void }) {
  const router = useRouter();
  return <SearchBox className="landing-search" placeholder="A place, style or dream" action="Start Exploring" most={6} onText={onText} onSearch={(q) => router.push(q ? `/discover?q=${encodeURIComponent(q)}` : "/discover")} />;
}
