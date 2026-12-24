import type { Metadata } from "next";
import { Login } from "@/components/account/login";

export const metadata: Metadata = { title: "Forgot password" };

export default function Page() {
  return <Login mode="reset" />;
}
