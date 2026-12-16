import assert from "node:assert/strict";
import { Redis } from "@upstash/redis";
import { readFile } from "node:fs/promises";

// Uses only uniquely prefixed, disposable records. Never reads existing chats.
const source = await readFile(
  new URL("../src/lib/match.ts", import.meta.url),
  "utf8",
);
const prefix = `anonify:diagnostic:${crypto.randomUUID()}:`;
const script = source
  .match(/export const matchScript = `([\s\S]*?)`;/)[1]
  .replace("local prefix = 'anonify:'", `local prefix = '${prefix}'`);
const db = Redis.fromEnv({ retry: { retries: 0 } });
const a = crypto.randomUUID(),
  b = crypto.randomUUID();
const person = () => ({
  gender: "male",
  seeking: "all",
  same: false,
  artists: ["test-artist"],
  artist: "Test artist",
  pub: "test-key",
  room: crypto.randomUUID(),
});
async function call(id, action, payload = {}) {
  const result = await db.eval(
    script,
    [],
    [id, action, JSON.stringify(payload), Date.now()],
  );
  return typeof result === "string" ? JSON.parse(result) : result;
}
try {
  assert.equal((await call(a, "join", person())).status, "waiting");
  assert.equal((await call(b, "join", person())).status, "matched");
  assert.equal((await call(a, "poll")).status, "matched");
  assert.equal((await call(b, "poll")).status, "matched");
  assert.equal(
    (await call(a, "send", { iv: "test-nonce", data: "test-ciphertext" }))
      .cursor,
    1,
  );
  assert.equal((await call(b, "poll")).messages.length, 1);
  await call(a, "end");
  assert.equal((await call(b, "poll")).status, "ended");
} catch (error) {
  let message = String(error?.message || error);
  for (const key of ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"])
    if (process.env[key])
      message = message.replaceAll(process.env[key], "[redacted]");
  console.error(message);
  process.exitCode = 1;
} finally {
  for (const id of [a, b]) {
    try {
      await call(id, "end");
    } catch {
      /* TTL also removes test records. */
    }
  }
}
