export type Artist = {
  id: string;
  name: string;
  image: string;
  url: string;
  description?: string;
  imageSource?: string;
  license?: string;
  author?: string;
  licenseUrl?: string;
};
export const MBID =
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function safeUrl(value: unknown, host: string) {
  try {
    const u = new URL(String(value));
    return u.protocol === "https:" && u.hostname === host;
  } catch {
    return false;
  }
}
export const GENRES = [
  "Metal",
  "Rock",
  "Pop",
  "Rap / Hip-hop",
  "Arabesk",
  "Caz",
  "Blues",
  "Elektronik",
  "Indie",
  "Punk",
  "Reggae",
  "Klasik",
  "Folk",
  "R&B",
  "Türk Halk Müziği",
];
export function cleanArtists(value: unknown): Artist[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value
    .filter((a): a is Artist =>
      Boolean(
        a &&
        typeof a === "object" &&
        typeof a.id === "string" &&
        (MBID.test(a.id) || /^deezer-\d+$/.test(a.id)) &&
        typeof a.name === "string" &&
        a.name.trim() &&
        !seen.has(a.id) &&
        seen.add(a.id),
      ),
    )
    .slice(0, 8)
    .map((a) => ({
      id: a.id,
      name: a.name.trim().slice(0, 80),
      description:
        typeof a.description === "string" ? a.description.slice(0, 120) : "",
      image:
        /^deezer-\d+$/.test(a.id) && safeUrl(a.image, "cdns-images.dzcdn.net")
          ? a.image
          : safeUrl(a.image, "upload.wikimedia.org") &&
              safeUrl(a.imageSource, "commons.wikimedia.org") &&
              safeUrl(a.licenseUrl, "creativecommons.org") &&
              typeof a.author === "string" &&
              a.author.length > 0 &&
              a.author.length <= 2000 &&
              typeof a.license === "string" &&
              /^(CC BY(?:-SA)? [1-4]\.0|CC0|Public domain)$/i.test(a.license)
            ? a.image
            : "",
      imageSource: safeUrl(a.imageSource, "commons.wikimedia.org")
        ? a.imageSource
        : "",
      license: typeof a.license === "string" ? a.license.slice(0, 80) : "",
      author: typeof a.author === "string" ? a.author.slice(0, 2000) : "",
      licenseUrl: safeUrl(a.licenseUrl, "creativecommons.org")
        ? a.licenseUrl
        : "",
      url: /^deezer-\d+$/.test(a.id)
        ? a.url
        : `https://musicbrainz.org/artist/${a.id}`,
    }));
}
