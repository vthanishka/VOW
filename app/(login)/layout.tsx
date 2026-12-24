import { Suspense } from "react";
import { LoginScene } from "@/components/account/login-scene";

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <LoginScene><Suspense>{children}</Suspense></LoginScene>;
}
