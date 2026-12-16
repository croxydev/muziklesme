import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
async function loadModule(path) {
  let source = await readFile(new URL(path, import.meta.url), "utf8");
  if (path.endsWith("chat-response.ts"))
    source =
      source.replace(/^import.*music.*$/m, "") +
      (await readFile(new URL("../src/lib/music.ts", import.meta.url), "utf8"));
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  return import(
    `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
  );
}
const { readChatResponse, chatErrorMessage } = await loadModule(
  "../src/lib/chat-response.ts",
);
const { cleanArtists } = await loadModule("../src/lib/music.ts");
test("Artist selection deduplicates IDs and rejects arbitrary photo/link URLs", () => {
  const artist = {
    id: "12345678-1234-1234-1234-123456789abc",
    name: "Artist",
    image: "https://evil.example/photo",
    url: "javascript:alert(1)",
  };
  const result = cleanArtists([
    artist,
    artist,
    { id: "invalid", name: "Invalid" },
  ]);
  assert.equal(result.length, 1);
  assert.equal(result[0].image, "");
  assert.equal(result[0].url, `https://musicbrainz.org/artist/${artist.id}`);
});

test("API failure keeps the useful message, HTTP status, stage and reference visible", async () => {
  await assert.rejects(
    () =>
      readChatResponse(
        Response.json(
          {
            error: "Geçersiz şifreleme anahtarı.",
            code: "PUBLIC_KEY",
            requestId: "test-reference",
          },
          { status: 400 },
        ),
      ),
    /Geçersiz şifreleme anahtarı.*HTTP 400.*PUBLIC_KEY.*test-reference/,
  );
});
test("HTML errors and empty thrown values still produce readable errors", async () => {
  await assert.rejects(
    () =>
      readChatResponse(new Response("<h1>Bad Gateway</h1>", { status: 502 })),
    /HTTP 502/,
  );
  assert.match(chatErrorMessage(new Error("")), /beklenmeyen bir hata/);
  assert.match(chatErrorMessage(undefined), /beklenmeyen bir hata/);
  assert.match(
    chatErrorMessage(new DOMException("Invalid key", "DataError")),
    /Şifreli bağlantı kurulamadı/,
  );
});
test("Empty Redis message maps are normalized, incomplete matches cannot reach the renderer", async () => {
  const matched = {
    status: "matched",
    room: "room",
    self: "id",
    peer: { pub: "key", artist: "Artist" },
    messages: {},
    cursor: 0,
  };
  assert.deepEqual(
    (await readChatResponse(Response.json(matched))).messages,
    [],
  );
  await assert.rejects(
    () =>
      readChatResponse(
        Response.json({
          ...matched,
          peer: { pub: "key", artist: { unexpected: true } },
        }),
      ),
    /Eşleşme bilgileri eksik/,
  );
  await assert.rejects(
    () => readChatResponse(Response.json({})),
    /geçersiz bir durum/,
  );
});
