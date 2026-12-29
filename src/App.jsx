import React, { useState, useMemo, useEffect } from "react";
import { Button, Input, TooltipProvider } from "@devin/ds-kit";
import {
  Atom,
  Search,
  ArrowRight,
  Download,
  ExternalLink,
  GitBranch,
  ChartNoAxesCombined,
  BookOpen,
  Layers,
  Info,
  X,
  Link2,
  Activity,
} from "lucide-react";
import molecules from "./data/catalog";
import { allSources as sources, kineticConstants, redoxPotentials, referenceRows, pairs } from "./data/evidence";
import { scaffoldLinks } from "./data/pathways";
import Compare from "./Compare";
import QuinoneKinetics, { RateTable as QuinoneRateTable } from "./quinone/Kinetics";
import QuinoneChemistry from "./quinone/Chemistry";
import Viewer from "./Viewer";
import ProteinContext from "./Pocket";
import Kinetics, { RateTable, SourceLink } from "./Kinetics";
import Chemistry from "./Chemistry";
import Evidence from "./Evidence";
import Overview from "./Overview";
const QuantumLab = React.lazy(() => import("./QuantumLab"));
import { download } from "./utils";
const tabs = [
  ["overview", "Explore", Layers],
  ["molecules", "Molecular library", Atom],
  ["chemistry", "Reaction maps", GitBranch],
  ["kinetics", "Kinetics", ChartNoAxesCombined],
  ["quantum", "Quantum response", Activity],
  ["evidence", "Evidence & methods", BookOpen],
];
const families = ["All molecules", ...new Set(molecules.map((m) => m.family))];
import { filterMolecules } from "./library";
import PathwayCanvas from "./quinone/PathwayCanvas";
import { reactions, layout, branchInfo } from "./data/reactions";
import { writeParams, parseSelection } from "./urlState";

function Formula({ text }) {
  return (
    <span className="formula">
      {text
        .split(/(\d+)/)
        .map((s, i) => (/^\d+$/.test(s) ? <sub key={i}>{s}</sub> : s))}
    </span>
  );
}
function Related({ molecule, onSelect }) {
  const id = molecule.id;
  const base =
    id.includes("e1") || id === "e1"
      ? "e1"
      : id.includes("e2") || id === "e2"
        ? "e2"
        : null;
  let related = base
    ? [
        base,
        "2oh-" + base,
        "4oh-" + base,
        base + "q23",
        base + "q34",
        "2me-" + base,
        "4me-" + base,
      ].filter((x) => x !== id)
    : id.includes("gen")
      ? ["gen", "cgen", "cgenq"].filter((x) => x !== id)
      : [];
  const linked = [...pairs, ...scaffoldLinks]
    .filter((p) => p.includes(id))
    .flat()
    .filter((x) => x !== id);
  related = [...new Set([...related, ...linked])];
  return related.length ? (
    <section className="related">
      <h3>Follow this scaffold</h3>
      <div>
        {related.map((id) => (
          <Button
            key={id}
            size="sm"
            variant="secondary"
            onClick={() => onSelect(id)}
          >
            {molecules.find((m) => m.id === id)?.short}
            <ArrowRight size={12} />
          </Button>
        ))}
      </div>
    </section>
  ) : null;
}
function Properties({ molecule: m }) {
  return (
    <div className="properties-grid">
      {[
        ["Molar mass", m.mw + " g/mol"],
        ["Computed logP", m.logP ?? "not computed"],
        ...(m.radicalElectrons ? [["Formal charge / unpaired e⁻", "−1 / 1"]] : []),
        ["Polar surface", m.tpsa + " Å²"],
        ["H-bond donors / acceptors", m.hbd + " / " + m.hba],
        ["Ring count", m.rings],
        ["Atoms (including H)", m.atoms.length],
      ].map(([k, v]) => (
        <div key={k}>
          <small>{k}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  );
}
function Provenance({ molecule: m }) {
  return (
    <section className="panel provenance">
      <h3>Structure identity and provenance</h3>
      <dl>
        <dt>Identity</dt>
        <dd>{m.provenance.kind}</dd>
        <dt>Structure source</dt>
        <dd>
          <a href={m.provenance.url} target="_blank" rel="noreferrer">
            PubChem CID {m.provenance.cid || m.provenance.parentCid}{" "}
            {m.provenance.parent ? (m.radicalElectrons ? "(parent quinone)" : "(catechol precursor)") : ""} ↗
          </a>
        </dd>
        {m.provenance.transformation && (
          <>
            <dt>Graph transformation</dt>
            <dd>{m.provenance.transformation}</dd>
          </>
        )}
        <dt>Conformer generation</dt>
        <dd>{m.provenance.geometry}</dd>
        <dt>Stereochemistry</dt>
        <dd>{m.provenance.stereochemistry}</dd>
        <dt>Retrieved</dt>
        <dd>{m.provenance.retrieved}</dd>
        <dt>Isomeric SMILES</dt>
        <dd>
          <code>{m.smiles}</code>
        </dd>
        <dt>InChIKey</dt>
        <dd>
          <code>{m.inchiKey}</code>
        </dd>
      </dl>
      <p>
        Formula, average molar mass, H-bond counts, ring count, Crippen logP and
        topological polar surface area are calculated with RDKit from this
        graph. LogP is an estimate, not measured logD at physiological pH.
      </p>
    </section>
  );
}
function MoleculeDetails({ molecule: m, onSelect, setTab }) {
  const [section, setSection] = useState("overview");
  return (
    <div className="details-area">
      <div className="tab-strip">
        <button
          className={section === "overview" ? "active" : ""}
          onClick={() => setSection("overview")}
        >
          Chemistry & properties
        </button>
        <button
          className={section === "rates" ? "active" : ""}
          onClick={() => setSection("rates")}
        >
          {m.atlas === "quinone" ? "Reference values" : "Kinetic evidence"}
        </button>
        <button
          className={section === "source" ? "active" : ""}
          onClick={() => setSection("source")}
        >
          Structure provenance
        </button>
      </div>
      {section === "overview" ? (
        <>
          <Properties molecule={m} />
          <Related molecule={m} onSelect={onSelect} />
          <div className="detail-actions">
            <Button variant="ghost" onClick={() => setTab("chemistry")}>
              Open reaction maps <ArrowRight size={14} />
            </Button>
            <Button variant="ghost" onClick={() => setTab("kinetics")}>
              Open kinetics workbench <ArrowRight size={14} />
            </Button>
          </div>
        </>
      ) : section === "rates" ? (
        m.atlas === "quinone" ? <QuinoneRateTable molecule={m} /> : <RateTable molecule={m} />
      ) : (
        <Provenance molecule={m} />
      )}
    </div>
  );
}
function CompareTable({ a, b }) {
  return (
    <section className="panel">
      <h3>Side-by-side chemistry</h3>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Property</th>
              <th>{a.short}</th>
              <th>{b.short}</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Formula", a.formula, b.formula],
              ["Molar mass (g/mol)", a.mw, b.mw],
              ["Computed logP", a.logP ?? "—", b.logP ?? "—"],
              ["TPSA (Å²)", a.tpsa, b.tpsa],
              [
                "H-bond donors / acceptors",
                a.hbd + " / " + a.hba,
                b.hbd + " / " + b.hba,
              ],
              ["Structural feature", a.feature, b.feature],
              ["Biological context", a.context, b.context],
            ].map(([k, v, w]) => (
              <tr key={k}>
                <th>{k}</th>
                <td>{v}</td>
                <td>{w}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>Computed descriptors do not determine reactivity, endocrine potency or safety.</p>
    </section>
  );
}
export default function App() {
  const query = new URLSearchParams(window.location.search);
  const [tab, setTab] = useState(
      tabs.some(([id]) => id === query.get("tab"))
        ? query.get("tab")
        : "overview",
    ),
    [selected, setSelected] = useState(
      molecules.some((m) => m.id === query.get("molecule"))
        ? query.get("molecule")
        : "chol",
    ),
    [search, setSearch] = useState(""),
    [family, setFamily] = useState("All molecules"),
    [collection, setCollection] = useState(null),
    [compare, setCompare] = useState(molecules.some((m) => m.id === query.get("compare"))),
    [compareId, setCompareId] = useState(molecules.some((m) => m.id === query.get("compare")) ? query.get("compare") : "4oh-e1"),
    [pathSel, setPathSel] = useState(() => {
      const sel = parseSelection(query.get("path"));
      return sel && (sel.type === "reaction" ? reactions.some((r) => r.id === sel.id) : layout[sel.id]) ? sel : null;
    }),
    [pathView, setPathView] = useState({
      hidden: (query.get("hide") || "").split(",").filter((b) => branchInfo[b]),
      trace: layout[query.get("trace")] ? query.get("trace") : null,
    }),
    [copied, setCopied] = useState(false),
    [fromMap, setFromMap] = useState(false),
    [workspace, setWorkspace] = useState(
      query.get("workspace") === "redox" ? "redox" : "steroids",
    );
  const m = molecules.find((x) => x.id === selected),
    comparison = molecules.find((x) => x.id === compareId),
    filtered = useMemo(
      () =>
        filterMolecules(
          collection
            ? molecules.filter((m) => collection.members.includes(m.id))
            : molecules,
          search,
          family,
        ),
      [search, family, collection],
    );
  useEffect(() => {
    if (selected === compareId)
      setCompareId(selected === "e2" ? "4oh-e1" : "e2");
  }, [selected, compareId]);
  // mode and surface belong to one molecule: clear them before the next viewer mounts and reads the URL.
  const pick = (id) => {
    if (id !== selected) writeParams({ mode: null, freq: null, surface: null });
    setSelected(id);
  };
  const onSelect = (id, viaMap = false) => {
    const target = molecules.find((m) => m.id === id);
    if (!target) return;
    // Drop only the filters that would hide the target from the list.
    if (collection && !collection.members.includes(id)) setCollection(null);
    if (family !== "All molecules" && target.family !== family)
      setFamily("All molecules");
    if (!filterMolecules([target], search, "All molecules").length)
      setSearch("");
    pick(id);
    setFromMap(viaMap === true);
    setTab("molecules");
  };
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    writeParams({ tab, molecule: selected, workspace });
    document.title =
      (tab === "molecules" ? m.name : tabs.find(([id]) => id === tab)[1]) +
      " · Biomolecule atlas";
  }, [tab, selected, workspace]);
  useEffect(() => {
    writeParams({
      compare: tab === "molecules" && compare ? compareId : null,
      path: tab === "chemistry" && pathSel ? `${pathSel.type}:${pathSel.id}` : null,
      hide: tab === "chemistry" ? pathView.hidden.join(",") : null,
      trace: tab === "chemistry" ? pathView.trace : null,
      ...(tab === "molecules" && !compare ? {} : { mode: null, freq: null, surface: null }),
      ...(tab === "kinetics" && workspace === "redox" ? {} : { cond: null, chart: null, view: null }),
    });
  }, [tab, compare, compareId, pathSel, pathView, workspace]);
  const copyLink = () =>
    navigator.clipboard?.writeText(window.location.href).then(
      () => (setCopied(true), setTimeout(() => setCopied(false), 1800)),
      () => window.prompt("Copy this link", window.location.href),
    ) ?? window.prompt("Copy this link", window.location.href);
  const map = (focus) => (
    <PathwayCanvas
      molecules={molecules}
      selection={pathSel}
      setSelection={setPathSel}
      onOpen={(id) => onSelect(id, true)}
      focus={pathSel || pathView.trace ? "all" : focus}
      initial={pathView}
      onState={setPathView}
    />
  );
  return (
    <TooltipProvider>
      <header className="app-header">
        <a href="?tab=overview" className="brand">
          <span className="brand-icon">
            <Atom size={25} />
          </span>
          <div>
            <strong>Biomolecule atlas</strong>
            <span>Structures · chemistry · biological context</span>
          </div>
        </a>
        <div className="header-meta">
          <span>{molecules.length} structures</span>
          <span>{kineticConstants.length} kinetic records</span>
        </div>
        <Button variant="secondary" size="sm" onClick={copyLink} aria-live="polite">
          <Link2 size={15} />
          <span>{copied ? "Link copied" : "Copy link to this view"}</span>
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            download(
              "biomolecule-atlas-data.json",
              JSON.stringify(
                { version: 3, molecules, kineticConstants, redoxKinetics: referenceRows, redoxPotentials, reactions, sources },
                null,
                2,
              ),
              "application/json",
            )
          }
        >
          <Download size={15} />
          <span>Export data</span>
        </Button>
      </header>
      <nav className="main-nav" aria-label="Explorer sections">
        {tabs.map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={tab === id ? "active" : ""}
            aria-current={tab === id ? "page" : undefined}
          >
            <Icon size={17} />
            {label}
          </button>
        ))}
        <a href="library/plant-metabolites.html" style={{display:"inline-flex",alignItems:"center",gap:6,padding:"10px 12px",fontWeight:650,color:"inherit",textDecoration:"none"}}><GitBranch size={17}/>Plant chemical evolution ↗</a>
        <span>STRUCTURE → REACTIVITY → BIOLOGY</span>
      </nav>
      {tab === "overview" ? (
        <main>
          <Overview
            molecules={molecules}
            onSelect={onSelect}
            setTab={setTab}
            onCollection={(c) => {
              setCollection(c);
              if (!c.members.includes(selected)) pick(c.featured);
              setSearch("");
              setFamily("All molecules");
              setTab("molecules");
            }}
          />
        </main>
      ) : tab === "molecules" ? (
        <main className="molecule-workspace">
          <aside className="library">
            <div className="library-heading">
              <h2>{collection?.title || "Compound library"}</h2>
              <span>{molecules.length}</span>
            </div>
            <div className="search-field">
              <Search size={16} />
              <Input
                placeholder="Search name, formula, CID…"
                aria-label="Search compounds"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button onClick={() => setSearch("")} aria-label="Clear search">
                  <X size={15} />
                </button>
              )}
            </div>
            <label className="field library-filter">
              Chemical family
              <select
                aria-label="Chemical family"
                value={family}
                onChange={(e) => setFamily(e.target.value)}
              >
                {families.map((f) => (
                  <option key={f} value={f}>
                    {f}
                    {f !== "All molecules"
                      ? " (" +
                        molecules.filter((m) => m.family === f).length +
                        ")"
                      : ""}
                  </option>
                ))}
              </select>
            </label>
            {collection && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCollection(null)}
              >
                Show all collections <X size={12} />
              </Button>
            )}
            <div className="results-count">
              {filtered.length} compounds <span>local structures</span>
            </div>
            <div className="compound-list">
              {filtered.map((x) => (
                <button
                  key={x.id}
                  onClick={() => pick(x.id)}
                  className={
                    "compound " + (selected === x.id ? "selected" : "")
                  }
                  aria-pressed={selected === x.id}
                >
                  <img src={`structures/${x.id}.svg`} alt="" loading="lazy" />
                  <span>
                    <strong>{x.name}</strong>
                    <small>
                      {x.short} · {x.subclass}
                    </small>
                  </span>
                  {selected === x.id && <span className="selected-dot" />}
                </button>
              ))}
              {!filtered.length && (
                <div className="no-results">
                  <Search size={22} />
                  <h3>No matching compounds</h3>
                  <p>Try a name, molecular formula or another family.</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSearch("");
                      setFamily("All molecules");
                      setCollection(null);
                    }}
                  >
                    Clear filters
                  </Button>
                </div>
              )}
            </div>
            <div className="library-bottom">
              <BookOpen size={15} />
              <span>Curated evidence, not a safety ranking.</span>
            </div>
          </aside>
          <div className="molecule-content">
            {fromMap && (
              <Button
                className="back-to-map"
                size="sm"
                variant="secondary"
                onClick={() => {
                  setTab("chemistry");
                  setTimeout(
                    () =>
                      document
                        .querySelector(".path-workspace")
                        ?.scrollIntoView?.({ block: "start" }),
                    0,
                  );
                }}
              >
                ← Back to pathway map
              </Button>
            )}
            <div className="molecule-heading">
              <div>
                <p className="eyebrow">
                  {m.family} / {m.subclass}
                </p>
                <h1>{m.name}</h1>
                <div className="molecule-subtitle">
                  <Formula text={m.formula} />
                  <span>{m.mw} g/mol</span>
                  <span>{m.short}</span>
                </div>
              </div>
              <div className="button-row">
                <Button
                  variant={compare ? "primary-accent" : "secondary"}
                  size="sm"
                  onClick={() => setCompare(!compare)}
                >
                  <Layers size={15} />
                  {compare ? "Exit comparison" : "Compare"}
                </Button>
                <a
                  className="button-link"
                  href={`${m.quantum ? (m.quantum.solvent ? "dft/water" : "radicals") : "structures"}/${m.id}.sdf`}
                  download
                >
                  <Download size={15} />
                  SDF
                </a>
              </div>
            </div>
            {compare ? (
              <>
                <div className="compare-heading">
                  <span>
                    Linked viewers · matched scaffolds are superimposed where a
                    mapping exists
                  </span>
                  <label>
                    Compare with
                    <select
                      aria-label="Comparison compound"
                      value={compareId}
                      onChange={(e) => setCompareId(e.target.value)}
                    >
                      {molecules
                        .filter((x) => x.id !== selected)
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.name}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
                <Compare key={m.id + comparison.id} left={m} right={comparison} />
                <CompareTable a={m} b={comparison} />
              </>
            ) : (
              <div className="structure-layout">
                <Viewer key={m.id} molecule={m} />
                <ProteinContext key={"p" + m.id} molecule={m} />
                <aside className="chemistry-card">
                  <p className="eyebrow">Molecular context</p>
                  <h2>What changes the chemistry?</h2>
                  <p className="feature-text">{m.feature}.</p>
                  <div className="rule" />
                  <h3>Biological context</h3>
                  <p>{m.context}</p>
                  {m.sources.length > 0 && (
                    <div className="inline-sources">
                      {m.sources.map((id) => (
                        <SourceLink key={id} id={id} />
                      ))}
                    </div>
                  )}
                  <div className="rule" />
                  <h3>
                    {Boolean(m.provenance.parent)
                      ? "Reactive intermediate"
                      : "Identity, not a binding pose"}
                  </h3>
                  <p>
                    {Boolean(m.provenance.parent)
                      ? m.radicalElectrons ? "This radical graph is derived from its parent quinone by adding one electron. The displayed geometry does not establish its lifetime in a cell." : "This quinone graph is derived from its identified catechol precursor. The displayed conformer does not establish its lifetime in a cell."
                      : "Coordinates are computed from a stereochemically specified molecular graph. No receptor, membrane or solvent is modeled."}
                  </p>
                  <a
                    href={m.provenance.url}
                    target="_blank"
                    rel="noreferrer"
                    className="external-identity"
                  >
                    {m.provenance.cid
                      ? "PubChem record"
                      : "Catechol precursor record"}
                    <ExternalLink size={13} />
                  </a>
                </aside>
              </div>
            )}
            <MoleculeDetails
              molecule={m}
              onSelect={onSelect}
              setTab={(t) => {
                setWorkspace(m.atlas === "quinone" ? "redox" : "steroids");
                setTab(t);
              }}
            />
            <section className="guided-entry">
              <div>
                <p className="eyebrow">
                  Connect structure, chemistry and biological context
                </p>
                <h3>One molecular change can open a different pathway.</h3>
                <p>
                  Explore steroidogenesis, redox chemistry and experimental
                  evidence. Shared scaffolds do not imply shared biological
                  effects.
                </p>
              </div>
              <div className="button-row">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setTab("chemistry");
                  }}
                >
                  Open reaction pathways
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setTab("evidence")}
                >
                  Read the evidence <ArrowRight size={14} />
                </Button>
              </div>
            </section>
          </div>
        </main>
      ) : tab === "quantum" ? (
        <main><React.Suspense fallback={<p className="panel">Loading matched quantum results…</p>}><QuantumLab onSelect={onSelect}/></React.Suspense></main>
      ) : (
        <main>
          {tab !== "evidence" && (
            <div className="workspace-switch" role="group" aria-label="Chemistry area">
              {[
                ["steroids", "Steroids & estrogens"],
                ["redox", "Quinones, dopamine & radicals"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  className={workspace === id ? "active" : ""}
                  aria-pressed={workspace === id}
                  onClick={() => setWorkspace(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {tab === "kinetics" ? (
            workspace === "redox" ? (
              <QuinoneKinetics onSelect={onSelect} />
            ) : (
              <Kinetics onSelect={onSelect} />
            )
          ) : tab === "chemistry" ? (
            workspace === "redox" ? (
              <QuinoneChemistry molecules={molecules} onSelect={onSelect} map={map("redox")} />
            ) : (
              <>
                <section className="panel">
                  <h2>Cross-domain pathway map</h2>
                  <p>
                    One map from cholesterol through steroid hormones, estrogens, catechol estrogens and their
                    quinones, continuing below into dopamine, quinone and semiquinone chemistry. Drag to pan, scroll
                    or pinch to zoom; select a molecule for its structure or an arrow for that reaction's evidence,
                    conditions and rate constant.
                  </p>
                  {map("steroids")}
                  <div className="callout warning">
                    <Info size={19} />
                    <p>
                      Arrows are formal chemistry and enzyme assignments from the cited sources, not measured flux in
                      any tissue. The macrophage findings of Timblin et al. are drawn only for the tested
                      hydroxyestrogen and are not extended to other quinones, cell types or organisms.
                    </p>
                  </div>
                </section>
                <Chemistry molecules={molecules} onSelect={onSelect} />
              </>
            )
          ) : (
            <Evidence onSelect={onSelect} />
          )}
        </main>
      )}
      <footer>
        <a href="library/">Molecule catalog &amp; methods (text)</a>
        <a href="library/plant-metabolites.html">Plant chemical evolution</a>
        <span>
          Research & education · not medical advice · curated, non-exhaustive
          chemistry
        </span>
        <a
          href="https://app.devin.ai/sessions/66860dd592d6434f8a30edc07fa3612b"
          target="_blank"
          rel="noreferrer"
        >
          Request changes ↗
        </a>
      </footer>
    </TooltipProvider>
  );
}
