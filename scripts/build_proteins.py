"""Experimental protein-ligand context from the RCSB PDB -> src/data/proteins.json.

For each listed entry the crystallographic ligand that IS an atlas molecule is extracted together
with every protein residue (and cofactor) that has an atom within 4.5 Angstrom of it. Coordinates
are the deposited ones: nothing is docked, minimized or re-scored here. The ligand's heavy-atom
formula must match the atlas record or the entry is rejected. "related" entries are structures of
a relevant protein solved with a different ligand; they are listed as links only.

Usage: build_proteins.py   (network access to files.rcsb.org required)
"""
import json, re, urllib.request
from collections import Counter
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
CUT = 4.5
# pdb id, ligand residue name, atlas molecule id, protein, why it is here
EXACT = [
    ("1ERE", "EST", "e2", "Estrogen receptor α, ligand-binding domain", "Receptor"),
    ("3ERD", "DES", "des", "Estrogen receptor α, ligand-binding domain", "Receptor"),
    ("1X7R", "GEN", "gen", "Estrogen receptor α, ligand-binding domain", "Receptor"),
    ("1DXO", "DQN", "duro", "NAD(P)H:quinone oxidoreductase 1 (NQO1)", "Two-electron quinone reductase"),
    ("4NKX", "STR", "prog", "Cytochrome P450 17A1 (A105L mutant)", "Steroidogenic enzyme"),
    ("4NKW", "PLO", "preg", "Cytochrome P450 17A1 (A105L mutant)", "Steroidogenic enzyme"),
    ("3EQM", "ASD", "andro", "Aromatase (CYP19A1), placental", "Steroidogenic enzyme"),
    ("2AMA", "DHT", "dht", "Androgen receptor, ligand-binding domain", "Receptor"),
    ("2AM9", "TES", "test", "Androgen receptor, ligand-binding domain", "Receptor"),
    ("1M2Z", "DEX", "dex", "Glucocorticoid receptor, ligand-binding domain", "Receptor"),
    ("2AA2", "AS4", "aldo", "Mineralocorticoid receptor, ligand-binding domain", "Receptor"),
    ("1A28", "STR", "prog", "Progesterone receptor, ligand-binding domain", "Receptor"),
    ("1DB1", "VDX", "calcitriol", "Vitamin D receptor, ligand-binding domain", "Receptor"),
]
# Relevant protein, different crystallized ligand: link only, no pocket view.
RELATED = [
    ("3BWM", ["2oh-e2", "4oh-e2", "2oh-e1", "4oh-e1", "dopamine", "dopac", "ldopa"], "Catechol-O-methyltransferase (COMT), human soluble form", "3,5-dinitrocatechol (inhibitor) with S-adenosylmethionine and Mg²⁺"),
    ("3PM0", ["e2", "e1"], "Cytochrome P450 1B1 (CYP1B1), human", "α-naphthoflavone (inhibitor)"),
    ("3ERT", ["tamox"], "Estrogen receptor α, ligand-binding domain", "4-hydroxytamoxifen (the active metabolite, not tamoxifen itself)"),
    ("2AA2", ["aldo"], "Mineralocorticoid receptor, ligand-binding domain", "aldosterone modeled in its cyclic 11,18-hemiacetal form, not the open aldehyde drawn in this atlas"),
    ("1D4A", ["bq14", "menadione", "amino", "e2q34"], "NAD(P)H:quinone oxidoreductase 1 (NQO1), human", "FAD only (no substrate bound)"),
]
COFACTORS = {"HEM", "FAD", "SAM", "NAP", "NDP"}


def get(pdb):
    return urllib.request.urlopen(f"https://files.rcsb.org/download/{pdb}.pdb", timeout=60).read().decode()


def header(text):
    title = " ".join(l[10:80].strip() for l in text.splitlines() if l.startswith("TITLE")).strip()
    res = re.search(r"REMARK   2 RESOLUTION\.\s+([\d.]+) ANGSTROMS", text)
    doi = re.search(r"JRNL\s+DOI\s+(\S+)", text)
    org = re.search(r"ORGANISM_SCIENTIFIC: ([^;\n]+)", text)
    return {"title": title.capitalize(), "resolution": float(res.group(1)) if res else None,
            "doi": doi.group(1) if doi else None, "organism": org.group(1).strip().capitalize() if org else None}


def atoms(text):
    out = []
    for l in text.splitlines():
        if l.startswith("ENDMDL"):
            break
        if l.startswith(("ATOM", "HETATM")) and l[16] in " A":
            el = (l[76:78].strip() or l[12:14].strip()).capitalize()
            out.append({"het": l.startswith("HETATM"), "name": l[12:16].strip(), "res": l[17:20].strip(), "chain": l[21],
                        "num": int(l[22:26]), "pos": [float(l[30:38]), float(l[38:46]), float(l[46:54])], "el": el})
    return out


def bonds(group):
    p = np.array([a["pos"] for a in group])
    d = np.linalg.norm(p[:, None] - p[None], axis=-1)
    return [[i, j] for i in range(len(group)) for j in range(i + 1, len(group))
            if d[i, j] < (2.2 if "Fe" in (group[i]["el"], group[j]["el"]) else 1.95 if "S" in (group[i]["el"], group[j]["el"]) else 1.75)]


catalog = {m["id"]: m for f in ("molecules.core.json", "molecules.quinone.json") for m in json.loads((ROOT / "src/data" / f).read_text())}
out = {}
for pdb, code, mid, protein, role in EXACT:
    text = get(pdb)
    every = [a for a in atoms(text) if a["el"] != "H"]
    lig_all = [a for a in every if a["res"] == code]
    first = (lig_all[0]["chain"], lig_all[0]["num"])
    lig = [a for a in lig_all if (a["chain"], a["num"]) == first]
    # Same elements AND the same heavy-atom connectivity pattern (element + number of heavy neighbours),
    # so a different chemical form with the same formula (e.g. a cyclic hemiacetal) is not accepted.
    rec = catalog[mid]["atoms"]
    deg = Counter(i for b in catalog[mid]["bonds"] if rec[b["a"]]["element"] != "H" and rec[b["b"]]["element"] != "H" for i in (b["a"], b["b"]))
    want = Counter((a["element"], deg[i]) for i, a in enumerate(rec) if a["element"] != "H")
    ldeg = Counter(i for pair in bonds(lig) for i in pair)
    have = Counter((a["el"], ldeg[i]) for i, a in enumerate(lig))
    if want != have:
        print(pdb, code, mid, "REJECTED: deposited ligand is not the atlas structure:", sorted((have - want).items()), "vs", sorted((want - have).items()))
        continue
    lp = np.array([a["pos"] for a in lig])
    near = {}
    for a in every:
        if a["res"] in (code, "HOH") or (a["het"] and a["res"] not in COFACTORS):
            continue
        if np.linalg.norm(lp - np.array(a["pos"]), axis=1).min() < CUT:
            near[(a["chain"], a["num"], a["res"])] = True
    centre = lp.mean(0)
    rnd = lambda a: {"el": a["el"], "name": a["name"], "pos": [round(float(x), 2) for x in np.array(a["pos"]) - centre]}
    residues = []
    for (chain, num, res) in sorted(near):
        g = [a for a in every if (a["chain"], a["num"], a["res"]) == (chain, num, res)]
        dmin = min(np.linalg.norm(lp - np.array(a["pos"]), axis=1).min() for a in g)
        residues.append({"name": res, "num": num, "chain": chain, "cofactor": res in COFACTORS, "closest": round(float(dmin), 2),
                         "atoms": [rnd(a) for a in g], "bonds": bonds(g)})
    out.setdefault(mid, []).append({"pdb": pdb, "protein": protein, "role": role, "ligandCode": code, "chain": first[0], **header(text), "cutoff": CUT,
                                    "ligand": {"atoms": [rnd(a) for a in lig], "bonds": bonds(lig)}, "residues": residues})
    print(pdb, mid, len(lig), "ligand atoms;", len(residues), "contacts:", " ".join(f"{r['name']}{r['num']}" for r in residues))
related = {}
for pdb, mids, protein, ligand in RELATED:
    h = header(get(pdb))
    for mid in mids:
        assert mid in catalog, mid
        related.setdefault(mid, []).append({"pdb": pdb, "protein": protein, "boundLigand": ligand, **h})
(ROOT / "src/data/proteins.json").write_text(json.dumps({"pockets": out, "related": related}, separators=(",", ":")) + "\n")
