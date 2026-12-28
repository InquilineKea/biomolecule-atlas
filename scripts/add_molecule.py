"""Add one closed-shell organic molecule to the atlas from a PubChem CID.

    .venv/bin/python scripts/add_molecule.py --cid 5280343 --id quercetin --family Flavonoids \
        [--name ... --short ... --subclass ... --feature ... --context ... --dry-run]

Steps, each of which must pass or nothing is written:
  1. PubChem PUG REST identity for the CID (formula, isomeric SMILES, InChIKey, title).
  2. RDKit parse; formula and InChIKey must reproduce PubChem's; neutral, no radicals, no
     unspecified stereocentres (override with --allow-unspecified-stereo), MMFF94s parameters exist.
  3. ETKDGv3 (fixed seed) -> lowest converged MMFF94s conformer of 6; bond lengths sanity-checked.
  4. public/structures/<id>.sdf and .svg; MMFF94s harmonic modes -> public/modes/<id>.json
     (same code and acceptance checks as scripts/build_modes.py).
  5. Record appended to src/data/molecules.added.json with full provenance.

What it deliberately does not do: invent biology. `context` defaults to a neutral provenance
sentence, `sources` is only the PubChem identity record, and no rate constant, pathway arrow or
collection membership is created. Add those by hand with a citation. Conformers and modes are
computed estimates, not experimental structures or measured spectra.
"""
import argparse, json, sys, time, datetime
from pathlib import Path
import requests
from rdkit import Chem, rdBase
from rdkit.Chem import AllChem, Descriptors, rdMolDescriptors, Crippen, Draw

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from build_modes import modes, NOISE  # noqa: E402

ADDED = ROOT / "src/data/molecules.added.json"
HIGHLIGHTS = {"catechol": "c1([OH])c([OH])cccc1", "ortho-quinone": "[O]=[C]1[C](=[O])[C]=[C][C]=[C]1", "para-quinone": "[O]=[C]1[C]=[C][C](=[O])[C]=[C]1",
              "hydroxyl": "[OX2H]", "carbonyl": "[CX3]=[OX1]", "amine": "[NX3;!$(N-C=O)]", "carboxyl": "[CX3](=O)[OX2H1,OX1-]"}


def fail(msg):
    sys.exit("add_molecule: " + msg)


def pubchem(cid):
    url = f"https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/{cid}/property/MolecularFormula,MolecularWeight,IsomericSMILES,SMILES,InChIKey,Title/JSON"
    for retry in range(3):
        r = requests.get(url, timeout=50)
        if r.status_code == 200:
            return {**r.json()["PropertyTable"]["Properties"][0], "sourceUrl": url}
        if r.status_code == 404:
            fail(f"PubChem has no compound with CID {cid}")
        time.sleep(2 * (retry + 1))
    fail(f"PubChem request failed: {r.status_code}")


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--cid", type=int, required=True)
    ap.add_argument("--id", required=True, help="short lowercase atlas id, e.g. quercetin")
    ap.add_argument("--family", required=True, help="library family shown in the filter, e.g. Flavonoids")
    for k in ("name", "short", "subclass", "feature", "context"):
        ap.add_argument("--" + k)
    ap.add_argument("--allow-unspecified-stereo", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    if not a.id.replace("-", "").isalnum() or a.id != a.id.lower():
        fail("id must be lowercase letters, digits and hyphens")

    existing = [m for f in ("molecules.core.json", "molecules.quinone.json") for m in json.loads((ROOT / "src/data" / f).read_text())]
    added = json.loads(ADDED.read_text()) if ADDED.exists() else []
    props = pubchem(a.cid)
    smiles = props.get("IsomericSMILES") or props.get("SMILES")
    mol = Chem.MolFromSmiles(smiles or "")
    if mol is None:
        fail(f"RDKit could not parse the PubChem SMILES {smiles!r}")
    formula, key = rdMolDescriptors.CalcMolFormula(mol), Chem.MolToInchiKey(mol)
    if formula != props["MolecularFormula"]:
        fail(f"formula mismatch: RDKit {formula} vs PubChem {props['MolecularFormula']}")
    if key != props["InChIKey"]:
        fail(f"InChIKey mismatch: RDKit {key} vs PubChem {props['InChIKey']} (tautomer or stereo not reproduced)")
    for m in existing + added:
        if m["id"] == a.id:
            fail(f"id {a.id!r} is already in the atlas")
        if m.get("inchiKey") == key:
            fail(f"this compound is already in the atlas as {m['id']!r}")
    if Chem.GetFormalCharge(mol) or any(x.GetFormalCharge() for x in mol.GetAtoms()):
        fail("charged species are not handled by this pipeline")
    if any(x.GetNumRadicalElectrons() for x in mol.GetAtoms()):
        fail("radicals need the open-shell DFT pipeline, not a force field")
    if len(Chem.GetMolFrags(mol)) > 1:
        fail("salts and mixtures are not handled: give the CID of the single parent compound")
    centres = Chem.FindMolChiralCenters(mol, includeUnassigned=True, useLegacyImplementation=False)
    loose = [c for c in centres if c[1] == "?"]
    if loose and not a.allow_unspecified_stereo:
        fail(f"{len(loose)} stereocentre(s) unspecified in the PubChem record; pick the CID of a defined stereoisomer or pass --allow-unspecified-stereo")

    mh = Chem.AddHs(mol)
    if not AllChem.MMFFHasAllMoleculeParams(mh):
        fail("MMFF94s has no parameters for this molecule")
    p = AllChem.ETKDGv3()
    p.randomSeed = 20261227
    ids = AllChem.EmbedMultipleConfs(mh, numConfs=6, params=p)
    if not ids:
        fail("3D embedding failed")
    res = AllChem.MMFFOptimizeMoleculeConfs(mh, mmffVariant="MMFF94s", maxIters=2500, numThreads=1)
    ok = [(e, i) for i, (status, e) in enumerate(res) if status == 0]
    if not ok:
        fail("MMFF94s minimization did not converge")
    best = min(ok)[1]
    one = Chem.Mol(mh, confId=best)
    one.RemoveAllConformers()
    one.AddConformer(Chem.Conformer(mh.GetConformer(best)), assignId=True)
    Chem.AssignStereochemistryFrom3D(one)
    if Chem.MolToInchiKey(Chem.RemoveHs(one)) != key:
        fail("the 3D conformer does not reproduce the source stereochemistry")
    ms, grad, shift = modes(one)  # re-minimizes tightly; conformer is updated in place
    total = 3 * one.GetNumAtoms() - 6
    unresolved = sum(1 for x in ms if x["cm"] <= 0)
    if len(ms) != total or ms[0]["cm"] <= -NOISE or unresolved > max(2, total // 100):
        fail(f"normal-mode check failed: {len(ms)} of {total} modes, lowest {ms[0]['cm']} cm^-1, {unresolved} unresolved")
    conf = one.GetConformer()
    for b in one.GetBonds():
        d = conf.GetAtomPosition(b.GetBeginAtomIdx()).Distance(conf.GetAtomPosition(b.GetEndAtomIdx()))
        if not 0.85 < d < 2.2:
            fail(f"implausible bond length {d:.2f} A")

    atoms = [{"element": x.GetSymbol(), "pos": [round(c, 5) for c in conf.GetAtomPosition(x.GetIdx())], "charge": 0, "radicals": 0,
              "cip": x.GetProp("_CIPCode") if x.HasProp("_CIPCode") else None} for x in one.GetAtoms()]
    title = props.get("Title") or a.id
    today = datetime.date.today().isoformat()
    record = {
        "id": a.id, "name": a.name or title, "short": a.short or (a.name or title)[:14], "family": a.family,
        "subclass": a.subclass or a.family, "feature": a.feature or f"{formula}; {rdMolDescriptors.CalcNumRings(mol)} ring(s)",
        "context": a.context or f"Added from PubChem CID {a.cid} by the add-a-molecule pipeline. Structure and computed descriptors only: no reactivity, potency or safety statement is attached to this record.",
        "formula": formula, "mw": round(Descriptors.MolWt(mol), 2), "smiles": Chem.MolToSmiles(mol), "inchiKey": key,
        "logP": round(Crippen.MolLogP(mol), 2), "tpsa": round(rdMolDescriptors.CalcTPSA(mol), 2),
        "hbd": rdMolDescriptors.CalcNumHBD(mol), "hba": rdMolDescriptors.CalcNumHBA(mol), "rings": rdMolDescriptors.CalcNumRings(mol),
        "atoms": atoms, "bonds": [{"a": b.GetBeginAtomIdx(), "b": b.GetEndAtomIdx(), "order": b.GetBondTypeAsDouble()} for b in one.GetBonds()],
        "highlights": {k: sorted({i for match in one.GetSubstructMatches(Chem.MolFromSmarts(s)) for i in match}) for k, s in HIGHLIGHTS.items()},
        "provenance": {"kind": "PubChem identity / computed conformer", "cid": a.cid, "url": f"https://pubchem.ncbi.nlm.nih.gov/compound/{a.cid}",
                       "query": f"CID {a.cid}", "pubchemFormula": props["MolecularFormula"],
                       "geometry": f"RDKit {rdBase.rdkitVersion}; ETKDGv3 seed 20261227; lowest MMFF94s energy of {len(ids)} conformers; converged",
                       "retrieved": today, "stereochemistry": f"{len(centres)} stereocentre(s), {len(loose)} unspecified in the source; verified against the PubChem InChIKey after embedding; no experimental geometry implied",
                       "pipeline": "scripts/add_molecule.py"},
        "sources": ["pubchem"],
    }
    print(f"{a.id}: {record['name']} {formula} {key}; {len(atoms)} atoms, {len(centres)} stereocentres; "
          f"{len(ms) - unresolved} modes {ms[unresolved]['cm']}-{ms[-1]['cm']} cm^-1")
    if a.dry_run:
        return print("dry run: nothing written")
    (ROOT / "public/structures" / f"{a.id}.sdf").write_text(Chem.MolToMolBlock(one) + "\n$$$$\n")
    two = Chem.Mol(mol)
    AllChem.Compute2DCoords(two)
    drawer = Draw.MolDraw2DSVG(420, 280)
    drawer.drawOptions().padding = 0.12
    drawer.DrawMolecule(two)
    drawer.FinishDrawing()
    (ROOT / "public/structures" / f"{a.id}.svg").write_text(drawer.GetDrawingText())
    (ROOT / "public/modes" / f"{a.id}.json").write_text(json.dumps(
        {"id": a.id, "method": "MMFF94s finite-difference Hessian", "rmsGradient": grad, "reminimizationRmsd": round(shift, 4),
         "expected": total, "unresolved": unresolved, "modes": ms[unresolved:]}, separators=(",", ":")))
    ADDED.write_text(json.dumps(added + [record], separators=(",", ":")) + "\n")
    print(f"written: src/data/molecules.added.json, public/structures/{a.id}.sdf/.svg, public/modes/{a.id}.json")
    print("next: npm test && npm run validate:structures; add sources, context or pathway arrows by hand with citations")


if __name__ == "__main__":
    main()
