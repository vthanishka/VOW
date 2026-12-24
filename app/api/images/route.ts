import type { NextRequest } from "next/server";
import { pictureWords } from "@/lib/images/ideas";
import { pexelsProvider } from "@/lib/images/pexels";
import { parseSearch, ProviderError, type ImageResponse } from "@/lib/images/search";
import { starterProvider } from "@/lib/images/starter";

/** Searches on the server, so the API key never reaches the browser. */
export async function GET(request: NextRequest) {
  const key = process.env.PEXELS_API_KEY?.trim();
  const provider = key ? pexelsProvider(key) : starterProvider;
  try {
    const search = parseSearch(request.nextUrl.searchParams);
    const page = await provider.search({ ...search, query: pictureWords(search.query) });
    return Response.json({ ...page, provider: provider.id } satisfies ImageResponse);
  } catch (error) {
    if (error instanceof ProviderError) return Response.json({ error: error.message }, { status: error.status });
    console.error("Image search failed:", error);
    return Response.json({ error: "Image search failed. Try again in a moment." }, { status: 500 });
  }
}
