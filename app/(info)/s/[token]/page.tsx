import type { Metadata } from "next";
import { SharedBoard } from "@/components/share/shared-board";
import { isToken } from "@/lib/share";

type Props = { params: Promise<{ token: string }> };

/** The board's name, for the preview people see when a link is pasted in a chat. The page works without it. */
async function titleOf(token: string): Promise<{ title: string; by: string } | null> {
  const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!isToken(token) || !project || !key || process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === "1") return null;
  try {
    const answer = await fetch(`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/shares/${token}?key=${key}&mask.fieldPaths=title&mask.fieldPaths=by`, { signal: AbortSignal.timeout(2500), next: { revalidate: 300 } });
    const { fields } = await answer.json();
    return fields?.title?.stringValue ? { title: String(fields.title.stringValue).slice(0, 60), by: String(fields.by?.stringValue ?? "").slice(0, 40) } : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await titleOf((await params).token);
  const title = found?.title ?? "A board made with VOW", description = found?.by ? `A vision board by ${found.by}, made with VOW.` : "A vision board made with VOW.";
  return { title, description, openGraph: { title, description }, robots: { index: false, follow: false } };
}

export default async function SharedPage({ params }: Props) {
  return <SharedBoard token={(await params).token} />;
}
