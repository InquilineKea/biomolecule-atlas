import React, { useState } from "react";
import { ArrowRight, Info, GitBranch } from "lucide-react";
import { SourceLink } from "./Kinetics";
const reactions = [
  [
    "17β-HSD interconversion",
    "E2 + NAD⁺ ⇌ E1 + NADH + H⁺",
    "Oxidation of the C17 alcohol / reduction of the ketone; direction and cofactor depend on isoform and tissue.",
    "steroids",
  ],
  [
    "CYP hydroxylation",
    "Estrogen + O₂ + NADPH + H⁺ → catechol estrogen + H₂O + NADP⁺",
    "CYP1A1 favors 2-hydroxylation and CYP1B1 favors 4-hydroxylation in many systems; neither is an exclusive route. CYP1A2 and others contribute.",
    "bolton",
  ],
  [
    "Catechol oxidation",
    "Catechol ⇌ ortho-quinone + 2 H⁺ + 2 e⁻",
    "Formal two-electron oxidation. Peroxidase/P450 chemistry and autoxidation can contribute, with strong dependence on medium and oxidation conditions.",
    "bolton",
  ],
  [
    "One-electron redox cycling",
    "Q + e⁻ ⇌ SQ•⁻ ; SQ•⁻ + O₂ → Q + O₂•⁻",
    "Semiquinone radical anion is a reactive intermediate; protonation depends on pH. Electron donors and oxygen must be supplied for sustained cycling.",
    "bolton",
  ],
  [
    "Superoxide dismutation",
    "2 O₂•⁻ + 2 H⁺ → H₂O₂ + O₂",
    "Spontaneous and SOD-catalyzed routes connect redox cycling to peroxide. Not explicitly simulated in the reduced quinone-fate model.",
    "bolton",
  ],
  [
    "Two-electron reduction",
    "Q + NAD(P)H + H⁺ → catechol + NAD(P)⁺",
    "NQO1 can catalyze reduction, but nonenzymatic cofactor reduction competes. The magnitude of catalytic protection is context-dependent.",
    "nqo",
  ],
  [
    "COMT methyl transfer",
    "Catechol–OH + SAM → catechol–OCH₃ + SAH + H⁺",
    "Mg²⁺-dependent O-methylation interrupts the free catechol motif. 2-OHE2 has more than one possible methylation regioisomer.",
    "bai",
  ],
  [
    "Glutathione capture",
    "Quinone + GSH → glutathionyl adduct(s)",
    "Nucleophilic addition; spontaneous and enzyme-associated contributions. Further oxidation and multiple additions can occur. Not every GST is simply a protective catalyst.",
    "nqoLimit",
  ],
  [
    "Protein cysteine capture",
    "Quinone + protein–SH → covalent adduct(s)",
    "Electrophilic addition can modify protein function. Timblin used competitive cysteine profiling; that does not supply elementary reaction constants for each target.",
    "timblin",
  ],
  [
    "DNA adduction and depurination",
    "Quinone + DNA → adduct → abasic site + released base adduct",
    "Certain estrogen quinone adducts at N3-adenine and N7-guanine depurinate; stable adducts and oxidative base lesions are other possible outcomes. Repair is outside this explorer’s kinetic model.",
    "bolton",
  ],
  [
    "Phase II conjugation",
    "Estrogen–OH + activated sulfate / glucuronate → conjugate",
    "SULT enzymes use PAPS; UGT enzymes use UDP-glucuronic acid. Sulfatases and glucuronidases can reverse conjugation. These routes affect solubility and exposure, not only receptor affinity.",
    "edc",
  ],
  [
    "Quinone rearrangement / hydration",
    "Trappable quinone → rearranged / hydrated products",
    "E1 quinones can rearrange through quinone-methide pathways; CGenQ rapidly hydrates. A measured disappearance constant does not identify all products or prove they are harmless.",
    "iverson",
  ],
];
export default function Chemistry({ molecules, onSelect }) {
  const [map, setMap] = useState("steroids"),
    [lineage, setLineage] = useState("e1");
  const byId = Object.fromEntries(molecules.map((m) => [m.id, m]));
  const Node = ({ id, note }) =>
    byId[id] ? (
      <button
        className={
          "map-node family-" +
          byId[id].family.toLowerCase().replaceAll(/[^a-z]/g, "")
        }
        onClick={() => onSelect(id)}
      >
        <small>{byId[id].subclass}</small>
        <strong>{byId[id].short}</strong>
        <span>{note || byId[id].name}</span>
      </button>
    ) : null;
  return (
    <div className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">
            Follow the chemistry, not just the hormone name
          </p>
          <h1>Reaction maps</h1>
          <p>
            Select a molecule to open its 3D structure. Arrows describe
            chemistry, not calibrated flux.
          </p>
        </div>
        <GitBranch size={32} className="muted" />
      </div>
      <div className="tab-strip">
        <button
          className={map === "estrogen" ? "active" : ""}
          onClick={() => setMap("estrogen")}
        >
          Estrogen redox & conjugation
        </button>
        <button
          className={map === "steroids" ? "active" : ""}
          onClick={() => setMap("steroids")}
        >
          Steroid family pathways
        </button>
      </div>
      {map === "estrogen" ? (
        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>One scaffold, competing chemical fates</h2>
              <p>
                Two hydroxylation branches; receptor agonism is a separate axis.
              </p>
            </div>
            <label className="field">
              Parent scaffold
              <select
                value={lineage}
                onChange={(e) => setLineage(e.target.value)}
              >
                <option value="e1">Estrone · E1</option>
                <option value="e2">Estradiol · E2</option>
              </select>
            </label>
          </div>
          <div className="map-scroll">
            <div className="estrogen-map">
              <div className="map-headers">
                <span>Parent hormone</span>
                <span>Catechol formation</span>
                <span>Electrophilic oxidation</span>
                <span>Competing methylation</span>
              </div>
              {[2, 4].map((position) => (
                <div className="map-row" key={position}>
                  <Node id={lineage} />
                  <div className="map-step">
                    <span className="arrow-label">
                      CYP · +OH <ArrowRight size={16} />
                    </span>
                    <Node id={position + "oh-" + lineage} />
                  </div>
                  <div className="map-step">
                    <span className="arrow-label">
                      −2H · oxidation <ArrowRight size={16} />
                    </span>
                    <Node id={lineage + "q" + (position === 2 ? "23" : "34")} />
                  </div>
                  <div className="map-step">
                    <span className="arrow-label">From catechol · COMT</span>
                    <Node id={position + "me-" + lineage} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="map-outcomes">
            <div>
              <h3>Quinone ↔ catechol</h3>
              <p>
                Reduction competes with oxidation. One-electron cycling can
                generate ROS.
              </p>
            </div>
            <div>
              <h3>Quinone → covalent capture</h3>
              <p>
                GSH, protein thiols and nucleobases compete. Covalent targeting
                may be adaptive or damaging.
              </p>
            </div>
            <div>
              <h3>Parent → conjugates</h3>
              <p>
                Sulfation and glucuronidation can change clearance and
                reversible reservoirs.
              </p>
            </div>
          </div>
          <p className="map-footnote">
            <SourceLink id="timblin" /> · <SourceLink id="bolton" /> ·{" "}
            <SourceLink id="bai" />
          </p>
        </section>
      ) : (
        <section className="panel">
          <h2>Beyond estrogens</h2>
          <p>
            Simplified route map; several arrows explicitly combine multiple
            enzymes and intermediates. It is not a single-compartment
            simulation.
          </p>
          <div className="steroid-paths">
            {[
              [
                "Cholesterol to sex steroids",
                [
                  ["chol", ""],
                  ["preg", "CYP11A1 · side-chain cleavage"],
                  ["dhea", "CYP17A1 · via 17-OH-pregnenolone"],
                  ["andro", "3β-HSD / Δ5→Δ4"],
                  ["test", "17β-HSD"],
                  ["e2", "CYP19A1 · aromatase"],
                ],
              ],
              [
                "The estrone branch",
                [
                  ["andro", ""],
                  ["e1", "CYP19A1 · aromatase"],
                  ["e2", "17β-HSD · reversible by isoform"],
                ],
              ],
              [
                "5α reduction changes the target",
                [
                  ["test", ""],
                  ["dht", "SRD5A · 5α reduction"],
                ],
              ],
              [
                "Progestogens and neurosteroids",
                [
                  ["preg", ""],
                  ["prog", "3β-HSD / Δ5→Δ4"],
                  ["allo", "5α-reductase + 3α-HSD · via 5α-DHP"],
                ],
              ],
              [
                "Glucocorticoid route",
                [
                  ["prog", ""],
                  ["17ohp", "CYP17A1 · hydroxylation"],
                  ["cortisol", "CYP21A2 + CYP11B1 · via 11-deoxycortisol"],
                  ["cortisone", "11β-HSD · tissue-specific interconversion"],
                ],
              ],
              [
                "Mineralocorticoid route",
                [
                  ["prog", ""],
                  [
                    "corticosterone",
                    "CYP21A2 + CYP11B · via deoxycorticosterone",
                  ],
                  ["aldo", "CYP11B2 · multistep"],
                ],
              ],
              [
                "Other steroid-derived scaffolds",
                [
                  ["chol", ""],
                  ["cholic", "Multistep bile acid synthesis"],
                ],
              ],
              [
                "Secosteroid activation",
                [
                  ["vitd3", "From 7-dehydrocholesterol by UV / thermal steps"],
                  [
                    "calcitriol",
                    "25-hydroxylation, then CYP27B1 · via calcidiol",
                  ],
                ],
              ],
            ].map(([title, nodes]) => (
              <div className="steroid-path" key={title}>
                <h3>{title}</h3>
                <div className="steroid-chain">
                  {nodes.map(([id, label]) => (
                    <div key={id}>
                      {label && (
                        <span className="arrow-label">
                          {label}
                          <ArrowRight size={14} />
                        </span>
                      )}
                      <Node id={id} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p>
            <SourceLink id="steroids" />
          </p>
          <div className="callout">
            <Info size={18} />
            <p>
              Androgens, corticosteroids, bile acids, vitamin D and SERMs are
              not assumed to produce Timblin-like macrophage tolerance. Their
              receptor targets and reaction networks differ. No tissue-specific
              constants have been fitted for these extension pathways.
            </p>
          </div>
        </section>
      )}
      <section className="panel chemistry-table">
        <h2>Reaction ledger</h2>
        <p>
          Equations are formal or schematic where products are heterogeneous.
          Cofactors are explicit when defined.
        </p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Transformation</th>
                <th>Chemistry</th>
                <th>Mechanistic limits / source</th>
              </tr>
            </thead>
            <tbody>
              {reactions.map(([title, equation, note, source]) => (
                <tr key={title}>
                  <th>{title}</th>
                  <td className="equation">{equation}</td>
                  <td>
                    <p>{note}</p>
                    <SourceLink id={source} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <h3>The NQO1 nuance</h3>
        <p>
          Induction of Nqo1 is an oxidative-stress response marker, not a direct
          measurement of quinone detoxification. Catalysis has been
          demonstrated, but spontaneous NAD(P)H reduction, substrate
          concentration and competing nucleophiles change its net contribution.
        </p>
        <p>
          <SourceLink id="nqo" /> · <SourceLink id="nqoLimit" />
        </p>
      </section>
    </div>
  );
}
