import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { encodeDiff, decodeDiff, parseSelection } from "../src/urlState.js";

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const core = read("../src/data/molecules.core.json"), quinone = read("../src/data/molecules.quinone.json"), added = read("../src/data/molecules.added.json");
const byId = Object.fromEntries([...quinone, ...core, ...added].map((m) => [m.id, m]));
const dft = read("../src/data/dft.json"), spectra = read("../src/data/spectra.json"), proteins = read("../src/data/proteins.json");

test("shareable condition links round-trip and ignore unknown or malformed keys", () => {
  const d = { scaffold: "bq", o2: 200, pH: 7.4 };
  assert.equal(encodeDiff(d, d), "");
  const s = { scaffold: "duro", o2: 50, pH: 7.4 };
  assert.deepEqual(decodeDiff(encodeDiff(s, d), d), s);
  assert.deepEqual(decodeDiff("o2=abc,evil=1,pH", d), d);
  assert.equal(decodeDiff(encodeDiff({ show: "" }, { show: "0156" }), { show: "0156" }).show, "");
  assert.deepEqual(parseSelection("reaction:scc"), { type: "reaction", id: "scc" });
  assert.equal(parseSelection("javascript:alert(1)"), null);
  assert.equal(parseSelection(null), null);
});

test("DFT index matches the result files and applies the acceptance rules", () => {
  for (const [id, kinds] of Object.entries(dft)) {
    assert.ok(byId[id], id);
    for (const [kind, s] of Object.entries(kinds)) {
      const file = new URL(`../public/dft/${kind}/${id}.json`, import.meta.url);
      assert.ok(existsSync(file), `${kind}/${id}`);
      const r = JSON.parse(readFileSync(file));
      assert.equal(r.accepted, s.accepted, `${kind}/${id}`);
      const n = r.elements.length;
      assert.equal(n, byId[id].atoms.length + (kind === "neutral" ? 1 : 0), `${kind}/${id} atom count`);
      if (!r.accepted) { assert.ok(!r.modes, `${kind}/${id} rejected results carry no modes`); continue; }
      assert.ok(r.scfConverged, `${kind}/${id}`);
      if (kind !== "density") {
        assert.equal(r.imaginaryModes, 0, `${kind}/${id}`);
        assert.equal(r.modes.length, 3 * n - 6, `${kind}/${id}`);
        assert.ok(r.modes.every((m) => m.cm > 0 && m.d.length === 3 * n), `${kind}/${id}`);
      }
      if (kind === "closed") { assert.equal(r.multiplicity, 1); continue; }
      assert.equal(r.multiplicity, 2);
      assert.equal(r.charge, kind === "neutral" ? 0 : -1, `${kind}/${id}`);
      assert.ok(Math.abs(r.spinSquare - 0.75) < 0.05 && Math.abs(r.spinPopulationSum - 1) < 1e-6, `${kind}/${id}`);
      for (const surf of Object.values(r.surfaces)) for (const lobe of ["pos", "neg"]) if (surf[lobe]) {
        assert.equal(surf[lobe].v.length % 3, 0);
        assert.ok(Math.max(...surf[lobe].f) < surf[lobe].v.length / 3, `${kind}/${id} mesh index`);
      }
    }
  }
  for (const kind of ["density", "water", "neutral", "closed"]) {
    const dir = new URL(`../public/dft/${kind}/`, import.meta.url);
    if (existsSync(dir)) for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) assert.ok(dft[f.replace(".json", "")]?.[kind], `unindexed ${kind}/${f}: run npm run index:dft`);
  }
});

test("measured spectra are sourced band positions for known molecules only", () => {
  for (const [id, s] of Object.entries(spectra)) {
    assert.ok(byId[id], id);
    assert.ok(s.url.startsWith("https://webbook.nist.gov/") && s.citation && /Sample state/.test(s.conditions), id);
    assert.ok(s.bands.length >= 3 && s.bands.every((b) => b.cm > 400 && b.cm < 4000), id);
  }
});

test("protein context shows only deposited ligands that match the atlas molecule", () => {
  for (const [id, list] of Object.entries(proteins.pockets)) for (const p of list) {
    const heavy = (els) => els.filter((e) => e !== "H").sort().join("");
    assert.equal(heavy(p.ligand.atoms.map((a) => a.el)), heavy(byId[id].atoms.map((a) => a.element)), `${p.pdb} ${id}`);
    assert.ok(/^[0-9][A-Z0-9]{3}$/.test(p.pdb) && p.resolution > 0 && p.residues.length >= 5, p.pdb);
    assert.ok(p.residues.every((r) => r.closest < p.cutoff), p.pdb);
  }
  for (const [id, list] of Object.entries(proteins.related)) {
    assert.ok(byId[id], id);
    for (const r of list) assert.ok(r.boundLigand && !(proteins.pockets[id] || []).some((p) => p.pdb === r.pdb), r.pdb);
  }
});

test("pipeline-added molecules carry PubChem provenance and no borrowed claims", () => {
  for (const m of added) {
    assert.ok(!core.some((c) => c.id === m.id || c.inchiKey === m.inchiKey) && !quinone.some((c) => c.id === m.id || c.inchiKey === m.inchiKey), m.id);
    assert.ok(m.provenance.cid > 0 && m.provenance.pipeline === "scripts/add_molecule.py", m.id);
    assert.deepEqual(m.sources, ["pubchem"]);
    assert.ok(existsSync(new URL(`../public/modes/${m.id}.json`, import.meta.url)) && existsSync(new URL(`../public/structures/${m.id}.sdf`, import.meta.url)), m.id);
  }
});
