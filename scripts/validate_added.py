"""Offline consistency check for records created by add_molecule.py."""
import json
from pathlib import Path
from rdkit import Chem

ROOT = Path(__file__).resolve().parents[1]
path = ROOT / "src/data/molecules.added.json"
data = json.loads(path.read_text()) if path.exists() else []
for m in data:
    id = m["id"]
    sdf = Chem.MolFromMolFile(str(ROOT / "public/structures" / f"{id}.sdf"), removeHs=False)
    assert sdf.GetNumAtoms() == len(m["atoms"]), id
    conf = sdf.GetConformer()
    for a, rec in zip(sdf.GetAtoms(), m["atoms"]):
        assert a.GetSymbol() == rec["element"], id
        p = conf.GetAtomPosition(a.GetIdx())
        assert max(abs(p.x - rec["pos"][0]), abs(p.y - rec["pos"][1]), abs(p.z - rec["pos"][2])) < 1e-3, id
    Chem.AssignStereochemistryFrom3D(sdf)
    assert Chem.MolToInchiKey(Chem.RemoveHs(sdf)) == m["inchiKey"], id
    assert (ROOT / "public/structures" / f"{id}.svg").stat().st_size > 500, id
    modes = json.loads((ROOT / "public/modes" / f"{id}.json").read_text())
    assert len(modes["modes"]) + modes["unresolved"] == 3 * len(m["atoms"]) - 6, id
    assert m["provenance"]["cid"] and m["sources"] == ["pubchem"] or all(isinstance(s, str) for s in m["sources"]), id
print(f"{len(data)} added records consistent with their SDF, InChIKey and mode files")
