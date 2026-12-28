import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { elementColors } from "./Viewer";

// Experimental binding-site view: the deposited ligand and the residues around it.
// Nothing here is docked or scored; coordinates come straight from the PDB entry.
const UP = new THREE.Vector3(0, 1, 0);
function stick(group, a, b, radius, color, opacity = 1) {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), len = p.distanceTo(q);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, len, 10),
    new THREE.MeshStandardMaterial({ color, roughness: 0.5, transparent: opacity < 1, opacity }),
  );
  mesh.position.copy(p).add(q).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, q.sub(p).normalize());
  group.add(mesh);
}
function label(text) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d");
  ctx.font = "bold 30px system-ui";
  ctx.textAlign = "center";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#121e2b";
  ctx.fillStyle = "#edf2f8";
  ctx.strokeText(text, 128, 42);
  ctx.fillText(text, 128, 42);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(2.6, 0.65, 1);
  return s;
}
export const residueLabel = (r) => (r.cofactor ? r.name : r.name[0] + r.name.slice(1).toLowerCase() + r.num);

function PocketView({ entry, labels }) {
  const host = useRef(null);
  useEffect(() => {
    const el = host.current;
    let renderer, raf, controls, observer;
    const scene = new THREE.Scene();
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setClearColor("#121e2b");
      el.appendChild(renderer.domElement);
      renderer.domElement.setAttribute("aria-label", `Binding site of PDB ${entry.pdb}: ligand and residues within ${entry.cutoff} Å`);
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 400);
      camera.position.set(0, 0, 34);
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.minDistance = 4;
      controls.maxDistance = 120;
      scene.add(new THREE.AmbientLight("#d8e6fa", 1.7));
      const key = new THREE.DirectionalLight("#ffffff", 3);
      key.position.set(-6, 10, 15);
      scene.add(key);
      for (const r of entry.residues) {
        const tint = r.cofactor ? "#c9a54a" : "#6f8298";
        for (const [i, j] of r.bonds) stick(scene, r.atoms[i].pos, r.atoms[j].pos, r.cofactor ? 0.1 : 0.07, tint, 0.9);
        for (const a of r.atoms) {
          if (a.el === "C") continue; // carbons are implied by the sticks; heteroatoms stay visible
          const m = new THREE.Mesh(new THREE.SphereGeometry(a.el === "Fe" ? 0.45 : 0.17, 14, 10), new THREE.MeshStandardMaterial({ color: a.el === "Fe" ? "#e07b39" : elementColors[a.el] || "#c993eb", roughness: 0.5 }));
          m.position.set(...a.pos);
          scene.add(m);
        }
        if (labels) {
          const ca = r.atoms.find((a) => a.name === "CA") || r.atoms[0], s = label(residueLabel(r));
          s.position.set(...ca.pos);
          scene.add(s);
        }
      }
      for (const [i, j] of entry.ligand.bonds) stick(scene, entry.ligand.atoms[i].pos, entry.ligand.atoms[j].pos, 0.16, "#ffd174");
      for (const a of entry.ligand.atoms) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 14), new THREE.MeshStandardMaterial({ color: a.el === "C" ? "#ffd174" : elementColors[a.el] || "#c993eb", roughness: 0.35 }));
        m.position.set(...a.pos);
        scene.add(m);
      }
      const fit = () => {
        const w = el.clientWidth, h = el.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      observer = new ResizeObserver(fit);
      observer.observe(el);
      fit();
      const animate = () => {
        raf = requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
      };
      animate();
    } catch {
      el.textContent = "3D rendering is unavailable in this browser.";
    }
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      controls?.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
      renderer?.dispose();
      renderer?.forceContextLoss?.();
      renderer?.domElement.remove();
    };
  }, [entry.pdb, labels]);
  return <div className="pocket-host" ref={host} />;
}

const pdbLink = (id) => `https://www.rcsb.org/structure/${id}`;

export default function ProteinContext({ molecule }) {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);
  const [labels, setLabels] = useState(true);
  useEffect(() => {
    let live = true;
    import("./data/proteins.json").then((m) => live && setData(m.default));
    return () => {
      live = false;
    };
  }, []);
  if (!data) return null;
  const pockets = data.pockets[molecule.id] || [], related = data.related[molecule.id] || [];
  if (!pockets.length && !related.length) return null;
  const entry = pockets.find((p) => p.pdb === open);
  return (
    <section className="panel protein-context">
      <h2>Protein context</h2>
      <p>
        Experimental structures from the Protein Data Bank. Where {molecule.short} itself is the crystallized ligand you
        can open its binding site; nothing is docked, minimized or scored here.
      </p>
      {pockets.length > 0 && (
        <div className="table-scroll">
          <table className="env-table">
            <thead>
              <tr><th>Protein</th><th>PDB entry</th><th>Resolution</th><th>Source organism</th><th>Residues within {pockets[0].cutoff} Å</th><th /></tr>
            </thead>
            <tbody>
              {pockets.map((p) => (
                <tr key={p.pdb}>
                  <th>{p.protein}<br /><small>{p.role}</small></th>
                  <td><a href={pdbLink(p.pdb)} target="_blank" rel="noreferrer">{p.pdb} ↗</a><br /><small>ligand {p.ligandCode}, chain {p.chain}</small></td>
                  <td>{p.resolution ? p.resolution.toFixed(2) + " Å" : "—"}</td>
                  <td>{p.organism || "—"}</td>
                  <td>{p.residues.map(residueLabel).join(", ")}</td>
                  <td>
                    <button className="viewer-export" aria-expanded={open === p.pdb} onClick={() => setOpen(open === p.pdb ? null : p.pdb)}>
                      {open === p.pdb ? "Hide binding site" : "View binding site"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {entry && (
        <>
          <div className="pocket-stage">
            <PocketView key={entry.pdb + labels} entry={entry} labels={labels} />
            <div className="viewer-top-label">
              <span>PDB {entry.pdb} · X-RAY · {entry.resolution?.toFixed(2)} Å</span>
              <span>deposited coordinates · not docked</span>
            </div>
          </div>
          <div className="surface-row">
            <label className="cond-check"><input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} /> Residue labels</label>
            <span><i className="lobe" style={{ background: "#ffd174" }} /> {molecule.short} (ligand {entry.ligandCode}) <i className="lobe" style={{ background: "#6f8298" }} /> protein residues{entry.residues.some((r) => r.cofactor) && (<> <i className="lobe" style={{ background: "#c9a54a" }} /> cofactor</>)}</span>
          </div>
          <p className="surface-note">
            {entry.title}. Shown: the first copy of the ligand in the entry and every residue or cofactor with a
            non-hydrogen atom within {entry.cutoff} Å of it; hydrogens are not in the deposited model. Proximity in a crystal at{" "}
            {entry.resolution?.toFixed(2)} Å resolution is not a binding affinity, a rate, or evidence of what happens in a cell.
            {/mutant/i.test(entry.protein) && " This entry is a mutant protein, not the wild-type enzyme used for the kinetic constants."}
            {entry.doi && (<> <a href={`https://doi.org/${entry.doi}`} target="_blank" rel="noreferrer">Primary citation ↗</a></>)}
          </p>
        </>
      )}
      {related.length > 0 && (
        <>
          <h4>Structures of relevant proteins solved with a different ligand</h4>
          <ul className="path-links related-structures">
            {related.map((r) => (
              <li key={r.pdb}>
                <a href={pdbLink(r.pdb)} target="_blank" rel="noreferrer">{r.pdb} ↗</a> {r.protein}
                {r.resolution ? `, ${r.resolution.toFixed(2)} Å` : ""}. Bound: {r.boundLigand}.
              </li>
            ))}
          </ul>
          <p className="surface-note">
            {molecule.short} is not in these entries, so no binding-site view is drawn and no pose is inferred for it.
          </p>
        </>
      )}
    </section>
  );
}
