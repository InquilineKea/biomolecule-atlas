// Builds public/library/plant-tree.json: every species in the occurrence snapshot
// and every curated lineage, placed on one family tree, with its compounds.
// Run: node scripts/plants/build_tree.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { sortByName, GROUPS } from "./sort_by_name.mjs";

const lib = new URL("../../public/library/", import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, lib), "utf8"));
const occ = read("plant-compound-occurrences.json");
const poly = read("plant-polyphenol-occurrences.json");
const cur = read("plant-metabolites.json");

// name: [everyday name, curated lineage id or null]
const S = (n, common, lineage = null) => ({ n, common, lineage });
const C = (n, ...c) => ({ n, c });

// Orders and families follow APG IV (flowering plants) and PPG I (ferns and lycophytes).
// Cycads + Ginkgo as sisters follows the source already cited on the page. Conifers and
// Gnetales sit side by side with no order implied, because analyses disagree.
const tree = C("Land plants",
  C("Mosses & liverworts",
    S("Physcomitrium patens", "Spreading earthmoss", "moss"),
    S("Marchantia polymorpha", "Common liverwort")),
  C("Vascular plants",
    C("Clubmosses & spikemosses",
      S("Huperzia serrata", "Toothed clubmoss"),
      S("Selaginella tamariscina", "Resurrection spikemoss")),
    C("Ferns & horsetails",
      S("Equisetum arvense", "Field horsetail"),
      S("Pteridium aquilinum", "Bracken")),
    C("Seed plants",
      C("Gymnosperms",
        C("Cycads & Ginkgo",
          S("Cycas revoluta", "Sago cycad", "cycad"),
          S("Ginkgo biloba", "Ginkgo", "ginkgo")),
        C("Conifers",
          C("Pines · Pinus",
            S("Pinus sylvestris", "Scots pine"),
            S("Pinus contorta / banksiana", "Lodgepole & jack pine", "pine"),
            S("Pinus longaeva", "Bristlecone pine", "bristle")),
          S("Taxus baccata", "Yew", "yew")),
        C("Gnetales",
          S("Ephedra sinica", "Ma huang"),
          S("Gnetum gnemon", "Melinjo"),
          S("Welwitschia mirabilis", "Welwitschia"))),
      C("Flowering plants",
        S("Amborella trichopoda", "Amborella"),
        C("All other flowering plants",
          S("Nymphaea alba", "White water lily"),
          C("Core flowering plants",
            C("Magnoliids",
              S("Magnolia officinalis", "Houpu magnolia", "magnolia"),
              S("Piper nigrum", "Black pepper")),
            C("Monocots",
              S("Acorus calamus", "Sweet flag"),
              S("Fritillaria cirrhosa", "Yellow Himalayan fritillary"),
              C("Asparagus order",
                S("Aloe vera", "Aloe"),
                S("Dracaena cinnabari", "Dragon's blood tree")),
              C("Ginger family · Zingiberaceae",
                S("Curcuma longa", "Turmeric"),
                S("Zingiber officinale", "Ginger")),
              S("Avena spp.", "Oats", "oat")),
            C("Eudicots",
              C("Buttercup order",
                S("Berberis vulgaris", "Barberry"),
                S("Coptis chinensis", "Goldthread")),
              S("Nelumbo nucifera", "Sacred lotus"),
              C("Core eudicots",
                C("Superrosids",
                  C("Saxifrage order",
                    S("Paeonia lactiflora", "Chinese peony"),
                    S("Hamamelis virginiana", "Witch hazel"),
                    S("Rhodiola rosea", "Roseroot")),
                  C("Rosids",
                    S("Vitis vinifera", "Grapevine"),
                    C("Fabids",
                      C("Pea family · Fabaceae",
                        S("Inga spp.", "Inga trees", "inga"),
                        S("Sophora flavescens", "Shrubby sophora"),
                        S("Glycyrrhiza glabra", "Licorice"),
                        S("Trifolium pratense", "Red clover"),
                        S("Glycine max", "Soybean"),
                        S("Pueraria montana", "Kudzu")),
                      C("Rose order",
                        C("Rose family · Rosaceae",
                          S("Aronia melanocarpa", "Black chokeberry"),
                          S("Rosa rugosa", "Rugosa rose"),
                          S("Rubus idaeus", "Raspberry"),
                          S("Fragaria vesca", "Wild strawberry")),
                        S("Hippophae rhamnoides", "Sea buckthorn"),
                        S("Humulus lupulus", "Hop", "hop"),
                        C("Mulberry family · Moraceae",
                          S("Morus alba", "White mulberry"),
                          S("Morus nigra", "Black mulberry"),
                          S("Artocarpus heterophyllus", "Jackfruit"))),
                      C("Oak & walnut order",
                        S("Quercus robur", "Oak", "oak"),
                        S("Juglans regia", "Persian walnut"),
                        S("Juglans nigra", "Black walnut", "walnut")),
                      C("Malpighiales",
                        S("Hypericum perforatum", "St John's wort"),
                        S("Garcinia mangostana", "Mangosteen"),
                        S("Garcinia indica", "Kokum"),
                        S("Phyllanthus emblica", "Amla"),
                        S("Manihot esculenta", "Cassava", "cassava"))),
                    C("Malvids",
                      C("Myrtle order",
                        S("Punica granatum", "Pomegranate"),
                        S("Terminalia chebula", "Black myrobalan")),
                      C("Citrus & frankincense order",
                        C("Citrus",
                          S("Citrus reticulata", "Mandarin"),
                          S("Citrus limon", "Lemon", "lemon")),
                        S("Azadirachta indica", "Neem"),
                        C("Sumacs · Rhus",
                          S("Rhus chinensis", "Chinese sumac"),
                          S("Rhus coriaria", "Sicilian sumac")),
                        C("Frankincense & myrrh family",
                          S("Boswellia sacra", "Frankincense"),
                          S("Commiphora myrrha", "Myrrh"))),
                      S("Theobroma cacao", "Cacao"),
                      S("Brassica rapa", "Turnip mustard", "brassica")))),
                C("Superasterids",
                  C("Beet & flytrap order",
                    S("Beta vulgaris", "Beet", "beet"),
                    S("Dionaea muscipula", "Venus flytrap"),
                    S("Nepenthes alata", "Winged pitcher plant")),
                  C("Asterids",
                    C("Heath order",
                      S("Camellia sinensis", "Tea"),
                      S("Vaccinium macrocarpon", "Cranberry"),
                      S("Vaccinium myrtillus", "Bilberry")),
                    C("Lamiids",
                      S("Catharanthus roseus", "Madagascar periwinkle", "periwinkle"),
                      C("Nightshade family · Solanaceae",
                        S("Withania somnifera", "Ashwagandha"),
                        S("Solanum spp.", "Tomato & relatives", "tomato")),
                      C("Mint order",
                        S("Olea europaea", "Olive"),
                        S("Digitalis purpurea", "Foxglove"),
                        C("Mint family · Lamiaceae",
                          S("Scutellaria baicalensis", "Baikal skullcap"),
                          S("Origanum vulgare", "Oregano"),
                          S("Thymus vulgaris", "Thyme"),
                          S("Salvia miltiorrhiza", "Danshen"),
                          S("Salvia rosmarinus", "Rosemary")))),
                    C("Campanulids",
                      S("Panax ginseng", "Ginseng"),
                      S("Artemisia annua", "Sweet wormwood"))))))))))));

// The snapshot was collected in two passes with different ceilings, so a count that equals
// its ceiling means "the list stopped here", not "this is how many the plant has".
const POLY_PASS = new Set(["Punica granatum", "Vaccinium macrocarpon", "Aronia melanocarpa", "Rhus chinensis", "Vitis vinifera", "Rosa rugosa", "Vaccinium myrtillus", "Rubus idaeus", "Olea europaea", "Theobroma cacao", "Citrus reticulata", "Glycine max", "Hippophae rhamnoides", "Garcinia indica", "Pueraria montana", "Morus alba", "Trifolium pratense", "Origanum vulgare", "Fragaria vesca", "Thymus vulgaris", "Rhus coriaria", "Morus nigra", "Artocarpus heterophyllus", "Phyllanthus emblica", "Hamamelis virginiana", "Terminalia chebula", "Salvia rosmarinus"]);

const laneIds = poly.families.map((f) => f[0]);
const laneOf = new Map(poly.rows.map((r) => [r[2], r[4]]));
const gi = Object.fromEntries(GROUPS.map((g, i) => [g[0], i]));

// Structures this atlas already holds in 3D, matched on the exact PubChem identifier.
const atlas = new Map();
for (const f of ["core", "quinone", "added"]) {
  for (const m of JSON.parse(readFileSync(new URL(`../../src/data/molecules.${f}.json`, import.meta.url), "utf8"))) {
    const cid = JSON.stringify(m.provenance).match(/compound\/(\d+)|"(?:cid|pubchemCid|pubchem_cid)": ?"?(\d+)/);
    // Oxidized and radical forms cite the parent record, so only an unambiguous parent links.
    const id = cid && (cid[1] || cid[2]);
    if (id && !atlas.has(id) && !/quinone|-sq$|q$/.test(m.id + " " + m.name.toLowerCase()) ) atlas.set(id, m.id);
    if (id && ["plumbagin", "juglone"].includes(m.id)) atlas.set(id, m.id);
  }
}

const index = new Map(), compounds = [];
const bySpecies = new Map();
for (const [taxon, name, cid, qid] of occ.rows) {
  if (!index.has(cid)) {
    index.set(cid, compounds.length);
    const lane = laneOf.get(cid);
    const row = [+cid, name, qid, gi[sortByName(name, lane)], lane ? laneIds.indexOf(lane) : -1];
    if (atlas.has(cid)) row.push(atlas.get(cid));
    compounds.push(row);
  }
  if (!bySpecies.has(taxon)) bySpecies.set(taxon, new Set());
  bySpecies.get(taxon).add(index.get(cid));
}

const species = [];
const pack = (node) => {
  if (node.c) return { n: node.n, c: node.c.map(pack) };
  const set = [...(bySpecies.get(node.n) || [])];
  set.sort((a, b) => compounds[a][3] - compounds[b][3] || compounds[a][4] - compounds[b][4] || compounds[a][1].localeCompare(compounds[b][1], "en"));
  const cap = POLY_PASS.has(node.n) ? 150 : 105;
  species.push({ n: node.n, e: node.common, l: node.lineage, cap: set.length ? cap : 0, r: set });
  bySpecies.delete(node.n);
  return { s: species.length - 1 };
};
const packed = pack(tree);
if (bySpecies.size) throw new Error("Not placed on the tree: " + [...bySpecies.keys()].join(", "));
const placed = species.map((s) => s.l).filter(Boolean);
for (const t of cur.taxa) if (t.id !== "fern" && !placed.includes(t.id)) throw new Error("Curated lineage missing: " + t.id);

const out = {
  note: "Generated by scripts/plants/build_tree.mjs from plant-compound-occurrences.json, plant-polyphenol-occurrences.json and plant-metabolites.json. Groups are sorted from names, not verified structures.",
  groups: GROUPS, lanes: poly.families, tree: packed, species, compounds,
};
writeFileSync(new URL("plant-tree.json", lib), JSON.stringify(out));
const count = GROUPS.map((g, i) => `${g[1]} ${compounds.filter((c) => c[3] === i).length}`);
console.log(`${species.length} leaves, ${species.filter((s) => s.r.length).length} with compounds, ${compounds.length} compounds, ${species.reduce((a, s) => a + s.r.length, 0)} records`);
console.log(count.join(" · "));
console.log("at ceiling:", species.filter((s) => s.r.length && s.r.length === s.cap).length, "3D links:", compounds.filter((c) => c[5]).map((c) => c[5]).join(" "));
