import type { Metadata } from "next";
import { PageTop } from "@/components/page-top";
import { AccountDetails } from "@/components/account/account-details";

export const metadata: Metadata = { title: "Account" };

export default function Page() {
  return (
    <>
      <PageTop title="Account" />
      <AccountDetails />
    </>
  );
}
