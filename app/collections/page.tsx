import type { Metadata } from "next";
import { Collections } from "@/components/collections";

export const metadata: Metadata = { title: "Collections" };

export default function Page() {
  return (
    <>
      <h1>Collections</h1>
      <p className="lead">Named groups of images. These belong to the workspace you’re in.</p>
      <Collections />
    </>
  );
}
