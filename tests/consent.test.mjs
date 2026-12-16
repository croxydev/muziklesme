import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
const source = await readFile(
  new URL("../src/lib/consent.ts", import.meta.url),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const { preferenceConsent, hasConsentChoice, saveConsent } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
);
function browser(t) {
  const jar = new Map(),
    storage = new Map();
  const previous = {};
  for (const key of ["document", "localStorage", "window", "location"])
    previous[key] = Object.getOwnPropertyDescriptor(globalThis, key);
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      get cookie() {
        return [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
      },
      set cookie(text) {
        const [pair, ...attributes] = text.split(";");
        const split = pair.indexOf("=");
        const key = pair.slice(0, split);
        if (attributes.some((a) => a.trim() === "Max-Age=0")) jar.delete(key);
        else jar.set(key, pair.slice(split + 1));
      },
    },
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { removeItem: (key) => storage.delete(key) },
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: new EventTarget(),
  });
  Object.defineProperty(globalThis, "location", {
    configurable: true,
    value: { protocol: "https:" },
  });
  t.after(() => {
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  return { jar, storage };
}
test("Preferences are opt-in and a first visit has no consent choice", (t) => {
  browser(t);
  assert.equal(preferenceConsent(), false);
  assert.equal(hasConsentChoice(), false);
  saveConsent(true);
  assert.equal(preferenceConsent(), true);
  assert.equal(hasConsentChoice(), true);
});
test("Rejecting or withdrawing consent deletes optional persisted choices only", (t) => {
  const { jar, storage } = browser(t);
  jar.set("anonify_session", "session");
  jar.set("anonify_preferences", "old");
  storage.set("anonify_music", "old");
  saveConsent(false);
  assert.equal(preferenceConsent(), false);
  assert.equal(hasConsentChoice(), true);
  assert.equal(jar.has("anonify_preferences"), false);
  assert.equal(storage.has("anonify_music"), false);
  assert.equal(jar.get("anonify_session"), "session");
});
test("Outdated consent requires a fresh choice", (t) => {
  const { jar } = browser(t);
  jar.set(
    "anonify_consent",
    encodeURIComponent(JSON.stringify({ version: 0, preferences: true })),
  );
  assert.equal(preferenceConsent(), false);
  assert.equal(hasConsentChoice(), false);
});
