import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { validateDataset } from "../shared/chem-schema.js";
import { sources, kineticConstants } from "../src/data/evidence.js";

const molecules = JSON.parse(readFileSync(new URL("../src/data/molecules.core.json", import.meta.url)));

test("shared contract matches its pinned hash", () => {
  const hash = createHash("sha256").update(readFileSync(new URL("../shared/chem-schema.js", import.meta.url))).digest("hex");
  assert.equal(hash, readFileSync(new URL("../shared/chem-schema.sha256", import.meta.url), "utf8").trim());
});

test("molecules, sources and reference constants pass the shared contract", () => {
  assert.deepEqual(validateDataset({ molecules, sources, constants: kineticConstants, reactions: [], endpoints: {} }), []);
});
