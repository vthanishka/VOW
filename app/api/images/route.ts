import type { NextRequest } from "next/server";
import { pictureWords } from "@/lib/images/ideas";
import { makeLimit } from "@/lib/images/limit";
import { pexelsProvider } from "@/lib/images/pexels";
import { parseSearch, ProviderError, type ImageResponse } from "@/lib/images/search";
import { starterProvider } from "@/lib/images/starter";
import { unsplashProvider } from "@/lib/images/unsplash";

const mayAsk = makeLimit(60, 60_000);

/** Searches on the server, so the keys never reach the browser. */
export async function GET(request: NextRequest) {
  const unsplash = process.env.UNSPLASH_ACCESS_KEY?.trim(), pexels = process.env.PEXELS_API_KEY?.trim();
  const provider = unsplash ? unsplashProvider(unsplash) : pexels ? pexelsProvider(pexels) : starterProvider;
  if (!mayAsk(request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "someone")) return Response.json({ error: "That’s a lot of searching. Wait a minute, then try again." }, { status: 429 });
  const search = parseSearch(request.nextUrl.searchParams);
  const wanted = { ...search, query: pictureWords(search.query) };
  try {
    // The same search is answered from the network's own copy for a day, so popular ones don't use up the hourly limit.
    return Response.json({ ...(await provider.search(wanted)), provider: provider.id } satisfies ImageResponse, { headers: { "Cache-Control": "public, max-age=600, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch (error) {
    if (!(error instanceof ProviderError)) console.error("Image search failed:", error);
    // The page keeps working on VOW's own photos while the source is busy or out of reach.
    else console.warn(error.message);
    return Response.json({ ...(await starterProvider.search(wanted)), provider: starterProvider.id, resting: true } satisfies ImageResponse, { headers: { "Cache-Control": "no-store" } });
  }
}
