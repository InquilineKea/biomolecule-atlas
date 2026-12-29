import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sortByName } from "../scripts/plants/sort_by_name.mjs";

const f = (n) => readFileSync(new URL("../public/library/" + n, import.meta.url), "utf8");
const T = JSON.parse(f("plant-tree.json")), O = JSON.parse(f("plant-compound-occurrences.json")), P = JSON.parse(f("plant-polyphenol-occurrences.json")), C = JSON.parse(f("plant-metabolites.json"));

test("tree holds exactly the occurrence snapshot, no record lost or added", () => {
  const a = new Set(O.rows.map((r) => r[0] + "|" + r[2]));
  const b = new Set(T.species.flatMap((s) => s.r.map((i) => s.n + "|" + T.compounds[i][0])));
  assert.equal(b.size, a.size);
  for (const k of a) assert.ok(b.has(k), k);
  const names = new Map(O.rows.map((r) => [r[2], r[1]]));
  for (const c of T.compounds) assert.equal(c[1], names.get(String(c[0])));
});

test("every leaf appears once and every curated lineage has a place", () => {
  const seen = []; const walk = (n) => (n.c ? n.c.forEach(walk) : seen.push(n.s)); walk(T.tree);
  assert.deepEqual(seen, T.species.map((_, i) => i));
  const l = new Set(T.species.map((s) => s.l).filter(Boolean));
  for (const t of C.taxa) if (t.id !== "fern") assert.ok(l.has(t.id), t.id);
  for (const s of T.species) assert.ok(s.r.length <= (s.cap || 0), s.n);
});

test("published polyphenol lanes always win over name sorting", () => {
  const lane = new Map(P.rows.map((r) => [r[2], r[4]]));
  for (const c of T.compounds) if (lane.has(String(c[0]))) { assert.equal(T.lanes[c[4]][0], lane.get(String(c[0]))); assert.ok(c[3] < 2); }
});

test("known molecules sort where a chemist would put them", () => {
  const want = { serotonin: "alk", caffeine: "alk", "(-)-limonene": "terp", zeaxanthin: "terp", "beta-sitosterol": "terp", plumbagin: "phen", "stearic acid": "fat", sucrose: "prim", "L-proline": "prim", calcium: "none", "CID 24721502": "none" };
  for (const [n, g] of Object.entries(want)) assert.equal(sortByName(n), g, n);
});

test("page numbers match the data, and in-page 3D links exist", () => {
  const h = f("plant-metabolites.html");
  const n = (x) => x.toLocaleString("en-US");
  assert.ok(h.includes(`${T.species.filter((s) => s.r.length).length} plants, ${n(T.compounds.length)} molecules, ${n(T.species.reduce((a, s) => a + s.r.length, 0))} records`));
  for (const c of T.compounds) if (c[5]) f(c[5] + ".html");
  for (const p of ["plant-tree.js", "plant-trip.js"]) new Function(f(p));
});
