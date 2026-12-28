// Steroid and estrogen arrows for the cross-domain pathway map.
// Same record shape as reactions.js. Enzyme assignments follow the cited reviews; an arrow is a
// formal relationship, not a measured flux in any tissue.
const NS = "Not specified in the cited source";
const PRIMARY = "Primary study", REVIEW = "Review", FORMAL = "Formal relationship";
const none = (note) => ({ status: "Not found", constants: [], note });
const cond = (temperature = NS, pH = NS, oxygen = NS) => ({ temperature, pH, oxygen });
const r = (id, from, to, kind, label, change, extra, evidence) => ({ id, from, to, kind, label, change, ...extra, evidence });
const P450 = "O₂ and NADPH are co-substrates";
const noK = "No kcat or Km for this step is recorded in this atlas; none is assigned.";

const sg = (id, from, to, label, change, enzyme, cofactors, limits, rate = none(noK), type = REVIEW, source = "steroids") =>
  r(id, from, to, "enzymatic", label, change, { branch: "steroidogenesis", enzyme, cofactors },
    { source, type, basis: "Human steroidogenesis review: enzyme, compartment and substrate assignment.", conditions: cond(NS, NS, /CYP/.test(enzyme) ? P450 : "Not a reactant"), rate, limits });

const CYP17 = "CYP17A1 (17α-hydroxylase / 17,20-lyase)";
const ASSAY = cond("37 °C", "7.4", P450);

export const steroidReactions = [
  sg("scc", "chol", "preg", "Side-chain cleavage", "− C6 side chain (isocaproaldehyde)", "CYP11A1 (P450scc)", "NADPH via adrenodoxin reductase / adrenodoxin; 3 O₂",
    "Three sequential oxidations drawn as one arrow. Cholesterol delivery to the inner mitochondrial membrane (StAR), not this enzyme step, is usually described as limiting."),
  sg("hsd3b-preg", "preg", "prog", "3β-Dehydrogenation / isomerization", "3β-OH,Δ5 → 3-keto,Δ4", "3β-Hydroxysteroid dehydrogenase (HSD3B)", "NAD⁺",
    "Isoform and tissue expression differ; no flux is implied for any gland."),
  { ...sg("cyp17-prog", "prog", "17ohp", "17α-Hydroxylation", "+ O at C17", CYP17, "NADPH via P450 oxidoreductase",
      "Constants are for recombinant wild-type human CYP17A1 in a reconstituted assay. kcat is enzyme turnover, not a substrate disappearance constant, and does not parameterize an in-vivo network.",
      { status: "Measured", constants: ["cyp17-prog-km", "cyp17-prog-kcat"] }, PRIMARY, "cyp17"),
    evidence: { source: "cyp17", type: PRIMARY, basis: "Table 2, wild-type CYP17A1: progesterone 17α-hydroxylation.", conditions: ASSAY, rate: { status: "Measured", constants: ["cyp17-prog-km", "cyp17-prog-kcat"] }, limits: "Constants are for recombinant wild-type human CYP17A1 in a reconstituted assay. kcat is enzyme turnover, not a substrate disappearance constant, and does not parameterize an in-vivo network." } },
  r("cyp17-preg", "preg", "dhea", "enzymatic", "17α-Hydroxylation, then 17,20-lyase", "+ O at C17, then − C2 side chain", { branch: "steroidogenesis", enzyme: CYP17, cofactors: "NADPH via P450 oxidoreductase; cytochrome b5 promotes the lyase step" },
    { source: "cyp17", type: PRIMARY, basis: "Table 2, wild-type CYP17A1: pregnenolone 17α-hydroxylation. The lyase step is assigned from the steroidogenesis review.", conditions: ASSAY, rate: { status: "Measured", constants: ["cyp17-preg-km", "cyp17-preg-kcat"] }, limits: "Two steps drawn as one arrow; the intermediate 17α-hydroxypregnenolone is not in this library. The constants describe only the first (hydroxylation) step, measured without cytochrome b5." }),
  sg("lyase-17ohp", "17ohp", "andro", "17,20-Lyase", "− C2 side chain", CYP17, "NADPH via P450 oxidoreductase; cytochrome b5",
    "Human CYP17A1 uses 17α-hydroxyprogesterone poorly for the lyase reaction compared with 17α-hydroxypregnenolone; this arrow is a minor route in humans."),
  sg("hsd3b-dhea", "dhea", "andro", "3β-Dehydrogenation / isomerization", "3β-OH,Δ5 → 3-keto,Δ4", "3β-Hydroxysteroid dehydrogenase (HSD3B)", "NAD⁺",
    "Tissue-dependent; DHEA is also sulfated, which is not drawn."),
  sg("hsd17b-andro", "andro", "test", "17-Keto reduction", "+ 2 H (C17 ketone → 17β-alcohol)", "17β-Hydroxysteroid dehydrogenases (HSD17B3, AKR1C3)", "NADPH",
    "The reverse oxidation is catalyzed by other isoforms and is not drawn separately."),
  sg("srd5a", "test", "dht", "5α-Reduction", "+ 2 H across C4–C5", "Steroid 5α-reductases (SRD5A)", "NADPH",
    "Effectively irreversible ring-A reduction; DHT is not a substrate for aromatase."),
  sg("arom-andro", "andro", "e1", "Aromatization", "− C19 methyl (formate); ring A becomes phenolic", "CYP19A1 (aromatase)", "NADPH via P450 oxidoreductase; 3 O₂",
    "Three sequential oxidations drawn as one arrow. Aromatase expression, not this chemistry, sets tissue estrogen formation."),
  sg("arom-test", "test", "e2", "Aromatization", "− C19 methyl (formate); ring A becomes phenolic", "CYP19A1 (aromatase)", "NADPH via P450 oxidoreductase; 3 O₂",
    "Three sequential oxidations drawn as one arrow."),
  sg("prog-allo", "prog", "allo", "5α-Reduction, then 3α-reduction", "+ 4 H (two steps)", "SRD5A, then 3α-hydroxysteroid dehydrogenases (AKR1C)", "NADPH",
    "Two steps drawn as one arrow; the intermediate 5α-dihydroprogesterone is not in this library."),
  sg("ohp-cortisol", "17ohp", "cortisol", "21-Hydroxylation, then 11β-hydroxylation", "+ O at C21, then + O at C11", "CYP21A2, then CYP11B1", "NADPH (microsomal, then mitochondrial electron transfer)",
    "Two steps drawn as one arrow; the intermediate 11-deoxycortisol is not in this library."),
  sg("hsd11b2", "cortisol", "cortisone", "11β-Dehydrogenation", "11β-OH → 11-ketone", "11β-Hydroxysteroid dehydrogenase type 2", "NAD⁺",
    "Tissue-specific inactivation of cortisol; says nothing about circulating levels."),
  sg("hsd11b1", "cortisone", "cortisol", "11-Keto reduction", "11-ketone → 11β-OH", "11β-Hydroxysteroid dehydrogenase type 1", "NADPH",
    "Direction in cells depends on NADPH supply in the endoplasmic reticulum lumen."),
  sg("prog-cort", "prog", "corticosterone", "21-Hydroxylation, then 11β-hydroxylation", "+ O at C21, then + O at C11", "CYP21A2, then CYP11B1 / CYP11B2", "NADPH",
    "Two steps drawn as one arrow; the intermediate 11-deoxycorticosterone is not in this library."),
  sg("cyp11b2", "corticosterone", "aldo", "18-Hydroxylation and 18-oxidation", "C18 methyl → aldehyde", "CYP11B2 (aldosterone synthase)", "NADPH via adrenodoxin; O₂",
    "Sequential oxidations drawn as one arrow; the intermediate 18-hydroxycorticosterone is not in this library."),

  // Estrogen interconversion and oxidative metabolism
  ...[["e2", "e1", "17β-Alcohol oxidation", "− 2 H", "17β-HSD type 2 and related isoforms", "NAD⁺"], ["e1", "e2", "17-Keto reduction", "+ 2 H", "17β-HSD type 1 and related isoforms", "NADPH"]].map(([a, b, label, change, enzyme, cofactors]) =>
    r(`hsd17b-${a}`, a, b, "enzymatic", label, change, { branch: "estrogen", enzyme, cofactors },
      { source: "steroids", type: REVIEW, basis: "Steroidogenesis review: 17β-HSD isoforms interconvert estrone and estradiol.", conditions: cond(NS, NS, "Not a reactant"), rate: none(noK), limits: "Direction depends on isoform, cofactor ratio and tissue; no net direction is implied here." })),
  ...[["e1", "2oh-e1", "2", "CYP1A1 / CYP1A2"], ["e1", "4oh-e1", "4", "CYP1B1"], ["e2", "2oh-e2", "2", "CYP1A1 / CYP1A2"], ["e2", "4oh-e2", "4", "CYP1B1"]].map(([a, b, pos, enzyme]) =>
    r(`cyp-${b}`, a, b, "enzymatic", `${pos}-Hydroxylation`, `+ O at C${pos} (gives a catechol)`, { branch: "estrogen", enzyme, cofactors: "NADPH via P450 oxidoreductase; O₂" },
      { source: "bolton", type: REVIEW, basis: "Mechanistic review: CYP1A enzymes favor 2-hydroxylation and CYP1B1 favors 4-hydroxylation.", conditions: cond(NS, NS, P450), rate: none(noK), limits: "Regioselectivity is a preference, not exclusivity: other P450s contribute and the ratio varies by tissue and induction state." })),
  r("cyp-16oh", "e1", "16oh-e1", "enzymatic", "16α-Hydroxylation", "+ O at C16", { branch: "estrogen", enzyme: "CYP3A4 and other P450s", cofactors: "NADPH via P450 oxidoreductase; O₂" },
    { source: "bolton", type: REVIEW, basis: "Mechanistic review of oxidative estrogen metabolism.", conditions: cond(NS, NS, P450), rate: none(noK), limits: "16α-Hydroxyestrone is not a catechol and does not form an ortho-quinone by the routes drawn here." }),
  r("e3-form", "16oh-e1", "e3", "enzymatic", "17-Keto reduction", "+ 2 H", { branch: "estrogen", enzyme: "17β-Hydroxysteroid dehydrogenases", cofactors: "NAD(P)H" },
    { source: "steroids", type: REVIEW, basis: "Steroidogenesis review; estriol is the 17β-reduced 16α-hydroxy estrogen.", conditions: cond(NS, NS, "Not a reactant"), rate: none(noK), limits: "In pregnancy most estriol comes from a fetal–placental route through 16α-hydroxy-DHEA, which is not drawn." }),
  ...[["2oh-e1", "2me-e1", null], ["4oh-e1", "4me-e1", null], ["2oh-e2", "2me-e2", ["s2-km", "s2-vmax", "mb2-km", "mb2-vmax"]], ["4oh-e2", "4me-e2", ["s4-km", "s4-vmax", "mb4-km", "mb4-vmax"]]].map(([a, b, ks]) =>
    r(`comt-${a}`, a, b, "enzymatic", "O-Methylation", "+ CH₃ (from SAM)", { branch: "estrogen", enzyme: "Catechol-O-methyltransferase (COMT)", cofactors: "S-Adenosylmethionine, Mg²⁺" },
      { source: "bai", type: PRIMARY, basis: ks ? "Recombinant human wild-type soluble and membrane-bound COMT kinetics (Table 2)." : "Same study establishes catechol estrogens as COMT substrates; estradiol catechols were the tabulated substrates used here.",
        conditions: ks ? cond("37 °C", "7.4", "Not a reactant") : cond(NS, NS, "Not a reactant"),
        rate: ks ? { status: "Measured", constants: ks } : none("Km and Vmax recorded in this atlas are for the estradiol catechols; they are not transferred to the estrone catechols."),
        limits: "Km is an apparent enzyme constant and Vmax is protein-normalized, so neither is a first-order rate. Methylation removes the free catechol; more than one methoxy regioisomer can form and only one is drawn." })),
  ...[["2oh-e1", "e1q23"], ["4oh-e1", "e1q34"], ["2oh-e2", "e2q23"], ["4oh-e2", "e2q34"], ["cgen", "cgenq"]].map(([a, b]) =>
    r(`ox-${a}`, a, b, "redox", "Catechol oxidation", "− 2 e⁻, − 2 H⁺", { branch: "estrogen" },
      { source: a === "cgen" ? "zhang" : "bolton", type: a === "cgen" ? PRIMARY : REVIEW, basis: a === "cgen" ? "Catechol genistein was oxidized to its ortho-quinone, which was then characterized." : "Mechanistic review: peroxidase, P450 or metal-assisted oxidation of catechol estrogens to ortho-quinones.", conditions: cond(NS, NS, "Oxidant depends on the system"), rate: none("No oxidation rate constant is recorded; the quinone half-lives on the following arrows are disappearance, not formation."), limits: "Net two-electron step that passes through a semiquinone. Which oxidant acts in a given cell is not specified." })),
  r("cyp-cgen", "gen", "cgen", "enzymatic", "3′-Hydroxylation", "+ O (gives a catechol)", { branch: "estrogen", enzyme: "Cytochrome P450", cofactors: "NADPH; O₂" },
    { source: "zhang", type: PRIMARY, basis: "Study of genistein catechol metabolite formation and its quinone.", conditions: cond(NS, NS, P450), rate: none(noK), limits: "A phytoestrogen example: it shows the same catechol → quinone logic outside the steroid skeleton, not equivalent biology." }),
  r("cgenq-hyd", "cgenq", "cgen-hydrate", "spontaneous", "Hydration", "+ H₂O", { branch: "estrogen" },
    { source: "zhang", type: PRIMARY, basis: "Disappearance of the GSH-trappable quinone in buffer; hydration dominates.", conditions: cond("37 °C", "7.4", NS), rate: { status: "Measured", constants: ["cgenq-half", "cgenq-k"] }, limits: "Half-life is loss of trappable quinone. A short half-life is not a safety statement; the hydrate has its own chemistry." }),
  ...[["e1q23", "Measured half-life of 42 ± 3 s."], ["e1q34", "Measured half-life of 12.2 ± 0.4 min."]].map(([q, text]) =>
    r(`loss-${q}`, q, "eq-loss", "spontaneous", "Disappearance in buffer", "isomerization and other products (not balanced)", { branch: "estrogen" },
      { source: "iverson", type: PRIMARY, basis: `${text} Quinone remaining was measured by delayed glutathione trapping.`, conditions: cond("37 °C", "7.4", NS), rate: { status: "Measured", constants: [`${q}-half`, `${q}-k`] }, limits: "Measured for the estrone quinone only and not transferred to the estradiol quinone. Loss of trappable quinone is not detoxification: products include quinone methides." })),
  ...["e1q34", "e2q23"].map((q) =>
    r(`gsh-${q}`, q, "eq-gsh", "conjugation", "Glutathione addition", "+ GSH (thiol adds to the ring)", { branch: "estrogen", enzyme: "Spontaneous; glutathione transferases can contribute" },
      { source: "nqoLimit", type: PRIMARY, basis: "Study of glutathione conjugation and GST involvement with estrogen ortho-quinones.", conditions: cond(NS, NS, NS), rate: none("No second-order constant for estrogen quinone + GSH is recorded. The benzoquinone thiol value is not transferred."), limits: "Drawn for two quinones; formally open to all four. Conjugates can reoxidize and add again, and GST itself was covalently modified, so conjugation is not automatically detoxification." })),
  ...["e1q34", "e2q34"].map((q) =>
    r(`dna-${q}`, q, "eq-dna", "heterogeneous", "DNA adduction", "addition of purine N7 / N3; depurination (not balanced)", { branch: "estrogen" },
      { source: "bolton", type: REVIEW, basis: "Mechanistic review: 3,4-quinones form depurinating adenine and guanine adducts.", conditions: cond(), rate: none("No adduction rate constant is assigned."), limits: "Mechanistic chemistry from in-vitro and animal work. It is not a quantitative cancer-risk model for any person." })),
  ...["e2q23", "e2q34"].map((q) =>
    r(`sq-${q}`, q, "eq-sq", "redox", "One-electron reduction", "+ e⁻ (semiquinone; can reduce O₂)", { branch: "estrogen", enzyme: "One-electron flavoenzymes (e.g. P450 oxidoreductase)" },
      { source: "bolton", type: REVIEW, basis: "Mechanistic review of estrogen quinone/semiquinone redox cycling.", conditions: cond(NS, NS, "Redox cycling requires O₂"), rate: none("No SQ•⁻ + O₂ constant for an estrogen semiquinone is recorded. The benzoquinone and duroquinone constants on the lower map are not transferred."), limits: "Drawn for the estradiol quinones; formally open to all four. Estrogen semiquinone structures are not in this library, and a drawn cycle is not a measured superoxide yield." })),
  r("nqo1-e2q34", "e2q34", "4oh-e2", "enzymatic", "Two-electron reduction", "+ 2 e⁻, + 2 H⁺", { branch: "estrogen", enzyme: "NQO1", cofactors: "NAD(P)H" },
    { source: "nqo", type: PRIMARY, basis: "ESI-MS evidence for NQO1-catalyzed reduction of E2-3,4-Q, with nonenzymatic NAD(P)H reduction accounted for.", conditions: cond(NS, NS, NS), rate: none("No kcat/Km is recorded in this atlas."), limits: "A competing study found less than tenfold acceleration by NQO1. The catechol can reoxidize, so reduction is not proof of net detoxification." }),
  r("cys-e1q34", "4oh-e1", "eq-protein", "heterogeneous", "Protein cysteine modification", "covalent capture after oxidation (not balanced)", { branch: "estrogen" },
    { source: "timblin", type: PRIMARY, basis: "Competitive cysteine profiling in macrophages treated with 4-hydroxyestrone identified covalently modified mitochondrial and other proteins, linked to a mitochondrial stress response.", conditions: cond(NS, "Cell culture", "Cell culture"), rate: none("Proteomic target lists do not give elementary rate constants."), limits: "Observed in mouse macrophage experiments with the tested hydroxyestrogens. Not extended to other quinones, cell types or organisms, and the reactive species is inferred to be the oxidized catechol." }),
];

export const steroidEndpoints = {
  "eq-loss": { name: "Rearranged products", note: "Loss of glutathione-trappable quinone in buffer. Products include quinone methides and are not a single structure. Disappearance is not detoxification." },
  "eq-gsh": { name: "Glutathione conjugates", note: "Mono- and bis-glutathionyl catechol estrogens; regioisomers differ. Structures are not in the library." },
  "eq-dna": { name: "DNA adducts", note: "Depurinating and stable purine adducts described in mechanistic studies. No individual risk is inferred." },
  "eq-sq": { name: "Estrogen semiquinones", note: "One-electron intermediates between catechol and quinone. Not in the library: no structure, spin density or oxygen rate constant is assigned." },
  "eq-protein": { name: "Protein cysteine adducts", note: "Targets found by cysteine profiling in macrophages (Timblin et al.). A heterogeneous set of modified proteins, not one molecule." },
  "cgen-hydrate": { name: "Quinone hydrate", note: "Water-addition product of catechol genistein quinone; not in the library." },
};

export const steroidLayout = {
  allo: [1.8, -12],
  chol: [-0.6, -11], preg: [0.6, -11], prog: [1.8, -11], corticosterone: [3.4, -11], aldo: [4.6, -11],
  dhea: [0.6, -10], "17ohp": [1.8, -10], cortisol: [3.4, -10], cortisone: [4.6, -10],
  andro: [1.8, -9], test: [3.4, -9], dht: [4.6, -9],
  e3: [-0.6, -8], "16oh-e1": [0.6, -8], e1: [1.8, -8], e2: [3.4, -8], gen: [6.4, -8],
  "2oh-e1": [0.6, -6.8], "4oh-e1": [1.8, -6.8], "2oh-e2": [3.4, -6.8], "4oh-e2": [4.6, -6.8], cgen: [6.4, -6.8],
  "2me-e1": [1.15, -5.6], "4me-e1": [2.35, -5.6], "2me-e2": [3.95, -5.6], "4me-e2": [5.15, -5.6], cgenq: [6.4, -5.6],
  e1q23: [0.6, -4.4], e1q34: [1.8, -4.4], e2q23: [3.4, -4.4], e2q34: [4.6, -4.4], "cgen-hydrate": [6.4, -4.4],
  "eq-protein": [-0.6, -5.6], "eq-loss": [0.9, -3.2], "eq-gsh": [2.5, -3.2], "eq-dna": [3.9, -3.2], "eq-sq": [5.5, -3.2],
};

export const steroidBranches = {
  steroidogenesis: { title: "Steroidogenesis", color: "blue" },
  estrogen: { title: "Estrogen oxidation and quinone fates", color: "rose" },
};
