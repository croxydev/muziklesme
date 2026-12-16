import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { readFile } from "node:fs/promises";
const code = ts.transpileModule(
  await readFile(new URL("../src/lib/polling.ts", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.ESNext } },
).outputText;
const { pollDelay } = await import(
  "data:text/javascript;base64," + Buffer.from(code).toString("base64")
);
test("Polling backs off while idle, hidden or failing and resumes active cadence", () => {
  assert.equal(pollDelay("matched", false, 0, 0), 4000);
  assert.equal(pollDelay("matched", false, 3, 0), 10000);
  assert.equal(pollDelay("waiting", false, 0, 0), 6000);
  assert.equal(pollDelay("matched", true, 0, 0), 25000);
  assert.equal(pollDelay("matched", false, 0, 1), 10000);
  assert.equal(pollDelay("matched", false, 0, 9), 30000);
});
