import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { sources, kineticConstants, findings } from "../src/data/evidence.js";
import { filterMolecules } from "../src/library.js";
const molecules = JSON.parse(
  fs.readFileSync(new URL("../src/data/molecules.core.json", import.meta.url)),
);
test("all 53 curated molecules have unique IDs, finite coordinates, bonds, identity, and files", () => {
  assert.equal(molecules.length, 53);
  assert.equal(new Set(molecules.map((m) => m.id)).size, 53);
  for (const m of molecules) {
    assert.ok(m.smiles && m.inchiKey && m.provenance.url && m.formula);
    assert.ok(
      m.atoms.every((a) => a.pos.length === 3 && a.pos.every(Number.isFinite)),
    );
    assert.ok(
      m.bonds.every(
        (b) => m.atoms[b.a] && m.atoms[b.b] && [1, 1.5, 2, 3].includes(b.order),
      ),
    );
    for (const ext of ["sdf", "svg"])
      assert.ok(
        fs.statSync(
          new URL(`../public/structures/${m.id}.${ext}`, import.meta.url),
        ).size > 100,
      );
    for (const s of m.sources) assert.ok(sources[s], s);
  }
});
test("measured and derived records have source, unit, conditions and correct substrate", () => {
  assert.equal(
    new Set(kineticConstants.map((r) => r.id)).size,
    kineticConstants.length,
  );
  for (const r of kineticConstants) {
    assert.ok(sources[r.source]);
    assert.ok(r.unit && r.conditions && r.note);
    assert.ok(r.value > 0);
    assert.ok(r.molecules.every((id) => molecules.some((m) => m.id === id)));
  }
  assert.equal(
    kineticConstants.filter((r) => r.molecules.includes("e2q34")).length,
    0,
    "Never silently transfer E1 rates to E2 quinone",
  );
  assert.equal(kineticConstants.find((r) => r.id === "e1q34-half").value, 732);
  assert.equal(
    kineticConstants.find((r) => r.id === "cyp17-preg-kcat").value,
    0.39,
  );
  assert.equal(
    kineticConstants.find((r) => r.id === "cyp17-prog-km").value,
    10.5,
  );
});
test("catalog covers parent hormones, catechols, quinones, xenoestrogens and steroid extension", () => {
  for (const family of [
    "Estrogens",
    "Catechols",
    "Quinones",
    "Xenoestrogens",
    "Other steroids",
    "Sterols & relatives",
  ])
    assert.ok(molecules.some((m) => m.family === family));
  assert.equal(molecules.filter((m) => m.family === "Quinones").length, 5);
  for (const f of findings)
    assert.ok(molecules.some((m) => m.id === f.molecule));
});
test("search and family filters work with synonyms, formula, CID and no matches", () => {
  assert.ok(
    filterMolecules(molecules, "4-ohe1", "All molecules").some(
      (m) => m.id === "4oh-e1",
    ),
  );
  assert.ok(
    filterMolecules(molecules, "5757", "All molecules").some(
      (m) => m.id === "e2",
    ),
  );
  assert.equal(filterMolecules(molecules, "C18H20O3", "Quinones").length, 2);
  assert.ok(
    filterMolecules(molecules, "  cortisol  ", "Other steroids").some(
      (m) => m.id === "cortisol",
    ),
  );
  assert.equal(
    filterMolecules(molecules, "nonsense-no-match", "All molecules").length,
    0,
  );
  assert.ok(
    filterMolecules(molecules, "", "Xenoestrogens").every(
      (m) => m.family === "Xenoestrogens",
    ),
  );
});
