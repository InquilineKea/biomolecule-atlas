"""Measured IR band positions from NIST Chemistry WebBook spectra -> src/data/spectra.json.

Only absorption maxima are stored (wavenumber of the strongest local maxima), with the sample
state and the WebBook link. The spectra themselves are not redistributed. Peaks are picked
numerically from the digitized trace: they are band positions, not assignments, and solvent
cut-outs or digitization noise can add or hide a band. Molecules without a WebBook IR spectrum
are simply absent.

Usage: build_spectra.py   (network access to webbook.nist.gov required)
"""
import json, re, time, urllib.request
from pathlib import Path
import numpy as np
from scipy.signal import find_peaks

ROOT = Path(__file__).resolve().parents[1]
CAS = {  # atlas id -> CAS number without dashes
    "bq14": "106514", "hydroquinone": "123319", "catechol": "120809", "menadione": "58275", "aq": "84651",
    "nq14": "130154", "duro": "527173", "chloranil": "118752", "bpa": "80057",
    "e2": "50282", "e1": "53167", "chol": "57885", "prog": "57830", "test": "58220",
}


def fetch(cas):
    url = f"https://webbook.nist.gov/cgi/cbook.cgi?JCAMP=C{cas}&Index=0&Type=IR"
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "biomolecule-atlas"}), timeout=40).read().decode("latin1")


def parse(text):
    head = dict(re.findall(r"^##([^=\n]+)=(.*)$", text, re.M))
    xf, yf, dx = float(head.get("XFACTOR", 1)), float(head.get("YFACTOR", 1)), float(head["DELTAX"])
    xs, ys = [], []
    for line in text.split("##XYDATA=(X++(Y..Y))")[1].split("##END")[0].strip().splitlines():
        v = [float(t) for t in line.split()]
        for k, y in enumerate(v[1:]):
            xs.append(v[0] * xf + k * dx)
            ys.append(y * yf)
    x, y = np.array(xs), np.array(ys)
    if head["XUNITS"].strip().upper().startswith("MICRO"):
        x = 1e4 / x
    if head["YUNITS"].strip().upper().startswith("TRANS"):
        y = -np.log10(np.clip(y, 1e-3, None))  # absorbance
    order = np.argsort(x)
    return head, x[order], y[order]


def bands(x, y, n=8):
    step = np.median(np.diff(x))
    width = max(1, int(round(6 / step)))
    y = np.convolve(y, np.ones(width) / width, mode="same")
    span = y.max() - y.min()
    idx, prop = find_peaks(y, prominence=0.08 * span, distance=max(1, int(12 / step)))
    best = idx[np.argsort(prop["prominences"])[::-1][:n]]
    return sorted(int(round(x[i])) for i in best if max(450, x.min() + 15) <= x[i] <= min(4000, x.max() - 15))


out = {}
for mid, cas in CAS.items():
    try:
        head, x, y = parse(fetch(cas))
    except Exception as e:  # no spectrum or format not handled: leave the molecule out
        print(mid, "skipped:", repr(e)[:80])
        continue
    state = head.get("STATE", "state not given").strip()
    out[mid] = {
        "kind": "IR",
        "bands": [{"cm": b} for b in bands(x, y)],
        "conditions": f"Sample state: {state[0].lower() + state[1:]}; strongest absorption maxima picked numerically from the digitized trace ({int(x.min())}–{int(x.max())} cm⁻¹ recorded)",
        "citation": f"NIST Chemistry WebBook, SRD 69 · {head.get('ORIGIN', '').strip().title() or 'origin not given'}",
        "url": f"https://webbook.nist.gov/cgi/cbook.cgi?ID=C{cas}&Type=IR-SPEC&Index=0",
    }
    print(mid, state, [b["cm"] for b in out[mid]["bands"]])
    time.sleep(1)
(ROOT / "src/data/spectra.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
