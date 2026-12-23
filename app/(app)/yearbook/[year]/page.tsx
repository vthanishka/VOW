import type { Metadata } from "next";
import { YearbookPage } from "@/components/yearbook/yearbook-page";

type Props = { params: Promise<{ year: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Yearbook ${(await params).year}` };
}

export default async function Page({ params }: Props) {
  return <YearbookPage year={(await params).year} />;
}
