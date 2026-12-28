"""GPU DFT queue for the atlas (PBE0/def2-SVPD, density fitting, gpu4pyscf).

Kinds, each written to public/dft/<kind>/<id>.json and skipped if already present:
  density  single point at the stored accepted gas-phase radical geometry; spin-density and
           SOMO isosurface meshes only (no new geometry).
  water    radical anion re-optimized in IEF-PCM water (eps 78.3553), Hessian, spin, meshes.
  neutral  O-protonated neutral semiquinone (QH radical) in IEF-PCM water. One tautomer only:
           the proton is placed on the oxygen drawn with the formal negative charge.
  closed   closed-shell RKS gas-phase optimization + harmonic modes.

Everything here is a computed estimate for one conformer. Implicit solvent is not explicit
hydrogen bonding, energies are not pKa values, and harmonic modes are not measured spectra.
A result is marked accepted only if SCF converged, the geometry is a minimum (no imaginary
mode, one saddle restart allowed), the mode count is 3N-6 and, for radicals, <S^2> is within
0.05 of 0.75 and the wavefunction is stable.

Usage: dft_queue.py <kind> [id ...]
"""
from pathlib import Path
import json, sys, time
import numpy as np
from pyscf import gto, lib
from pyscf.dft import numint
from pyscf.geomopt.geometric_solver import optimize
from pyscf.hessian import thermo
from gpu4pyscf import dft as gdft
from skimage import measure

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/dft"
BOHR = 0.529177210903
EPS_WATER = 78.3553


def aligned_rmsd(a, b):
    a, b = np.asarray(a) - np.mean(a, 0), np.asarray(b) - np.mean(b, 0)
    u, _, vt = np.linalg.svd(a.T @ b)
    d = np.sign(np.linalg.det(u @ vt))
    return float(np.sqrt(((a @ (u @ np.diag([1, 1, d]) @ vt) - b) ** 2).sum(1).mean()))


def build(mol, solvent, grid):
    mf = (gdft.UKS if mol.spin else gdft.RKS)(mol).density_fit()
    mf.xc = "PBE0"
    mf.grids.level = grid
    mf.conv_tol = 1e-9
    mf.max_cycle = 150
    if solvent:
        mf = mf.PCM()
        mf.with_solvent.method = "IEF-PCM"
        mf.with_solvent.eps = EPS_WATER
        mf.with_solvent.lebedev_order = 29
    return mf


def mesh(mol, values_fn, iso):
    """Isosurface meshes (Angstrom) for +iso and -iso of a scalar field given in atomic units."""
    xyz = mol.atom_coords()  # bohr
    lo, hi = xyz.min(0) - 6.0, xyz.max(0) + 6.0
    step = 0.35
    axes = [np.arange(lo[i], hi[i] + step, step) for i in range(3)]
    g = np.stack(np.meshgrid(*axes, indexing="ij"), -1).reshape(-1, 3)
    f = values_fn(numint.eval_ao(mol, g)).reshape([len(a) for a in axes])
    out = {}
    for name, level in (("pos", iso), ("neg", -iso)):
        if not (f.min() < level < f.max()):
            continue
        v, faces, _, _ = measure.marching_cubes(f, level, spacing=(step,) * 3)
        v = (v + lo) * BOHR
        out[name] = {"v": [round(float(x), 2) for x in v.ravel()], "f": faces.ravel().tolist()}
    return out


def surfaces(mol, cpu):
    dm = cpu.make_rdm1()
    spin_dm = dm[0] - dm[1]
    nalpha = int(round(cpu.mo_occ[0].sum()))
    somo = cpu.mo_coeff[0][:, nalpha - 1]
    return {
        "spinDensity": {"iso": 0.002, "unit": "e/bohr^3", **mesh(mol, lambda ao: np.einsum("pi,ij,pj->p", ao, spin_dm, ao), 0.002)},
        "somo": {"iso": 0.05, "unit": "bohr^-3/2", "label": "highest occupied alpha orbital",
                 **mesh(mol, lambda ao: ao @ somo, 0.05)},
    }


def spin_pops(mol, cpu):
    dm, s = cpu.make_rdm1(), cpu.get_ovlp()
    ao = np.einsum("ij,ji->i", dm[0] - dm[1], s)
    return [float(ao[p0:p1].sum()) for _, _, p0, p1 in mol.aoslice_by_atom()]


def attempt(mol, solvent, grid, start, optimize_geometry=True):
    mf = build(mol, solvent, grid)
    mf.kernel()
    if optimize_geometry:
        mol = optimize(mf, maxsteps=250)
        mf = build(mol, solvent, grid)
        mf.kernel()
    r = {"charge": mol.charge, "multiplicity": mol.spin + 1, "scfConverged": bool(mf.converged),
         "energyHartree": float(mf.e_tot)}
    cpu = mf.to_cpu()
    radical = bool(mol.spin)
    if radical:
        try:
            mo, _, stable, _ = cpu.stability(return_status=True)
            if not stable:
                mf.kernel(cpu.make_rdm1(mo, cpu.mo_occ))
                cpu = mf.to_cpu()
                _, _, stable, _ = cpu.stability(return_status=True)
                r["energyHartree"] = float(mf.e_tot)
                r["scfConverged"] = bool(mf.converged)
            r["wavefunctionStable"] = bool(stable)
        except Exception as e:
            r["wavefunctionStable"] = None
            r["stabilityError"] = repr(e)[:200]
        r["spinSquare"] = float(mf.spin_square()[0])
    xyz = mol.atom_coords(unit="Angstrom")
    r["positions"] = [[round(float(z), 5) for z in p] for p in xyz]
    if radical:
        spin = spin_pops(mol, cpu)
        r["spinPopulation"] = [round(z, 4) for z in spin]
        r["spinPopulationSum"] = float(sum(spin))
        r["surfaces"] = surfaces(mol, cpu)
    if not optimize_geometry:
        r["accepted"] = bool(r["scfConverged"] and r["wavefunctionStable"] is True and abs(r["spinSquare"] - 0.75) < 0.05)
        if not r["accepted"]:
            r.pop("surfaces", None)
        return r
    hess = mf.Hessian().kernel()
    hess = np.asarray(hess.get() if hasattr(hess, "get") else hess)
    info = thermo.harmonic_analysis(mol, hess, exclude_trans=True, exclude_rot=True, imaginary_freq=True)
    freqs = [complex(f) for f in info["freq_wavenumber"]]
    imag = [i for i, f in enumerate(freqs) if abs(f.imag) > 1e-6]
    r["imaginaryModes"], r["expected"] = len(imag), 3 * mol.natm - 6
    ok = r["scfConverged"] and not imag and len(freqs) == r["expected"]
    if radical:
        ok = ok and r["wavefunctionStable"] is True and abs(r["spinSquare"] - 0.75) < 0.05
    r["accepted"] = bool(ok)
    if start is not None:
        r["shiftFromStartRmsd"] = aligned_rmsd(xyz, start)
    if len(imag) == 1:
        r["imaginaryCm"] = round(abs(freqs[imag[0]].imag), 1)
        v = np.array(info["norm_mode"][imag[0]])
        r["_saddle"] = (xyz + 0.2 * v / np.linalg.norm(v, axis=1).max()).tolist()
    if ok:
        modes = []
        for f, v in zip(freqs, info["norm_mode"]):
            d = np.array(v)
            d = d / np.linalg.norm(d, axis=1).max()
            modes.append({"cm": round(f.real, 1), "d": [round(float(z), 3) for z in d.ravel()]})
        r["modes"] = sorted(modes, key=lambda m: m["cm"])
    else:
        r.pop("surfaces", None)
    return r


def protonate(elements, pos, bonds, o):
    """Add H on oxygen o, 0.97 A away, bent away from its carbon in the local plane."""
    pos = np.array(pos)
    c = next(b["b"] if b["a"] == o else b["a"] for b in bonds if o in (b["a"], b["b"]))
    other = next(x for b in bonds if c in (b["a"], b["b"]) for x in (b["a"], b["b"]) if x not in (c, o))
    u = (pos[o] - pos[c]) / np.linalg.norm(pos[o] - pos[c])
    w = pos[other] - pos[c]
    w = w - (w @ u) * u
    w = -w / np.linalg.norm(w)
    h = pos[o] + 0.97 * (np.cos(np.radians(70)) * u + np.sin(np.radians(70)) * w)
    return elements + ["H"], np.vstack([pos, h])


def run(kind, rec):
    elements = [a["element"] for a in rec["atoms"]]
    pos = np.array([a["pos"] for a in rec["atoms"]])
    charge = sum(a.get("charge", 0) for a in rec["atoms"])
    spin = rec.get("radicalElectrons", 0) or 0
    gas = ROOT / f"public/radicals/{rec['id']}.json"
    if spin and gas.exists() and "positions" in (g := json.loads(gas.read_text())):
        pos = np.array(g["positions"])  # start from the accepted gas-phase geometry
    solvent, grid, opt = kind in ("water", "neutral"), 3, kind != "density"
    extra = {}
    if kind == "density" and not (gas.exists() and json.loads(gas.read_text()).get("accepted")):
        return None
    if kind in ("water", "neutral"):
        grid = 4
    if kind == "neutral":
        w = OUT / f"water/{rec['id']}.json"
        if w.exists() and "positions" in (wj := json.loads(w.read_text())):
            pos = np.array(wj["positions"])
        o = next(i for i, a in enumerate(rec["atoms"]) if a["element"] == "O" and a.get("charge") == -1)
        elements, pos = protonate(elements, pos, rec["bonds"], o)
        charge += 1
        extra = {"protonatedOxygen": o, "addedAtom": {"element": "H", "bondedTo": o}}
    method = f"{'UKS' if spin else 'RKS'} PBE0/def2-SVPD, density fitting, " + ("IEF-PCM water (eps 78.36)" if solvent else "gas phase")
    mol = gto.M(atom=list(zip(elements, pos.tolist())), basis="def2-svpd", charge=charge, spin=spin, verbose=0)
    r = attempt(mol, solvent, grid, pos, opt)
    if "_saddle" in r:
        mol = mol.set_geom_(np.array(r["_saddle"]), unit="Angstrom", inplace=False)
        r = attempt(mol, solvent, grid, pos, opt)
        r["restartedFromSaddle"] = True
    r.pop("_saddle", None)
    return {"id": rec["id"], "kind": kind, "method": method, "elements": elements, **extra, **r}


def main():
    kind, only = sys.argv[1], set(sys.argv[2:])
    core = json.loads((ROOT / "src/data/molecules.core.json").read_text())
    quin = json.loads((ROOT / "src/data/molecules.quinone.json").read_text())
    ids = {m["id"] for m in core}
    data = core + [m for m in quin if m["id"] not in ids]
    extra = ROOT / "src/data/molecules.added.json"
    if extra.exists():
        data += json.loads(extra.read_text())
    (OUT / kind).mkdir(parents=True, exist_ok=True)
    lib.num_threads(8)
    for rec in sorted(data, key=lambda m: len(m["atoms"])):
        radical = bool(rec.get("radicalElectrons"))
        if (only and rec["id"] not in only) or radical != (kind != "closed"):
            continue
        f = OUT / kind / f"{rec['id']}.json"
        if f.exists():
            continue
        t = time.time()
        try:
            r = run(kind, rec)
        except Exception as e:
            r = {"id": rec["id"], "kind": kind, "accepted": False, "error": repr(e)[:400]}
        if r is None:
            continue
        r["hardware"], r["seconds"] = "GPU (gpu4pyscf, NVIDIA T4)", round(time.time() - t, 1)
        f.write_text(json.dumps(r, separators=(",", ":")))
        print({k: v for k, v in r.items() if k not in ("modes", "positions", "spinPopulation", "surfaces", "elements")}, flush=True)


if __name__ == "__main__":
    main()
