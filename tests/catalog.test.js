import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "vite";

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const core = read("../src/data/molecules.core.json"),
  quinone = read("../src/data/molecules.quinone.json");

test("combined catalog has unique ids, keeps core records for overlaps and merges their sources", async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
  try {
    const { default: all } = await server.ssrLoadModule("/src/data/catalog.js");
    const { allSources } = await server.ssrLoadModule("/src/data/evidence.js");
    const { resolveCollections } = await server.ssrLoadModule("/src/data/collections.js");
    const ids = all.map((m) => m.id);
    assert.equal(new Set(ids).size, ids.length);
    const overlap = quinone.filter((q) => core.some((c) => c.id === q.id));
    assert.equal(overlap.length, 10);
    assert.equal(all.length, core.length + quinone.length - overlap.length + read("../src/data/molecules.added.json").length);
    for (const q of overlap) {
      const c = core.find((m) => m.id === q.id), m = all.find((x) => x.id === q.id);
      assert.equal(m.atlas, "both");
      assert.equal(m.context, c.context);
      assert.deepEqual(m.atoms, c.atoms);
      assert.equal(q.atoms.length, c.atoms.length, q.id);
      for (const s of [...c.sources, ...q.sources]) assert.ok(m.sources.includes(s));
    }
    for (const m of all) for (const s of m.sources) assert.ok(allSources[s]?.url, `${m.id}: ${s}`);
    const byId = new Set(ids);
    for (const c of resolveCollections(all)) {
      assert.ok(c.members.length > 0, c.id);
      assert.ok(byId.has(c.featured) && c.members.includes(c.featured), c.id);
      for (const id of c.members) assert.ok(byId.has(id), id);
    }
    assert.equal(all.filter((m) => m.quantum && !m.quantum.solvent).length, 7);
    // DOPAC semiquinone: gas-phase anion rejected, implicit-water anion accepted and labeled as such.
    const dq = all.find((m) => m.id === "dopac-sq").quantum;
    assert.ok(dq.solvent && dq.accepted && dq.imaginaryModes === 0 && /IEF-PCM/.test(dq.method));
  } finally {
    await server.close();
  }
});
