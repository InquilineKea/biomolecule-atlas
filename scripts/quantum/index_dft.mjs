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
writeFileSync(new URL("src/data/dft.json", root), JSON.stringify(out, null, 1) + "\n");
console.log(Object.entries(out).map(([id, v]) => `${id}: ${Object.entries(v).map(([k, s]) => k + (s.accepted ? "" : " (rejected)")).join(", ")}`).join("\n"));
