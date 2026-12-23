import type { NextRequest } from "next/server";
import { pexelsProvider } from "@/lib/images/pexels";
import { sampleProvider } from "@/lib/images/sample";
import { parseSearch, ProviderError, type ImageResponse } from "@/lib/images/search";

/** Searches on the server, so the API key never reaches the browser. */
export async function GET(request: NextRequest) {
  const key = process.env.PEXELS_API_KEY?.trim();
  const provider = key ? pexelsProvider(key) : sampleProvider;
  try {
    const page = await provider.search(parseSearch(request.nextUrl.searchParams));
    return Response.json({ ...page, provider: provider.id } satisfies ImageResponse);
  } catch (error) {
    if (error instanceof ProviderError) return Response.json({ error: error.message }, { status: error.status });
    console.error("Image search failed:", error);
    return Response.json({ error: "Image search failed. Try again in a moment." }, { status: 500 });
  }
}
