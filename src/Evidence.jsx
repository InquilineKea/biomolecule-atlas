import React from "react";
import { Button } from "@devin/ds-kit";
import { ArrowRight, BookOpen, Info } from "lucide-react";
import { findings, allSources as sources } from "./data/evidence";
import { SourceLink } from "./Kinetics";
export default function Evidence({ onSelect }) {
  return (
    <div className="content-page evidence-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Sources, methods and interpretation</p>
          <h1>Evidence & methods</h1>
          <p>
            Current coverage: steroid biochemistry, redox chemistry and a
            focused Timblin macrophage case study. Evidence is not transferred
            across unrelated molecular families.
          </p>
        </div>
        <BookOpen className="muted" size={32} />
      </div>
      <section className="paper-hero">
        <small>PRIMARY STUDY · NATURE METABOLISM · 2021</small>
        <h2>
          Mitohormesis reprogrammes macrophage metabolism to enforce tolerance
        </h2>
        <p>
          Greg A. Timblin and colleagues. Studied in macrophage cultures and
          mouse models; not a complete kinetic reconstruction and not clinical
          dosing evidence.
        </p>
        <SourceLink id="timblin" />
      </section>
      <div className="mechanism-strip">
        {[
          "Hydroxyestrogen redox / electrophile chemistry",
          "Mitochondrial stress and adaptation",
          "Less oxidative metabolism / acetyl-CoA support",
          "Less histone acetylation and inflammatory transcription",
        ].map((x, i) => (
          <React.Fragment key={x}>
            <div>
              <small>0{i + 1}</small>
              <span>{x}</span>
            </div>
            {i < 3 && <ArrowRight size={18} />}
          </React.Fragment>
        ))}
      </div>
      <div className="findings-grid">
        {findings.map((f, i) => (
          <section className="panel" key={f.title}>
            <div className="finding-number">
              0{i + 1}
              <span>{f.tag}</span>
            </div>
            <h2>{f.title}</h2>
            <p>{f.text}</p>
            <small className="muted">{f.location}</small>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSelect(f.molecule)}
            >
              Explore related chemistry <ArrowRight size={14} />
            </Button>
          </section>
        ))}
      </div>
      <div className="callout warning">
        <Info size={19} />
        <p>
          <strong>Keep the benefit–hazard distinction visible.</strong> The same
          electrophilic chemistry that changes inflammatory signaling can form
          DNA and protein adducts. A shorter quinone lifetime, a natural origin,
          or NRF2 induction does not establish safety.
        </p>
      </div>
      <section className="panel">
        <h2>What this explorer does—and does not—model</h2>
        <div className="scope-grid">
          <div>
            <h3>Included</h3>
            <p>
              Stereochemically specified molecular graphs, generated 3D
              conformers, 2D diagrams, estrogen redox / conjugation pathways,
              source-qualified chemical and enzyme kinetics, and a reduced
              scaffold-conserving competition model.
            </p>
          </div>
          <div>
            <h3>Deliberately not inferred</h3>
            <p>
              Human safe doses, cancer incidence, receptor potency rankings
              across incompatible assays, unmeasured rate constants,
              compound-specific macrophage outcomes, quantum energies, solvent
              dynamics and binding poses.
            </p>
          </div>
          <div>
            <h3>Structure boundaries</h3>
            <p>
              One computed conformer per molecule—not a conformational ensemble
              or experiment. Neutral forms are used where specified;
              pH-dependent protonation, tautomers and reactive radical
              intermediates are not exhaustively enumerated. Atom indices are
              not steroid carbon numbering.
            </p>
          </div>
          <div>
            <h3>Coverage boundaries</h3>
            <p>
              A curated starting library, not “all” estrogen or steroid
              chemistry. Missing experimental constants and unmodeled reactions
              are explicit. Xenoestrogen is an exposure/function category, not a
              common chemical mechanism.
            </p>
          </div>
        </div>
      </section>
      <section className="panel">
        <h2>How to read the evidence labels</h2>
        <div className="scope-grid">
          <div>
            <h3>Measured</h3>
            <p>
              Reported by a primary study for that compound under the listed
              conditions, with the reported error where given.
            </p>
          </div>
          <div>
            <h3>Derived</h3>
            <p>
              Calculated here from a reported value, for example k = ln(2) / t½,
              assuming apparent first-order behavior.
            </p>
          </div>
          <div>
            <h3>Review value</h3>
            <p>
              Quoted from a review or compilation rather than re-extracted from
              the original measurement.
            </p>
          </div>
          <div>
            <h3>Approximate / estimated</h3>
            <p>
              Order-of-magnitude summaries or pH-scaling estimates. They are not
              fitted constants.
            </p>
          </div>
          <div>
            <h3>Assumed</h3>
            <p>
              Every adjustable competing rate in the kinetics sandbox. These are
              inputs you choose, not data.
            </p>
          </div>
          <div>
            <h3>Not inferred</h3>
            <p>
              Safe doses, disease risk, cellular ROS output, rates for compounds
              without their own measurement, binding poses and quantum-chemical
              energies.
            </p>
          </div>
        </div>
      </section>
      <section className="panel">
        <h2>Quinone, dopamine and radical structures</h2>
        <p>
          One computed RDKit ETKDG/MMFF94s conformer per molecule, not an
          experimental geometry or conformational ensemble. Quinones without
          their own database record are graph transformations of the identified
          catechol precursor. Coenzyme Q10 and the vitamin K side chains are
          flexible; the displayed shape is one of many. Semiquinone
          radical anions whose open-shell DFT calculation passed every check
          show that optimized gas-phase geometry, per-atom spin populations and
          DFT vibrations. If the gas-phase optimization was rejected but the
          same anion in implicit water (a polarizable continuum, no explicit
          water molecules) is an accepted minimum, that geometry is shown and
          labeled as implicit water; this is the case for the DOPAC
          semiquinone. A radical with neither stays on the parent quinone's
          coordinates without normal modes. A few small closed-shell molecules
          also offer DFT frequencies as an alternative to the force field.
          Measured IR band positions, where shown, come from the NIST Chemistry
          WebBook and are never assigned to computed modes. Dopamine-family molecules are
          drawn neutral; protonation states and tautomers are not enumerated. The library is
          curated and non-exhaustive.
        </p>
      </section>
      <section>
        <h2 className="sources-title">Source library</h2>
        <div className="source-grid">
          {Object.entries(sources).map(([id, s]) => (
            <article key={id} className="source-card">
              <small>{s.kind}</small>
              <h3>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.title} ↗
                </a>
              </h3>
              <span>
                {s.author} · {s.year}
              </span>
              <p>{s.detail}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
