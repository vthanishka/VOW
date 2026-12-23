import { drawSample } from "@/lib/images/sample";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const svg = drawSample((await params).id);
  if (!svg) return new Response("Not found", { status: 404 });
  return new Response(svg, {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=3600" },
  });
}
