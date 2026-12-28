// Merges accepted open-shell results into molecule records.
export const mergeQuantum = (list, results, fallback = {}) =>
  list.map((m) => {
    // Gas-phase result when accepted; otherwise an accepted implicit-water result, if there is one.
    const q = results[m.id]?.accepted ? results[m.id] : fallback[m.id];
    if (!q || !q.accepted || !m.radicalElectrons) return m;
    const where = q.solvent ? "radical anion in implicit water (IEF-PCM, no explicit solvent molecules)" : "isolated radical anion";
    return {
      ...m,
      atoms: m.atoms.map((a, i) => ({ ...a, pos: q.positions[i] })),
      quantum: q,
      provenance: { ...m.provenance, kind: "Derived radical graph / open-shell DFT geometry", geometry: `${q.method} optimization of the ${where}; minimum confirmed by harmonic frequencies. Not an experimental geometry.` },
      context: m.context.replace("Coordinates are borrowed from the parent, not a radical geometry optimization.", q.solvent ? "Geometry is an open-shell DFT optimization of the anion in implicit water; the gas-phase optimization did not reach an accepted minimum." : "Geometry is a gas-phase open-shell DFT optimization of the isolated anion."),
      normalModesAvailable: true,
      normalModesReason: undefined,
      modesPath: q.solvent ? "dft/water" : "radicals",
    };
  });

