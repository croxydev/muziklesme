import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
const source = await readFile(
  new URL("../src/lib/crypto.ts", import.meta.url),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const { createIdentity, sharedKey, encrypt, decrypt, fingerprint } =
  await import(
    `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
  );
test("Two independent clients decrypt messages, replies and reactions with identical fingerprints", async () => {
  const a = await createIdentity(),
    b = await createIdentity();
  const room = crypto.randomUUID();
  assert.equal(a.privateKey.extractable, false);
  assert.match(a.pub, /^[A-Za-z0-9+/]{87}=$/);
  const ak = await sharedKey(a.privateKey, b.pub, room),
    bk = await sharedKey(b.privateKey, a.pub, room);
  assert.equal(ak.extractable, false);
  for (const payload of [
    { kind: "message", id: "1", text: "Merhaba 🎵" },
    { kind: "message", id: "2", text: "Selam", quote: "1" },
    { kind: "reaction", target: "1", emoji: "💚" },
  ]) {
    const encrypted = await encrypt(ak, payload, room);
    assert.deepEqual(await decrypt(bk, encrypted, room), payload);
    assert.equal(JSON.stringify(encrypted).includes("Merhaba"), false);
  }
  assert.equal(
    await fingerprint(a.pub, b.pub, room),
    await fingerprint(b.pub, a.pub, room),
  );
});
test("Tampering, another room and an unrelated participant cannot decrypt", async () => {
  const a = await createIdentity(),
    b = await createIdentity(),
    c = await createIdentity();
  const room = crypto.randomUUID();
  const ak = await sharedKey(a.privateKey, b.pub, room),
    bk = await sharedKey(b.privateKey, a.pub, room),
    ck = await sharedKey(c.privateKey, a.pub, room);
  const encrypted = await encrypt(ak, { text: "secret" }, room);
  await assert.rejects(() => decrypt(ck, encrypted, room));
  await assert.rejects(() => decrypt(bk, encrypted, "another-room"));
  const tampered = Buffer.from(encrypted.data, "base64");
  tampered[0] ^= 1;
  await assert.rejects(() =>
    decrypt(bk, { ...encrypted, data: tampered.toString("base64") }, room),
  );
  assert.notEqual(
    encrypted.iv,
    (await encrypt(ak, { text: "secret" }, room)).iv,
  );
});
