import type { NextRequest } from "next/server";
import { countUse } from "@/lib/images/unsplash";

/** Tells Unsplash that someone kept one of its photos. Nothing about the person is sent. */
export async function POST(request: NextRequest) {
  const key = process.env.UNSPLASH_ACCESS_KEY?.trim(), site = request.headers.get("sec-fetch-site");
  if (!key || (site && site !== "same-origin")) return new Response(null, { status: 204 });
  const body = await request.json().catch(() => null);
  const counted = await countUse(String(body?.address), key).catch(() => true); // Not worth bothering anyone about.
  return new Response(null, { status: counted ? 204 : 400 });
}
