export const sources = {
  timblin: {
    title:
      "Mitohormesis reprogrammes macrophage metabolism to enforce tolerance",
    author: "Timblin et al.",
    year: 2021,
    kind: "Primary · cells and mice",
    url: "https://doi.org/10.1038/s42255-021-00392-w",
    detail:
      "Nature Metabolism 3, 618–635. Figures 1, 3–7; Extended Data 3–6. Foundation for the biological narrative, not a fitted reaction-rate model.",
  },
  iverson: {
    title:
      "Bioactivation of estrone and its catechol metabolites to quinoid–glutathione conjugates in rat liver microsomes",
    author: "Iverson et al.",
    year: 1996,
    kind: "Primary · chemical kinetics",
    url: "https://doi.org/10.1021/tx950178c",
    detail:
      "Chemical Research in Toxicology 9, 492–499. Abstract: E1-2,3-Q t½ = 42 ± 3 s; E1-3,4-Q t½ = 12.2 ± 0.4 min, at 37 °C, pH 7.4. Disappearance measured by delayed GSH trapping.",
  },
  zhang: {
    title:
      "Balance of beneficial and deleterious health effects of quinones: chemical properties of genistein and estrone quinones",
    author: "Zhang et al.",
    year: 2009,
    kind: "Primary · chemical kinetics",
    url: "https://doi.org/10.1021/ja806478b",
    detail:
      "JACS. Figure 2 / Results: CGenQ t½ = 4 ± 1 s at 37 °C, pH 7.4; rapid hydration. This is not a general in-vivo safety ranking.",
  },
  bai: {
    title:
      "Identification of a novel haplotype of the human catechol-O-methyltransferase gene",
    author: "Bai & Zhu",
    year: 2009,
    kind: "Primary · enzyme kinetics",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4417470/",
    detail:
      "Table 2, wild-type rows only; Methods and Figure 3. Recombinant human S-COMT and MB-COMT, 37 °C, 50 mM Tris-HCl pH 7.4, 100 µM SAM, 1.2 mM MgCl₂, 1 mM DTT, 15-minute assay. No uncertainty reported in the table.",
  },
  bolton: {
    title: "Potential mechanisms of estrogen quinone carcinogenesis",
    author: "Bolton & Thatcher",
    year: 2008,
    kind: "Mechanistic review",
    url: "https://doi.org/10.1021/tx700191p",
    detail:
      "Redox cycling, DNA/protein adduction, competing pathways. Provides mechanistic context, not a quantitative individual cancer-risk model.",
  },
  nqo: {
    title:
      "Evidence by ESI-MS for NQO1-catalyzed reduction of estrogen ortho-quinones",
    author: "Gaikwad et al.",
    year: 2007,
    kind: "Primary · NQO1",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2064005/",
    detail:
      "Demonstrates catalytic reduction of E2-3,4-Q while accounting for nonenzymatic reduction by NAD(P)H. Does not establish a universal cellular detoxification rate.",
  },
  nqoLimit: {
    title:
      "Problematic detoxification of estrogen quinones by NQO1 and glutathione-S-transferase",
    author: "Chandrasena et al.",
    year: 2008,
    kind: "Primary · competing interpretation",
    url: "https://doi.org/10.1021/tx8000797",
    detail:
      "NQO1 accelerated NADPH-dependent 4-OQE reduction by less than tenfold and less than twofold at nanomolar substrate; GST itself underwent covalent modification. Upregulation is not proof of net detoxification.",
  },
  edc: {
    title:
      "Endocrine disrupting chemicals targeting estrogen receptor signaling: identification and mechanisms of action",
    author: "Shanle & Xu",
    year: 2011,
    kind: "Receptor-mechanism review",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3119362/",
    detail:
      "ER subtype, cofactor and cellular context affect endocrine-disruptor actions. Binding affinity, reporter EC₅₀ and reaction-rate constants are different quantities.",
  },
  cyp17: {
    title:
      "Structures of human steroidogenic cytochrome P450 17A1 with substrates",
    author: "Petrunak et al.",
    year: 2014,
    kind: "Primary · steroid enzyme kinetics",
    url: "https://doi.org/10.1074/jbc.M114.610998",
    detail:
      "Table 2, wild-type CYP17A1 rows only. Recombinant reconstituted enzyme assays; not the A105L crystallographic mutant. Pregnenolone: CYP17A1:POR:b5 = 1:4:0, 37 °C, 50 mM Tris-HCl pH 7.4, 5 mM MgCl₂, 1 mM NADPH. Progesterone assay follows the separately referenced HPLC protocol; do not assume identical conditions. No tissue flux is inferred.",
  },
  steroids: {
    title:
      "The molecular biology, biochemistry, and physiology of human steroidogenesis and its disorders",
    author: "Miller & Auchus",
    year: 2011,
    kind: "Steroidogenesis review",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3365799/",
    detail:
      "Enzymes, compartments and pathways from cholesterol to mineralocorticoids, glucocorticoids and sex steroids. Extension pathways are qualitative, not calibrated simulations.",
  },
  coa: {
    title: "Coenzyme A governs proinflammatory macrophage metabolism",
    author: "Timblin et al.",
    year: 2025,
    kind: "eLife reviewed preprint",
    url: "https://doi.org/10.7554/elife.106473",
    detail:
      "Follow-on context: extracellular CoA supports oxidative metabolism, histone acetylation and TLR responses. Not an estrogen-quinone kinetic parameter source.",
  },
  pubchem: {
    title: "PubChem PUG REST chemical identity records",
    author: "NCBI PubChem",
    year: 2026,
    kind: "Structure identity",
    url: "https://pubchem.ncbi.nlm.nih.gov/",
    detail:
      "Per-molecule CIDs and isomeric SMILES are recorded. 3D coordinates here are locally generated, not PubChem experimental coordinates.",
  },
};
export const comtRows = [
  {
    id: "s2",
    enzyme: "S-COMT",
    molecule: "2oh-e2",
    substrate: "2-OHE2",
    km: 3.6,
    vmax: 9.7,
    enzymeConcentration: 16.2,
  },
  {
    id: "s4",
    enzyme: "S-COMT",
    molecule: "4oh-e2",
    substrate: "4-OHE2",
    km: 4.5,
    vmax: 3.5,
    enzymeConcentration: 16.2,
  },
  {
    id: "mb2",
    enzyme: "MB-COMT",
    molecule: "2oh-e2",
    substrate: "2-OHE2",
    km: 3.2,
    vmax: 16.3,
    enzymeConcentration: 17.1,
  },
  {
    id: "mb4",
    enzyme: "MB-COMT",
    molecule: "4oh-e2",
    substrate: "4-OHE2",
    km: 6.4,
    vmax: 14.3,
    enzymeConcentration: 17.1,
  },
];
export const decayRows = [
  {
    id: "e1q23",
    name: "E1-2,3-Q",
    halfLife: 42,
    error: 3,
    reported: "42 ± 3 s",
    source: "iverson",
    meaning:
      "Loss of GSH-trappable quinone; rearrangement/product formation, not necessarily harmless detoxification.",
  },
  {
    id: "e1q34",
    name: "E1-3,4-Q",
    halfLife: 732,
    error: 24,
    reported: "12.2 ± 0.4 min",
    source: "iverson",
    meaning:
      "12.2 min × 60 = 732 s. Not an E2-3,4-Q measurement; do not transfer it to estradiol quinone.",
  },
  {
    id: "cgenq",
    name: "CGenQ",
    halfLife: 4,
    error: 1,
    reported: "4 ± 1 s",
    source: "zhang",
    meaning:
      "Aqueous disappearance dominated by hydration; subsequent reduction of the hydrate is outside this reduced model.",
  },
];
export const steroidRows = [
  {
    id: "cyp17-preg",
    molecule: "preg",
    substrate: "Pregnenolone",
    km: 0.93,
    kmError: 0.24,
    kcat: 0.39,
    kcatError: 0.03,
    conditions:
      "Human WT CYP17A1 · 17α-hydroxylation · 37 °C · pH 7.4 · POR 1:4 · no b5",
  },
  {
    id: "cyp17-prog",
    molecule: "prog",
    substrate: "Progesterone",
    km: 10.5,
    kmError: 1.7,
    kcat: 1.01,
    kcatError: 0.05,
    conditions:
      "Human WT CYP17A1 · 17α-hydroxylation · recombinant POR · HPLC assay",
  },
];
export const kineticConstants = [
  ...steroidRows.flatMap((c) => [
    {
      id: c.id + "-km",
      molecules: [c.molecule],
      parameter: "CYP17A1 Kₘ (17α-OH)",
      value: c.km,
      uncertainty: c.kmError,
      unit: "µM",
      status: "Measured",
      source: "cyp17",
      conditions: c.conditions,
      note: "Table 2, WT column. Apparent substrate Kₘ, not Kd. Assay partners, membrane environment and substrate affect activity.",
    },
    {
      id: c.id + "-kcat",
      molecules: [c.molecule],
      parameter: "CYP17A1 kcat (17α-OH)",
      value: c.kcat,
      uncertainty: c.kcatError,
      unit: "min⁻¹",
      status: "Measured",
      source: "cyp17",
      conditions: c.conditions,
      note: "Table 2, WT column. Enzyme turnover, NOT substrate disappearance k. Reported ± error; see source for assay design. Does not parameterize an in-vivo steroid network.",
    },
  ]),
  ...decayRows.flatMap((d) => [
    {
      id: d.id + "-half",
      molecules: [d.id],
      parameter: "t½",
      value: d.halfLife,
      uncertainty: d.error,
      unit: "s",
      status: "Measured",
      source: d.source,
      conditions: "37 °C · pH 7.4 · delayed GSH trapping",
      note: d.reported + ". " + d.meaning,
    },
    {
      id: d.id + "-k",
      molecules: [d.id],
      parameter: "k disappearance",
      value: Math.LN2 / d.halfLife,
      unit: "s⁻¹",
      status: "Derived",
      source: d.source,
      conditions: "Same assay; pseudo-first-order approximation",
      note: "k = ln(2) / t½. This lumps loss of trappable quinone, not an elementary reaction or total in-vivo clearance.",
    },
  ]),
  ...comtRows.flatMap((c) => [
    {
      id: c.id + "-km",
      molecules: [c.molecule],
      parameter: c.enzyme + " Kₘ",
      value: c.km,
      unit: "µM",
      status: "Measured",
      source: "bai",
      conditions: "Human WT recombinant · 37 °C · pH 7.4 · SAM 100 µM",
      note: "Table 2; apparent substrate Kₘ. An enzyme kinetic concentration, NOT a dissociation constant or first-order rate.",
    },
    {
      id: c.id + "-vmax",
      molecules: [c.molecule],
      parameter: c.enzyme + " Vmax",
      value: c.vmax,
      unit: "nmol mg⁻¹ min⁻¹",
      status: "Measured",
      source: "bai",
      conditions: "Human WT recombinant · MgCl₂ 1.2 mM · DTT 1 mM",
      note: "Protein-normalized maximal velocity, not kcat. Does not include enzyme abundance in a cell.",
    },
  ]),
];
export const findings = [
  {
    title: "Catechol chemistry changes the response",
    tag: "Observed",
    text: "2-OHE1, 4-OHE1 and 2-OHE2 suppressed LPS-induced Nos2 and a broader inflammatory transcriptional program. Estradiol itself was not equivalent in this assay.",
    location: "Figure 1; 1-hour pretreatment, 6-hour LPS response",
    molecule: "4oh-e1",
  },
  {
    title: "Not simply an estrogen-receptor effect",
    tag: "Observed",
    text: "Hydroxyestrogen repression persisted in ERα-deficient macrophages and with the ER antagonist ICI 182780. This supports ERα independence for these assays, not receptor independence for every molecule and tissue.",
    location: "Figure 1h; Extended Data 1f",
    molecule: "2oh-e1",
  },
  {
    title: "Electrophiles and mitochondrial stress",
    tag: "Supported mechanism",
    text: "Competitive cysteine profiling identified 127 cysteines on 118 proteins; 18 targeted proteins were mitochondrial. Oxidative stress and covalent targeting support the proposed mechanism. Free 4-OHE1 mitochondrial enrichment was NOT demonstrated.",
    location: "Figure 4; Extended Data 4g–h",
    molecule: "e1q34",
  },
  {
    title: "Metabolism connects to transcription",
    tag: "Observed + interpretation",
    text: "Hydroxyestrogens suppressed oxidative mitochondrial metabolism and acetyl-CoA support for histone acetylation. They impaired inflammatory transcription while largely sparing proximal TLR signaling and NFκB binding.",
    location: "Figure 5; acetate/CoA experiments",
    molecule: "2oh-e2",
  },
  {
    title: "NRF2 induction is not the causal shortcut",
    tag: "Knockout evidence",
    text: "NRF2 target genes increased, but NRF2 was dispensable for repression of Il1b. Oxidative-stress resistance and repression of inflammation are distinguishable adaptations.",
    location: "Figure 3h; Figure 7; Extended Data 3",
    molecule: "4oh-e1",
  },
  {
    title: "Tolerance is context-dependent, not universal benefit",
    tag: "Boundary",
    text: "Stress adaptation and LPS tolerance can restrain inflammation but can also limit antimicrobial responses. Mouse and cell findings do not establish safe human exposure, a therapeutic dose, or protection from genotoxicity.",
    location: "Discussion; follow-on CoA work",
    molecule: "4oh-e1",
  },
];

// Redox library records live in evidence.quinone.js; these are the combined views.
import * as quinoneEvidence from "./evidence.quinone.js";
export const allSources = { ...quinoneEvidence.sources, ...sources };
export const { redoxPotentials, referenceRows, pairs } = quinoneEvidence;
