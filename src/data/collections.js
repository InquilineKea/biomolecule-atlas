// Collections are independent of chemical family: a compound may belong to more than one.
export const collections = [
  {
    id: "steroid-hormones",
    title: "Steroid hormones",
    description:
      "Sex steroids, progestogens, adrenal hormones and neurosteroids. Follow small structural changes to different biological targets.",
    featured: "test",
    members: [
      "e2",
      "e1",
      "e3",
      "e4",
      "alpha-e2",
      "preg",
      "prog",
      "17ohp",
      "dhea",
      "andro",
      "test",
      "dht",
      "allo",
      "cortisol",
      "cortisone",
      "corticosterone",
      "aldo",
      "dex",
    ],
  },
  {
    id: "sterols",
    title: "Sterols & related biomolecules",
    description:
      "Cholesterol, bile acids and vitamin D: shared origins, different scaffolds and biochemical roles.",
    featured: "chol",
    members: ["chol", "cholic", "cdca", "vitd3", "calcitriol"],
  },
  {
    id: "redox",
    title: "Catechols & reactive intermediates",
    description:
      "Estrogen and flavonoid catechols, quinones, covalent capture and redox cycling. A specialized chemical layer, not a universal mechanism.",
    featured: "e1q34",
    members: [
      "2oh-e1",
      "4oh-e1",
      "2oh-e2",
      "4oh-e2",
      "cgen",
      "e1q23",
      "e1q34",
      "e2q23",
      "e2q34",
      "cgenq",
    ],
  },
  {
    id: "exposure",
    title: "Environmental & plant molecules",
    description:
      "Synthetic estrogens, industrial phenols, phytoestrogens and microbial metabolites. Shared biological activity need not mean shared chemistry.",
    featured: "gen",
    members: [
      "ee2",
      "des",
      "bpa",
      "bps",
      "bpf",
      "bpaf",
      "gen",
      "daid",
      "equol",
      "coum",
      "resv",
      "zen",
      "np",
      "op",
    ],
  },
  {
    id: "quinones",
    title: "Quinones & redox cycling",
    description:
      "Benzo-, naphtho- and anthraquinones, ubiquinone and vitamin K with their reduced forms. One- and two-electron reduction, thiol addition and oxygen chemistry.",
    featured: "bq14",
    families: ["Benzoquinones", "Naphthoquinones", "Anthraquinones", "Biological quinones", "Reduced precursors", "Biogenic intermediates"],
  },
  {
    id: "dopamine",
    title: "Dopamine oxidation & metabolism",
    description:
      "Dopamine, DOPAL, DOPAC and their quinones, aminochrome and thiol conjugates. Formal chemistry with sourced rates; not a measure of flux in neurons.",
    featured: "dopamine",
    families: ["Dopamine metabolism"],
    include: ["dopamine", "dopac", "daq", "dopacq", "da-sq", "dopac-sq", "dopal-sq"],
  },
  {
    id: "radicals",
    title: "Semiquinone radicals",
    description:
      "One-electron intermediates between quinone and hydroquinone, with open-shell DFT geometries, spin populations and vibrations where the calculation passed its checks.",
    featured: "bq-sq",
    families: ["Semiquinone radicals"],
  },
];

// Family-defined collections get their member list from the catalog.
export const resolveCollections = (molecules) =>
  collections.map((c) =>
    c.members ? c : { ...c, members: molecules.filter((m) => c.families.includes(m.family) || c.include?.includes(m.id)).map((m) => m.id) },
  );
