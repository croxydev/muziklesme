import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { pgPool } from "@/lib/postgres";
import { GENRE_ARTISTS } from "@/lib/genre-artists";

type Track = {
  title: string;
  artist: string;
  url: string;
  preview: string;
  cover?: string;
  sourceQuery?: string;
};
const load = unstable_cache(
  async (artists: string[], genres: string[], seed: string) => {
    const uniqueArtists = [
      ...new Map(
        artists.map((a) => [a.trim().toLocaleLowerCase("tr-TR"), a.trim()]),
      ).values(),
    ].sort((a, b) => a.localeCompare(b, "tr"));
    const genreNames: Record<string, string> = {
      Metal: "heavy metal",
      Rock: "rock",
      Pop: "pop",
      "Rap / Hip-hop": "hip hop",
      Arabesk: "arabesque",
      Caz: "jazz",
      Blues: "blues",
      Elektronik: "electronic",
      Indie: "indie",
      Punk: "punk",
      Reggae: "reggae",
      Klasik: "classical",
      Folk: "folk",
      "R&B": "r&b",
      "Türk Halk Müziği": "turkish folk",
    };
    // Tür aramalarını Deezer'ın alakasız sonuçlarına bırakmamak için seçili
    // türe bağlı güvenilir sanatçı havuzu.
    const genreBasedArtists = genres.flatMap((genre) => GENRE_ARTISTS[genre] || []);
    const uniqueGenres = [
      ...new Set(genres.map((g) => genreNames[g] || g.trim().toLowerCase())),
    ].sort();
    const queries = [
      ...(uniqueArtists.length || genreBasedArtists.length
        ? [...uniqueArtists, ...genreBasedArtists]
        : [])
        .sort()
        .slice(0, 20)
        .map((a) => `${a.replace(/"/g, "")}`),
      ...(uniqueGenres.length ? uniqueGenres : [])
        .sort()
        .slice(0, 4)
        .map((g) => `${g.replace(/"/g, "")}`),
    ];
    const tracks: Track[] = [];
    for (const q of queries) {
      try {
        const deezerUrl = `https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=20`;
        const r = await fetch(deezerUrl, {
          signal: AbortSignal.timeout(6000),
          cache: "no-store",
        });
        if (!r.ok) continue;
        const result = await r.json();
        for (const x of result.data || []) {
          if (x.preview && x.title && x.artist?.name) {
            tracks.push({
              title: x.title,
              artist: x.artist.name,
              preview: x.preview,
              cover: x.album?.cover_medium,
              url: x.link || `https://www.deezer.com/track/${x.id}`,
              sourceQuery: q,
            });
          }
        }
      } catch {}
    }
    const seen = new Set<string>();
    const unique = tracks
      .filter((t) => {
        const k = `${t.artist}:${t.title}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .sort((a, b) =>
        `${a.artist}:${a.title}`.localeCompare(`${b.artist}:${b.title}`),
      )
      .slice(0, 200);
    if (queries.length) {
      const selected: Track[] = [];
      const used = new Set<string>();
      for (const query of queries) {
        const artistQuery = query.match(/^artist:\"(.+)\"$/)?.[1];
        const expected = artistQuery?.toLocaleLowerCase("tr-TR").trim();
        const candidates = unique.filter((track) => {
          if (
            track.sourceQuery !== query ||
            used.has(`${track.artist}:${track.title}`)
          )
            return false;
          if (!expected) return true;
          const actual = track.artist.toLocaleLowerCase("tr-TR").trim();
          return actual === expected || actual.includes(expected);
        });
        const match = candidates.length
          ? candidates[Math.floor(Math.random() * candidates.length)]
          : undefined;
        if (match) {
          selected.push(match);
          used.add(`${match.artist}:${match.title}`);
        }
      }
      for (const track of unique) {
        if (selected.length >= 10) break;
        const key = `${track.artist}:${track.title}`;
        if (!used.has(key)) {
          selected.push(track);
          used.add(key);
        }
      }
      // Tür sonuçları 10'u doldurmazsa, kalan sanatçı parçalarıyla tamamla.
      for (const track of unique) {
        if (selected.length >= 10) break;
        const key = `${track.artist}:${track.title}`;
        if (!used.has(key)) {
          selected.push(track);
          used.add(key);
        }
      }
      return selected.slice(0, 10);
    }
    const random = [...seed].reduce(
      (sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0,
      7,
    );
    return [...unique]
      .sort((a, b) => {
        const av = (random ^ a.title.length ^ a.artist.length) >>> 0;
        const bv = (random ^ b.title.length ^ b.artist.length) >>> 0;
        return av - bv;
      })
      .slice(0, 10);
  },
  ["muziklesme-deezer-quiz-v4-artist-quotas"],
  { revalidate: 3600 },
);
function rotateTracks(tracks: Track[], room: string) {
  if (!room || tracks.length < 2) return tracks;
  const seed = [...room].reduce(
    (sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0,
    7,
  );
  const offset = seed % tracks.length;
  return [...tracks.slice(offset), ...tracks.slice(0, offset)];
}
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const artists = Array.isArray(body.artists)
      ? body.artists
          .filter(
            (v: unknown): v is string =>
              typeof v === "string" && v.length > 1 && v.length < 100,
          )
          .slice(0, 20)
      : [];
    const genres = Array.isArray(body.genres)
      ? body.genres
          .filter(
            (v: unknown): v is string => typeof v === "string" && v.length < 40,
          )
          .slice(0, 6)
      : [];
    const seed =
      typeof body.seed === "string" ? body.seed.slice(0, 80) : "default";
    if (!artists.length && !genres.length)
      return NextResponse.json({ tracks: [] });
    const room =
      typeof body.room === "string" && /^[a-f0-9-]{36}$/i.test(body.room)
        ? body.room
        : "";
    if (room) {
      const existing = await pgPool.query<{ tracks: Track[] }>(
        "select tracks from quiz_sessions where room_id=$1",
        [room],
      );
      const saved = existing.rows[0]?.tracks;
      if (saved?.length) {

        return NextResponse.json(
          { tracks: saved },
          { headers: { "Cache-Control": "private, max-age=300" } },
        );
      }
    }
    const tracks = rotateTracks(await load(artists, genres, seed), room);

    if (room && tracks.length) {
      await pgPool.query(
        "insert into quiz_sessions(room_id,tracks) values($1,$2::jsonb) on conflict(room_id) do nothing",
        [room, JSON.stringify(tracks)],
      );
      const shared = await pgPool.query<{ tracks: Track[] }>(
        "select tracks from quiz_sessions where room_id=$1",
        [room],
      );
      return NextResponse.json({ tracks: shared.rows[0]?.tracks || tracks }, {
        headers: { "Cache-Control": "private, max-age=300" },
      });
    }
    return NextResponse.json(
      { tracks },
      { headers: { "Cache-Control": "private, max-age=300" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Quiz şarkıları alınamadı." },
      { status: 502 },
    );
  }
}
