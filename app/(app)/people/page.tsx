import type { Metadata } from "next";
import { People } from "@/components/account/people";
import { PageTop } from "@/components/page-top";

export const metadata: Metadata = { title: "People", robots: { index: false } };

export default function Page() {
  return (
    <>
      <PageTop title="People" />
      <People />
    </>
  );
}
