// One library from two curated catalogs. `atlas` records where a record comes from:
// "core" (steroids, sterols, exposure molecules), "quinone" (redox library), "both" or "added".
// Accepted open-shell quantum results are merged in; rejected radicals keep parent geometry.
import core from "./molecules.core.json";
import quinone from "./molecules.quinone.json";
import added from "./molecules.added.json";
import radicals from "./radicals.json";
import waterRadicals from "./radicals.water.json";
import { mergeQuantum } from "./quantum.js";

export const mergeCatalogs = (a, b) => {
  const second = new Map(b.map((m) => [m.id, m]));
  const first = new Set(a.map((m) => m.id));
  return [
    ...a.map((m) => {
      const q = second.get(m.id);
      return q
        ? { ...m, sources: [...new Set([...m.sources, ...q.sources])], atlas: "both" }
        : { ...m, atlas: "core" };
    }),
    ...b.filter((m) => !first.has(m.id)).map((m) => ({ ...m, atlas: "quinone" })),
  ];
};

// Records created by scripts/add_molecule.py carry atlas: "added".
export default [...mergeQuantum(mergeCatalogs(core, quinone), radicals, waterRadicals), ...added.map((m) => ({ ...m, atlas: "added" }))];
