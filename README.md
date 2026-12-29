# Biomolecule atlas

An extensible molecular chemistry explorer organized into collections: steroid hormones, sterols and related biomolecules, redox intermediates, and environmental/plant molecules. The current release covers small molecules, not proteins, nucleic acids or complexes. The biological narrative is grounded in Greg A. Timblin and colleagues’ macrophage mitohormesis research; the numerical model is deliberately not a fitted macrophage model.

## Run

Requires Node.js 20 or newer. Precomputed structures are included; Python is not needed to use or build the app.

```sh
npm ci
npm run dev
```

The development server uses port 5173. To serve the production build:

```sh
npm run build
npm start
```

The production preview uses port 4173. The `dist/` directory can also be served by any static web host. No API keys, backend, remote structure requests or service workers are required at runtime. Source links open external research pages. Live interactive 3D requires WebGL; the app also provides 2D structures and SDF downloads.

## Explore

- **Molecule library:** 100 compounds (53 steroid, sterol, estrogen and exposure records plus the 57-record quinone, dopamine and semiquinone library; 10 shared ids keep one record), searchable by name, abbreviation, formula and PubChem CID; family filters and side-by-side comparison.
- **3D structures:** rotate by dragging, zoom by scrolling/pinching or using the buttons, switch representations, show hydrogens or atom labels, highlight functional groups, and select two atoms to measure their computed distance.
- **Reaction maps:** estrogen hydroxylation, quinone formation, reduction, methylation, conjugation and adduction; steroidogenesis and related scaffold pathways.
- **Kinetics:** 18 source-qualified records—quinone half-lives and derived disappearance rates, COMT Km/Vmax, and CYP17A1 Km/kcat. Adjustable quinone-fate and COMT assay visualizations, CSV export and parameter export.
- **Timblin & evidence:** primary findings, competing interpretations, experimental boundaries and a linked source library.

State links use `?tab=molecules&molecule=e2`; the default landing tab is `overview`, followed by `chemistry`, `kinetics` and `evidence`.

## Data provenance

PubChem isomeric SMILES identify the parent compounds. RDKit ETKDGv3 generates six conformers using a fixed seed; the lowest-energy converged MMFF94s conformer is exported. These are computed geometries, not experimental structures, binding poses, quantum-chemical calculations or conformational ensembles. Generated atom indices are not steroid carbon numbering. Aromatic bonds use single sticks in 3D; explicit bond orders and stereochemistry are available in 2D/SDF.

The five ortho-quinone graphs are derived from the source-identified catechol precursors by an explicit oxidation transformation. Their PubChem links identify the **precursor**, not an experimentally isolated quinone geometry. Neutral forms and stereochemistry-specific identities are documented per molecule. Commercial nonylphenol mixtures are represented only by the explicitly identified linear isomer.

Source-qualified kinetic values live in `src/data/evidence.js`; molecule records live in `src/data/molecules.json`. Each rate record includes units, assay context, interpretation and a source URL. Reported uncertainties are retained where available. COMT table values have no uncertainty in the source table. CYP17A1 values are wild-type assay values, not those of the structural A105L mutant. Missing substrate-specific constants are not filled from another molecule.

### Regenerate and validate structures

Python 3.11+ and the pinned dependencies are required only for this optional step:

```sh
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/build_structures.py --extended
npm run validate:structures
```

Regeneration calls the public PubChem PUG REST API and caches identity records under ignored `research/pubchem/`. Network access is needed on the first run. Omitting `--extended` intentionally produces only the initial 34-compound estrogen/xenoestrogen library; the shipped app and tests expect the full 53-compound core library (`src/data/molecules.core.json`).

The validator checks formula, molecular weight, InChIKey, SDF graph, finite coordinates, bond lengths, SVG presence, functional groups, and independently assigns stereochemistry from the 3D coordinates to compare with the source molecular graph. These checks do not constitute experimental verification of geometry or biological activity.

## Kinetic model

The reduced system conserves equivalents of one quinone/catechol scaffold across six pools: quinone, catechol, methylated pool, GSH adduct, other adduct, and other products. A constant transition matrix is integrated by uniformization with scaling/squaring. GSH and other nucleophile concentrations are fixed reservoirs; bimolecular constants use molar concentrations and seconds.

Only the quinone disappearance half-life is anchored to an experiment in that sandbox. All optional reduction, reoxidation, methylation and nucleophile-capture constants are explicitly **assumed**. COMT measurements are a separate enzyme-assay view and are not silently used as first-order rates in the quinone model. CYP17A1 records are reference data, not a calibrated steroid-network simulation.

Not modeled: explicit radicals/ROS, cofactor depletion, transport, DNA repair, receptor binding, gene regulation, cell populations, human exposure or disease risk. A decrease in free quinone is **not** synonymous with detoxification. The half-life band only varies the reported half-life; it is not a model confidence interval.

## Normal modes

Each molecule page has a **Normal modes** panel: all 3N−6 vibrations with wavenumber (cm⁻¹), frequency (THz) and period (fs), a clickable stick spectrum, and an animation of the selected mode.

The modes come from `scripts/build_modes.py`: a finite-difference Hessian of the MMFF94s force field at the shipped conformer, mass-weighted, with translations and rotations projected out. They are classical harmonic estimates for an isolated molecule. They are not measured IR or Raman bands, not quantum-chemical frequencies, and carry no intensities; expect errors of tens to hundreds of cm⁻¹. The animation is slowed about 10¹³-fold with exaggerated amplitude.

Very soft torsions whose curvature falls below the finite-difference resolution (under 20 cm⁻¹ and not positive) are omitted and counted as unresolved in the mode file; this affects only long flexible chains.

**Sound.** The panel can play the selected mode as a tone, step through all modes in sequence, or play every mode together as one chord. Each wavenumber is multiplied by the same factor (1 cm⁻¹ → 0.5 Hz, about 36 octaves down), so the pitch intervals are the molecule's computed frequency ratios. Loudness is uniform and does not represent IR or Raman intensity; modes below about 60 cm⁻¹ fall under the audible range.

Regenerate with `.venv/bin/python scripts/build_modes.py` after rebuilding structures.

## Validation

```sh
npm test
npm run validate:structures
npm run build
```

Tests cover measured half-life recovery, analytic branching ratios, nonnegative trajectories, mass conservation across extreme supported inputs, sampling-interval independence, unit conversions, input rejection, source/data consistency, asset presence, library filtering, and server-side rendering of every section and molecule detail view. These are shell-run numerical/data checks, not a full browser end-to-end suite.

## Principal sources

- Timblin et al. (2021), _Mitohormesis reprogrammes macrophage metabolism to enforce tolerance_. https://doi.org/10.1038/s42255-021-00392-w
- Iverson et al. (1996), estrone quinone/GSH chemistry. https://doi.org/10.1021/tx950178c
- Zhang et al. (2009), genistein and estrone quinone chemistry. https://doi.org/10.1021/ja806478b
- Bai & Zhu (2009), recombinant human COMT kinetics, Table 2. https://pmc.ncbi.nlm.nih.gov/articles/PMC4417470/
- Petrunak et al. (2014), CYP17A1 kinetics, Table 2. https://doi.org/10.1074/jbc.M114.610998
- Miller & Auchus (2011), human steroidogenesis. https://pmc.ncbi.nlm.nih.gov/articles/PMC3365799/
- Bolton & Thatcher (2008), estrogen quinone mechanisms. https://doi.org/10.1021/tx700191p
- Gaikwad et al. (2007), NQO1-catalyzed reduction. https://pmc.ncbi.nlm.nih.gov/articles/PMC2064005/
- Chandrasena et al. (2008), limitations of NQO1/GST detoxification assumptions. https://doi.org/10.1021/tx8000797

This is a curated, non-exhaustive research and educational tool—not medical advice, a safe-dose calculator, or a claim that all compounds reproduce Timblin’s macrophage results.

## GitHub hosting

The app is a self-contained repository, including the UI package under `vendor/` and all precomputed chemical structures. Upload/push this directory as its own GitHub repository; no Devin services are needed to build or host it elsewhere.

- `Checks` runs the automated tests, structure validation and build on pushes and pull requests.
- To publish on GitHub Pages, choose **Settings → Pages → Source → GitHub Actions**, then run **Actions → Deploy GitHub Pages → Run workflow** on the default branch. Deployment is manual so pushing source does not silently publish a website. To redeploy automatically on every push to `main`, also add the repository variable `PAGES_ENABLED` = `true` (Settings → Secrets and variables → Actions → Variables); without it, pushes skip the deployment.

## Shared data contract

`shared/chem-schema.js` is kept byte-identical in Biomolecule atlas and Quinone atlas and pinned by SHA-256 in `shared/chem-schema.sha256`; `npm test` validates every molecule, source, reference constant and reaction record against it. See `shared/README.md`.

- The relative Vite base supports both a domain root and a repository subpath. Query-string navigation needs no server rewrite.
- GitHub Pages from a private repository requires an eligible GitHub plan. A private source repository does not automatically make a Pages website private; review the site's visibility before enabling it.

The Devin-hosted version is separate from GitHub Pages. It wakes this managing session on visits; archiving or ending the session takes that hosted version offline.

## Extending the atlas

Add small-molecule identities in `scripts/catalog.py`, regenerate structures with `--extended`, and register related collections in `src/data/collections.js`. Keep each measured parameter tied to its own source, substrate and conditions. Update structural/data validation when expanding the catalog. Protein/nucleic-acid support should add a separate structure schema and viewer adapter rather than pretending that an RDKit small-molecule conformer represents a macromolecular complex.

## Combined redox workspace

Quinone atlas is folded into this app. `src/data/catalog.js` merges `molecules.core.json` and `molecules.quinone.json` (core records win for the 10 shared ids; source lists are unioned) and applies accepted open-shell DFT results from `radicals.json`. Redox UI lives in `src/quinone/` (pathway canvas, reaction evidence, condition explorer) with its records in `src/data/evidence.quinone.js`, `reactions.js` and `pathways.js`; its build scripts are in `scripts/quinone/`. **Reaction maps** and **Kinetics** have a switch between the steroid/estrogen and the quinone/dopamine/radical workspaces.

## Cross-domain pathway map

`src/data/reactions.steroid.js` adds steroidogenesis and estrogen oxidation arrows to the same
canvas as the dopamine and quinone arrows (`src/data/reactions.js`). Every arrow has its own
source, conditions, limits and an explicit rate state. Constants are attached only to the compound
they were measured for: the estrone-quinone half-lives are not shown on estradiol quinones, and the
macrophage cysteine-profiling arrow (Timblin et al.) is drawn only from 4-hydroxyestrone.

## Shareable links and exports

The query string holds the view: `tab`, `molecule`, `workspace`, `compare`, `mode` (normal mode
number), `freq` (`dft` when the DFT frequency source is selected), `surface` (`spin` or `somo`), `path` (`node:<id>` or `reaction:<id>`), `trace`, `hide`
(pathway branches) `cond` (condition-explorer inputs that differ from the defaults) `chart` (its sensitivity range and species shown) and `view` (the redox kinetics sub-view).
"Copy link to this view" copies it. The molecule page exports the 3D view (PNG), the mode table
(JSON) and the whole-molecule chord (WAV); the condition explorer exports its run as CSV.

## Quantum results (`public/dft/`)

`scripts/quantum/dft_queue.py <kind> [id ...]` runs PBE0/def2-SVPD with density fitting on a GPU
(gpu4pyscf, PySCF, geomeTRIC, scikit-image) and writes `public/dft/<kind>/<id>.json`:

| kind | what it is |
|---|---|
| `density` | spin-density and SOMO isosurface meshes at the accepted gas-phase radical geometry |
| `water` | radical anion re-optimized in IEF-PCM water, with harmonic modes |
| `neutral` | O-protonated neutral semiquinone (one tautomer) in IEF-PCM water |
| `closed` | closed-shell gas-phase optimization and harmonic modes |

A result is accepted only if the SCF converged, there is no imaginary mode, the mode count is
3N−6 and, for radicals, the wavefunction is stable with ⟨S²⟩ within 0.05 of 0.75. Rejected results
are kept on disk and shown as "not accepted". Run `npm run index:dft` after adding results; it
rebuilds `src/data/dft.json`, which the tests check against the files. Implicit solvent is a
continuum, not explicit water; none of these numbers is a pKa or a measured spectrum.

## Measured IR bands and protein context

- `scripts/build_spectra.py` stores the strongest absorption maxima of NIST Chemistry WebBook IR
  spectra in `src/data/spectra.json` (band positions, sample state and link only; the spectra are
  not redistributed). They are drawn under the computed modes and never assigned to them.
- `scripts/build_proteins.py` extracts, from listed PDB entries, the deposited ligand and the
  residues within 4.5 Å into `src/data/proteins.json`. An entry is used only if the ligand's
  heavy atoms match the atlas molecule. Nothing is docked or scored.

## Add a molecule from a PubChem CID

```bash
npm run add:molecule -- --cid 5280343 --id quercetin --family Flavonoids --dry-run
npm run add:molecule -- --cid 5280343 --id quercetin --family Flavonoids
npm test && npm run validate:structures
```

The command checks formula and InChIKey against PubChem, rejects salts, ions, radicals and
unspecified stereocentres, builds the conformer, 2D drawing and normal modes, and appends the
record to `src/data/molecules.added.json`. It attaches no biology: add context, sources, rate
constants and pathway arrows by hand, each with a citation.

## Quantum response atlas

The [Quantum response tab](https://inquilinekea.github.io/biomolecule-atlas/?tab=quantum) compares eight same-scaffold quinone/semiquinone families across 32 archived state slots: neutral quinone in gas, radical anion in gas, radical anion in IEF-PCM water and one O-protonated neutral radical in IEF-PCM water. Thirty accepted minima are available; DOPAC gas and duroquinone radical PCM water were rejected and cannot be used as numeric comparison states.

- Cross-scaffold comparison: isolated-molecule electronic affinity E(Q) − E(SQ⁻), relaxed PCM-minus-gas electronic total-energy change, aligned heavy-atom RMSD, and summed absolute common-nucleus Mulliken spin shifts. Aqueous literature reduction potentials are separately labeled, never converted from gas electronic energies.
- State-by-state 3D-coordinate projections use a shared proper Kabsch alignment on the heavy nuclei, preserving atom indices. Rotate both panes together, inspect atom displacements and bond-length changes, color signed spin, and overlay the other minimum.
- The full mode-overlap matrix computes squared mass-weighted Cartesian cosine after rotation using archived harmonic eigenvectors. Unequal atom-count pairs project onto the common nuclei; they do not define an orthogonal transformation between full bases. Inspect the highest-overlap partner and animate the selected displacements with phase matched for display. The animation is not a time-resolved simulation.
- Export the energy/geometry summary, mapped atom data, full mode matrix, or source JSON. View state identity is shareable via `qdft`, `qa`, `qb` parameters.

Regenerate the derived index using NumPy:
```sh
python3 scripts/quantum/build_response_atlas.py
npm test
```
The generator verifies atom order against the original radical construction, and the tests verify source SHA-256, state acceptance, proper rotations, matched energy arithmetic, and overlap bounds and reversal symmetry. No new DFT calculations, solvent free energies, pKa, reaction barriers, toxicity or kinetic predictions are claimed by this module.

### Bond-coordinate vibrational fingerprints

The quantum workbench now projects each common bond-length gradient onto all archived harmonic modes in a mass-weighted coordinate basis, displaying normalized geometric bond participation, weighted frequencies, length changes and effective mode counts. A frequency-band subspace analysis orthogonalizes projected common-nucleus modes and computes projector overlap, separating degenerate mixtures and different ranks from single-mode pair comparisons. Actual 542 accepted-state bond spectra have raw projection sums between 0.99800 and 1.00185. No IR or Raman intensities, reaction barriers or rate constants are implied. Failed state pairs are unavailable. Static companion: `node scripts/quantum/build_vibration_guide.mjs`.

## Plant chemical evolution

[Interactive plant phylogeny and specialized-metabolite catalog](https://inquilinekea.github.io/biomolecule-atlas/library/plant-metabolites.html). The page opens on a turning family tree of 85 plants and lineages. Every one of the 6,789 taxon-compound records in `plant-compound-occurrences.json` is a dot on it, and the 38 hand-checked records sit on top as a separate layer marked with diamonds. A white line at the tip of a petal means that list stopped at its collection limit (105 or 150 per species), so petal length is never read as richness; an open circle means no list has been collected yet.

`node scripts/plants/build_tree.mjs` rebuilds `plant-tree.json` from the occurrence, polyphenol and curated files, and fails if a species has no place on the tree. Broad chemical groups come from `scripts/plants/sort_by_name.mjs`, which reads names only and leaves a quarter of the molecules unsorted rather than guess. Branching follows APG IV and PPG I. The four plant pages share one bar (`plant-trip.js`) that carries the chosen plant from page to page in the address.

The selected evidence panel contains 19 lineage examples, 17 family categories, 38 occurrence/pathway records and 12 PubChem reference identity depictions. It is an independent source-linked visual notebook and does not add simulated 3D conformers to the core molecular library. Counts indicate curation coverage only; absence of a cell is not chemical absence. The complete machine-readable panel is `public/library/plant-metabolites.json`.
