import React from "react";
import { Button } from "@devin/ds-kit";
import {
  ArrowRight,
  Atom,
  GitBranch,
  ChartNoAxesCombined,
  BookOpen,
} from "lucide-react";
import { resolveCollections } from "./data/collections";
export default function Overview({
  molecules,
  onSelect,
  setTab,
  onCollection,
}) {
  const byId = Object.fromEntries(molecules.map((m) => [m.id, m]));
  const collections = resolveCollections(molecules);
  return (
    <div className="content-page atlas-home">
      <section className="atlas-intro">
        <div>
          <p className="eyebrow">A growing molecular biology workbench</p>
          <h1>Biomolecule atlas</h1>
          <p className="atlas-deck">
            Explore structures. Follow transformations.
            <br />
            Keep the evidence in view.
          </p>
          <p>
            Steroids, sterols, environmental molecules, quinones, dopamine
            metabolites and semiquinone radicals in one library. Each collection connects zoomable molecular
            structures to chemistry, biological context and source-qualified
            measurements.
          </p>
          <div className="button-row">
            <Button
              variant="primary-accent"
              onClick={() => setTab("molecules")}
            >
              <Atom size={16} />
              Open molecular library
            </Button>
            <Button variant="secondary" onClick={() => setTab("chemistry")}>
              <GitBranch size={16} />
              Follow a pathway
            </Button>
          </div>
        </div>
        <button className="atlas-feature" onClick={() => onSelect("chol")}>
          <img src="structures/chol.svg" alt="Cholesterol skeletal structure" />
          <small>ONE SCAFFOLD, MANY BIOLOGICAL ROLES</small>
          <strong>
            Start with cholesterol <ArrowRight size={16} />
          </strong>
          <span>Steroid hormones · membranes · bile acids</span>
        </button>
      </section>
      <section className="panel" style={{margin: "16px 0", padding: "18px"}}>
        <p className="eyebrow">Companion chemical-space library</p>
        <h2><a href="https://thealexkchen.github.io/metabolomics-chemical-library.html">Metabolomics Molecular Library Explorer <ArrowRight size={16} /></a></h2>
        <p>Zoom and compare 685 exact released reference structures, search 6,000 formula-only records, and decode 168 NMR inputs plus OMICmAge and other assay labels. Separate from this atlas’s curated quantum and conformational measurements.</p>
      </section>
      <div className="section-heading">
        <div>
          <h2>Explore a molecular collection</h2>
          <p>
            Collections can overlap. Structure, pathway and biological function
            are separate dimensions.
          </p>
        </div>
        <span className="muted">{molecules.length} curated structures</span>
      </div>
      <div className="collection-grid">
        {collections.map((c) => (
          <section className="panel collection-card" key={c.id}>
            <button
              className="collection-image"
              onClick={() => onSelect(c.featured)}
              aria-label={"Inspect " + byId[c.featured].name}
            >
              <img
                src={"structures/" + c.featured + ".svg"}
                alt={byId[c.featured].name + " structure"}
              />
            </button>
            <small>{c.members.length} compounds</small>
            <h2>{c.title}</h2>
            <p>{c.description}</p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onCollection(c)}
            >
              Explore collection <ArrowRight size={14} />
            </Button>
          </section>
        ))}
      </div>
      <section className="guided-entry">
        <div>
          <p className="eyebrow">Measurements and mechanisms</p>
          <h3>Numbers with their experimental context.</h3>
          <p>
            Inspect measured constants separately from derived quantities and
            sandbox assumptions. Timblin’s work is a focused macrophage case
            study, not a model for every biomolecule.
          </p>
        </div>
        <div className="button-row">
          <Button variant="secondary" onClick={() => setTab("kinetics")}>
            <ChartNoAxesCombined size={15} />
            Kinetic workbench
          </Button>
          <Button variant="secondary" onClick={() => setTab("quantum")}>Explore quantum response →</Button>
          <Button variant="ghost" onClick={() => setTab("evidence")}>
            <BookOpen size={15} />
            Evidence & methods
          </Button>
        </div>
      </section>
      <div className="callout">
        <Atom size={18} />
        <p>
          <strong>Built to grow, with clear limits.</strong> This release covers
          small molecules. Protein structures, nucleic acids, complexes and
          macromolecular dynamics are not yet included. Collections and source
          records can be extended without renaming the atlas.
        </p>
      </div>
    </div>
  );
}
