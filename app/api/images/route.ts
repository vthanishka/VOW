import type { NextRequest } from "next/server";
import { pictureWords } from "@/lib/images/ideas";
import { pexelsProvider } from "@/lib/images/pexels";
import { parseSearch, ProviderError, type ImageResponse } from "@/lib/images/search";
import { starterProvider } from "@/lib/images/starter";
import { unsplashProvider } from "@/lib/images/unsplash";

/** Searches on the server, so the keys never reach the browser. */
export async function GET(request: NextRequest) {
  const unsplash = process.env.UNSPLASH_ACCESS_KEY?.trim(), pexels = process.env.PEXELS_API_KEY?.trim();
  const provider = unsplash ? unsplashProvider(unsplash) : pexels ? pexelsProvider(pexels) : starterProvider;
  const search = parseSearch(request.nextUrl.searchParams);
  const wanted = { ...search, query: pictureWords(search.query) };
  try {
    return Response.json({ ...(await provider.search(wanted)), provider: provider.id } satisfies ImageResponse);
  } catch (error) {
    if (!(error instanceof ProviderError)) console.error("Image search failed:", error);
    // The page keeps working on VOW's own photos while the source is busy or out of reach.
    else console.warn(error.message);
    return Response.json({ ...(await starterProvider.search(wanted)), provider: starterProvider.id, resting: true } satisfies ImageResponse);
  }
}
