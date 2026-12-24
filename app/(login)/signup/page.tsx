import type { Metadata } from "next";
import { Login } from "@/components/account/login";

export const metadata: Metadata = { title: "Sign up" };

export default function Page() {
  return <Login mode="sign-up" />;
}
