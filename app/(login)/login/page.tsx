import type { Metadata } from "next";
import { Login } from "@/components/account/login";

export const metadata: Metadata = { title: "Log in" };

export default function Page() {
  return <Login mode="sign-in" />;
}
