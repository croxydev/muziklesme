import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
const searchDeezer = unstable_cache(
  async (query: string) => {
    const response = await fetch(
      `https://api.deezer.com/search/artist?q=${encodeURIComponent(query)}&limit=20`,
      { signal: AbortSignal.timeout(6000), next: { revalidate: 86400 } },
    );
    if (!response.ok) throw new Error("Deezer artist search failed");
    const data = await response.json();
    return (Array.isArray(data.data) ? data.data : []).map(
      (artist: Record<string, unknown>) => ({
        id: `deezer-${artist.id}`,
        name: String(artist.name || "").slice(0, 80),
        image: String(artist.picture_medium || artist.picture || ""),
        url: String(artist.link || ""),
        source: "deezer",
      }),
    );
  },
  ["deezer-artist-autocomplete-v1"],
  { revalidate: 86400 },
);
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") || "")
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase("tr");
  if (q.length < 2) return NextResponse.json({ artists: [] });
  if (q.length > 80)
    return NextResponse.json(
      { error: "Arama en fazla 80 karakter olabilir." },
      { status: 400 },
    );
  try {
    return NextResponse.json(
      { artists: await searchDeezer(q) },
      {
        headers: {
          "Cache-Control":
            "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400",
        },
      },
    );
  } catch {
    return NextResponse.json(
      {
        error:
          "Deezer sanatçı kataloğuna ulaşılamadı. Biraz sonra tekrar dene.",
      },
      {
        status: 502,
        headers: { "Retry-After": "2", "Cache-Control": "no-store" },
      },
    );
  }
}
