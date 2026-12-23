import type { Metadata } from "next";
import { AccountDetails } from "@/components/account/account-details";

export const metadata: Metadata = { title: "Account" };

export default function Page() {
  return (
    <>
      <h1>Account</h1>
      <AccountDetails />
    </>
  );
}
