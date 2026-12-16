import type { Artist } from "@/lib/music";
export function ArtistCredit({ artist }: { artist: Artist }) {
  if (!artist.image) return null;
  if (artist.id.startsWith("deezer-"))
    return (
      <div data-ui="artist-credit">
        {artist.name} · Fotoğraf ve profil: Deezer
      </div>
    );
  return (
    <small className="block break-words text-[10px] leading-4 text-[#819c8a]">
      <a
        className="underline"
        href={artist.imageSource}
        target="_blank"
        rel="noreferrer"
      >
        {artist.name} · Deezer sanatçı fotoğrafı
      </a>
      {" · "}
      <a
        className="underline"
        href={artist.licenseUrl}
        target="_blank"
        rel="noreferrer"
      >
        {artist.license}
      </a>
      {" · Deezer kataloğundan"}
    </small>
  );
}
