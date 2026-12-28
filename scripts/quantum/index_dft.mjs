// Summarize public/dft/<kind>/<id>.json into src/data/dft.json (no meshes, modes or coordinates),
// so the app knows which computed results exist without fetching them.
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
const root = new URL("../../", import.meta.url);
const KEEP = ["method", "charge", "multiplicity", "accepted", "scfConverged", "wavefunctionStable", "spinSquare", "imaginaryModes", "imaginaryCm", "expected", "energyHartree", "shiftFromStartRmsd", "restartedFromSaddle", "protonatedOxygen", "hardware"];
const out = {};
for (const kind of ["density", "water", "neutral", "closed"]) {
  const dir = new URL(`public/dft/${kind}/`, root);
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const r = JSON.parse(readFileSync(new URL(f, dir)));
    const s = Object.fromEntries(KEEP.filter((k) => r[k] !== undefined).map((k) => [k, r[k]]));
    if (r.spinPopulation) s.spinPopulation = r.spinPopulation;
    if (r.elements) s.elements = r.elements;
    s.hasSurfaces = !!(r.accepted && r.surfaces?.spinDensity?.pos && r.surfaces?.somo);
    s.modeCount = r.modes?.length ?? 0;
    (out[r.id] ??= {})[kind] = s;
  }
}
// Radicals whose gas-phase anion was rejected but whose implicit-water anion is an accepted minimum:
// the app shows the water geometry for these, labeled as such. An SDF with those coordinates is
// written next to the result so the download matches what is displayed.
const gas = JSON.parse(readFileSync(new URL("src/data/radicals.json", root)));
const fallback = {};
for (const [id, kinds] of Object.entries(out)) {
  if (!kinds.water?.accepted || gas[id]?.accepted) continue;
  const r = JSON.parse(readFileSync(new URL(`public/dft/water/${id}.json`, root)));
  fallback[id] = { ...kinds.water, solvent: "IEF-PCM water", positions: r.positions, modeCount: r.modes.length };
  const sdf = readFileSync(new URL(`public/structures/${id}.sdf`, root), "utf8").split("\n");
  r.positions.forEach((p, i) => { sdf[4 + i] = p.map((x) => x.toFixed(4).padStart(10)).join("") + sdf[4 + i].slice(30); });
  writeFileSync(new URL(`public/dft/water/${id}.sdf`, root), sdf.join("\n"));
}
writeFileSync(new URL("src/data/radicals.water.json", root), JSON.stringify(fallback) + "\n");
writeFileSync(new URL("src/data/dft.json", root), JSON.stringify(out, null, 1) + "\n");
console.log(Object.entries(out).map(([id, v]) => `${id}: ${Object.entries(v).map(([k, s]) => k + (s.accepted ? "" : " (rejected)")).join(", ")}`).join("\n"));
