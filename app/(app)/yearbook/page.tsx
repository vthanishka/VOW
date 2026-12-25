import type { Metadata } from "next";
import { Yearbooks } from "@/components/yearbook/yearbooks";

export const metadata: Metadata = { title: "Yearbook" };

export default function Page() {
  return <Yearbooks />;
}
