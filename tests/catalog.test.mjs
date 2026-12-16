import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
const id = "12345678-1234-1234-1234-123456789abc";
async function load() {
  const source =
    (
      await readFile(new URL("../src/lib/catalog.ts", import.meta.url), "utf8")
    ).replace(/^import .*;\r?$/gm, "") +
    "\n" +
    (await readFile(new URL("../src/lib/music.ts", import.meta.url), "utf8"));
  const code = ts.transpileModule(
    "const unstable_cache=(fn)=>fn;const redis=()=>({set:async()=>true});\n" +
      source,
    {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  return import(
    "data:text/javascript;base64," +
      Buffer.from(code).toString("base64") +
      "#" +
      Math.random()
  );
}
test("Catalog maps exact artist IDs to credited images; missing licenses use placeholders", async () => {
  const original = globalThis.fetch;
  let license = true;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).includes("musicbrainz.org"))
      return Response.json({
        artists: [{ id, name: "Test Band", disambiguation: "Rock band" }],
      });
    if (String(url).includes("query.wikidata.org"))
      return Response.json({
        results: {
          bindings: [
            {
              mbid: { value: id },
              image: {
                value:
                  "https://commons.wikimedia.org/wiki/Special:FilePath/Band.jpg",
              },
            },
          ],
        },
      });
    return Response.json({
      query: {
        pages: {
          1: {
            title: "File:Band.jpg",
            imageinfo: [
              {
                thumburl: "https://upload.wikimedia.org/band.jpg",
                descriptionurl:
                  "https://commons.wikimedia.org/wiki/File:Band.jpg",
                extmetadata: {
                  Artist: { value: "<a>Photographer</a>" },
                  LicenseShortName: { value: "CC BY-SA 4.0" },
                  ...(license
                    ? {
                        LicenseUrl: {
                          value:
                            "https://creativecommons.org/licenses/by-sa/4.0/",
                        },
                      }
                    : {}),
                },
              },
            ],
          },
        },
      },
    });
  };
  try {
    let catalog = await load();
    let result = await catalog.searchArtists("Test");
    assert.equal(result[0].author, "Photographer");
    assert.equal(result[0].image, "https://upload.wikimedia.org/band.jpg");
    assert.equal(result[0].description, "Rock band");
    assert.equal(urls.length, 3);
    license = false;
    catalog = await load();
    result = await catalog.searchArtists("Test");
    assert.equal(result[0].image, "");
  } finally {
    globalThis.fetch = original;
  }
});
test("Wikimedia outage preserves artist search results without a photo", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes("musicbrainz.org"))
      return Response.json({ artists: [{ id, name: "Test" }] });
    throw new Error("unavailable");
  };
  try {
    const catalog = await load();
    const result = await catalog.searchArtists("Test");
    assert.equal(result[0].id, id);
    assert.equal(result[0].image, "");
  } finally {
    globalThis.fetch = original;
  }
});
