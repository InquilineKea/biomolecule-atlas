import React,{useMemo,useState,useEffect,useRef,useCallback} from "react";
import { Atom, Download, Info, RotateCcw, Play, Pause, ArrowRight } from "lucide-react";
import atlas from "./data/quantum.response.json";
import { redoxPotentials, sources } from "./data/evidence.quinone.js";
import { labels, order, energies, comparison, modeOverlap, rotate, bestMode } from "./redoxResponse.js";
import { csv, download } from "./utils.js";
import { readParam, writeParams } from "./urlState.js";
import "./quantumLab.css";
import VibrationLab from "./VibrationLab";
const fmt=(x,n=3)=>x===null||x===undefined?"–":Number(x).toFixed(n);
const sign=(x,n=3)=>x==null?"–":(x>0?"+":"")+fmt(x,n);
const atomColors={C:"#b4c6d7",O:"#e66b6a",H:"#e9edf3",N:"#60a0eb",S:"#f7ce60"};
const spinColor=x=>x==null?"#91a6bf":x<0?"#ef7e6c":"#56d8f0";
const atomName=(e,i)=>e+(i+1);
const stateLink=s=>s.source? <a href={s.source} download>Raw calculation ↗</a>:null;
function StateChip({s,k}){
 return <span className={"q-state "+(s.accepted?"q-accepted":"q-gap")} title={s.accepted?labels[k]+": accepted minimum":s.reason}>{s.accepted?"✓":"—"} {k==="parent"?"Q":k==="gas"?"gas":k==="water"?"water":"SQH"}</span>;
}
const OutcomeTable = React.memo(function OutcomeTable({selected,setSelected}){
 const [metric,setMetric]=useState("ea");
 const rows=atlas.map(q=>{const en=energies(q);const p=redoxPotentials.find(x=>x.molecules.includes(q.id));const diff=q.transforms["gas:water"];const comp=comparison(q,"gas","water");return {q,en,p,diff,comp};});
 const field=r=>metric==="ea"?r.en.ea:metric==="pcm"?r.en.pcm:metric==="geometry"?r.diff?.heavyRmsd??null:r.comp?.l1??null;
 const max=Math.max(...rows.map(r=>Math.abs(field(r)??0)),1e-10);
 return <section className="panel q-panel">
  <div className="q-title-row"><div><h2>1 · Compare eight quinone scaffolds</h2><p>Matched chemistry, same computational method family. Click a row to inspect its atom-level response. Rejected or absent states stay blank.</p></div><button className="q-btn" onClick={()=>download("quinone-dft-response-summary.csv",csv([["Scaffold","gas electronic EA eV","PCM-water minus gas electronic total kJ/mol","matched heavy nuclei RMSD Å","sum absolute common-nucleus Mulliken spin changes","review one-electron aqueous mV"],...rows.map(r=>[r.q.name,r.en.ea,r.en.pcm,r.diff?.heavyRmsd,r.comp?.l1,r.p?.value])]),"text/csv")}><Download size={15}/> Summary CSV</button></div>
  <label className="q-field">Bar metric <select value={metric} onChange={e=>setMetric(e.target.value)}><option value="ea">Gas electronic affinity (eV)</option><option value="pcm">PCM water − gas electronic total (kJ/mol)</option><option value="geometry">Gas → water heavy-nucleus RMSD (Å)</option><option value="spin">Gas → water common-atom Σ|Δspin| (e)</option></select></label>
  <p className="q-muted">{metric==="ea"?"E(Q, gas) − E(SQ⁻, gas), both optimized minima. Positive is favorable electronic attachment under this isolated-molecule convention. No zero-point or thermal correction.":metric==="pcm"?"E(SQ⁻, water PCM) − E(SQ⁻, gas); includes field polarization and geometry relaxation. Computational grids differ. Not a Gibbs solvation free energy.":metric==="geometry"?"Proper rigid alignment on common heavy nuclei; not a trajectory or an internal strain energy.":"Mulliken spin-population change summed in absolute value over matched atoms; basis dependent and not an electron-transfer probability."}</p>
  <div className="q-scroll"><table className="q-table"><thead><tr><th>Quinone</th><th>Archived minima</th><th>Selected comparison</th><th>Aqueous review E°′ (mV)</th></tr></thead><tbody>{rows.map(r=><tr key={r.q.id} className={r.q.id===selected?"q-chosen":""}><td><button className="q-name" onClick={()=>setSelected(r.q.id)}>{r.q.name}<ArrowRight size={13}/></button></td><td><div className="q-chips">{order.map(k=><StateChip key={k} s={r.q.states[k]} k={k}/>)}</div></td><td><div className="q-bar-cell"><div className="q-bar"><i style={{width:Math.abs(field(r)??0)/max*100+"%",background:(field(r)??0)<0?"#e5a663":"#2986aa"}}/></div><b>{fmt(field(r),metric==="pcm"?1:3)}</b></div></td><td>{r.p?<a href={sources[r.p.source].url} title={r.p.conditions+" · "+r.p.note} target="_blank" rel="noreferrer">{r.p.value>0?"+":""}{r.p.value} ↗</a>:"not sourced"}</td></tr>)}</tbody></table></div>
  <div className="q-note"><Info size={16}/> Gas electronic affinities and aqueous one-electron potentials are distinct observables with different reference states; the table never converts one into the other. No aqueous neutral-quinone DFT reference, proton reference, ensemble, free energy or transition state is available here.</div>
 </section>;
}
);
function PositionPane({s,positions,other,otherState,sharedCenter,highlight,setHighlight,hideH,spin,angle,setAngle,mode,modeSign,rot,phase,amp,title}) {
 const drag=useRef(null);
 const points=positions.map((p,i)=>{
   let v=mode?mode.d.slice(i*3,i*3+3):[0,0,0];
   if(rot&&mode) v=rotate(v,rot);
   return p.map((x,j)=>x+v[j]*phase*amp*modeSign);
 });
 const center=sharedCenter;
 // common fixed physical scale across panels; extent determined up-stream via shared center.
 const project=p=>{
  let [x,y,z]=p.map((v,j)=>v-center[j]),[ax,ay]=angle;
  let x1=x*Math.cos(ay)+z*Math.sin(ay),z1=-x*Math.sin(ay)+z*Math.cos(ay);
  return [240+x1*31,165-(y*Math.cos(ax)-z1*Math.sin(ax))*31,y*Math.sin(ax)+z1*Math.cos(ax)];
 };
 const pp=points.map(project), gp=other?.map(project);
 const items=[...s.bonds.filter(b=>!hideH||s.symbols[b.a]!=="H"&&s.symbols[b.b]!=="H").map((b,i)=>({k:"b"+i,b,z:(pp[b.a][2]+pp[b.b][2])/2})),...s.symbols.map((el,i)=>({k:"a"+i,el,i,z:pp[i][2]})).filter(x=>!hideH||x.el!=="H")].sort((a,b)=>a.z-b.z);
 return <div className="q-pane">
  <div className="q-pane-header"><b>{title}</b><span>charge {s.charge} · multiplicity {s.multiplicity}</span></div>
  <svg role="img" aria-label={title+" aligned molecular geometry"} viewBox="0 0 480 330" className="q-molecule" onPointerDown={e=>{drag.current=[e.clientX,e.clientY,...angle];e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{if(drag.current)setAngle([drag.current[2]+(e.clientY-drag.current[1])*.009,drag.current[3]+(e.clientX-drag.current[0])*.009]);}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>
    {gp&&otherState&&<g opacity=".35" stroke="#e9ab5f" strokeWidth="2.5" fill="none">{otherState.bonds.filter(b=>!hideH||otherState.symbols[b.a]!=="H"&&otherState.symbols[b.b]!=="H").map((b,i)=><line key={i} x1={gp[b.a][0]} y1={gp[b.a][1]} x2={gp[b.b][0]} y2={gp[b.b][1]}/>)}{gp.map((p,i)=>hideH&&otherState.symbols[i]==="H"?null:<circle key={i} cx={p[0]} cy={p[1]} r="5"/>)}</g>}
    {items.map(x=>x.b?<line key={x.k} x1={pp[x.b.a][0]} y1={pp[x.b.a][1]} x2={pp[x.b.b][0]} y2={pp[x.b.b][1]} stroke="#7890a8" strokeWidth={x.b.order===2?5:3} strokeLinecap="round"/>:<g key={x.k} onPointerDown={e=>{e.stopPropagation();setHighlight(x.i);}} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setHighlight(x.i);}}} tabIndex="0" className="q-atom" role="button" aria-label={"Select "+atomName(x.el,x.i)}>
     {spin&&s.spin&&<circle cx={pp[x.i][0]} cy={pp[x.i][1]} r={8+Math.sqrt(Math.abs(s.spin[x.i]))*25} fill={spinColor(s.spin[x.i])} opacity=".22"/>}
     <circle cx={pp[x.i][0]} cy={pp[x.i][1]} r={x.el==="H"?6:10} stroke={highlight===x.i?"#fff1a4":"#1e3347"} strokeWidth={highlight===x.i?3:1} fill={spin&&s.spin?spinColor(s.spin[x.i]):atomColors[x.el]||"#be9abc"} />
     <text x={pp[x.i][0]} y={pp[x.i][1]+3.5} textAnchor="middle" fontSize={x.el==="H"?6.3:8.7} fontWeight="700" fill="#13283a">{atomName(x.el,x.i)}</text>
    </g>)}
  </svg>
  <small>{stateLink(s)} · {s.method} · {s.symbols.length} nuclei</small>
 </div>;
}
const AtomStats = React.memo(function AtomStats({q,comp,a,b,highlight,setHighlight}){
 const A=q.states[a],B=q.states[b];
 const by=comp.rows, row=by[highlight];
 const sort=[...by].sort((x,y)=>comp.l1!==null?Math.abs(y.delta)-Math.abs(x.delta):y.d-x.d);
 const bonds=[...comp.bonds].sort((x,y)=>Math.abs(y.delta)-Math.abs(x.delta)).slice(0,8);
 return <div className="q-detail-columns"><div>
  <h3>Atom correspondence · {by.length} common nuclei</h3>
  {row?<div className="q-focus">Selected {atomName(row.el,row.i)}: <b>{fmt(row.d)} Å</b> displacement after alignment · spin {fmt(row.a)} → {fmt(row.b)} e{row.delta!==null?" ("+sign(row.delta)+" e)":""}</div>:<div className="q-focus">Selected atom is the added proton, excluded from common-nucleus metrics.</div>}
  <div className="q-atom-list"><table className="q-table"><thead><tr><th>Atom</th><th>Shift Å</th><th>Spin A (e)</th><th>Spin B (e)</th><th>Δ spin</th></tr></thead><tbody>{sort.map(r=><tr key={r.i} className={r.i===highlight?"q-chosen":""}><td><button className="q-name" onClick={()=>setHighlight(r.i)}>{atomName(r.el,r.i)}</button></td><td>{fmt(r.d)}</td><td>{fmt(r.a)}</td><td>{fmt(r.b)}</td><td style={{color:r.delta<0?"#ad4545":"#187889"}}>{sign(r.delta)}</td></tr>)}</tbody></table></div>
  <p className="q-muted">Mulliken spin is a signed population from α−β density, not charge, a probability or reactivity. Negative values can reflect spin polarization. Closed-shell data carry no spin-population vector. Added proton is separate.</p>
 </div><div><h3>Bond-length response</h3><p className="q-muted">Largest 8 changes among matched topological bonds. These are lengths, not bond energies or reaction barriers.</p><div className="q-scroll"><table className="q-table"><thead><tr><th>Bond</th><th>A (Å)</th><th>B (Å)</th><th>Δ Å</th></tr></thead><tbody>{bonds.map(x=><tr key={x.a+":"+x.b}><td><button className="q-name" onClick={()=>setHighlight(x.a)}>{atomName(q.commonSymbols[x.a],x.a)}–{atomName(q.commonSymbols[x.b],x.b)}</button></td><td>{fmt(x.from)}</td><td>{fmt(x.to)}</td><td>{sign(x.delta)}</td></tr>)}</tbody></table></div>
  <h3>Signed elemental spin sums</h3><table className="q-table"><thead><tr><th>Element</th><th>A (e)</th><th>B (e)</th></tr></thead><tbody>{comp.elements.map(el=><tr key={el}><td>{el}</td><td>{fmt(comp.groupsA?.[el])}</td><td>{fmt(comp.groupsB?.[el])}</td></tr>)}</tbody></table>
  {B.protonatedOxygen!==null&&B.protonatedOxygen!==undefined&&<p className="q-focus">B adds H to {atomName("O",B.protonatedOxygen)} (one archived O-protonated tautomer).</p>}
  {A.protonatedOxygen!==null&&A.protonatedOxygen!==undefined&&<p className="q-focus">A adds H to {atomName("O",A.protonatedOxygen)} (one archived O-protonated tautomer).</p>}
 </div></div>;
}
);
const ModeMatrix = React.memo(function ModeMatrix({A,B,mat,ia,ib,setIA,setIB,playing,setPlaying}){
 const W=480,H=400,margin=34,cellX=(W-margin-12)/B.modes.length,cellY=(H-margin-16)/A.modes.length;
 const score=mat.score[ia]?.[ib]??0;
 return <section className="panel q-panel"><div className="q-title-row"><div><h2>3 · Compare actual normal-mode directions</h2><p>Frequency rank alone does not identify the same motion. Click a matrix cell to compare its mass-weighted, sign-invariant displacement overlap.</p></div><button className="q-btn" onClick={()=>download("matched-mode-overlap.csv",csv([["A mode cm^-1 / B mode cm^-1",...B.modes.map(m=>m.cm)],...mat.square.map((r,i)=>[A.modes[i].cm,...r])]),"text/csv")}><Download size={14}/> Matrix CSV</button></div>
  <div className="q-mode-grid"><div>
   <svg className="q-mode-matrix" role="img" aria-label="Squared normal-mode overlap matrix: rows A and columns B" viewBox={`0 0 ${W} ${H}`}>
    {mat.square.flatMap((r,i)=>r.map((v,j)=><rect key={i+":"+j} x={margin+j*cellX} y={12+i*cellY} width={cellX+.15} height={cellY+.15} fill={`hsl(${207-45*v} ${30+54*v}% ${15+55*v}%)`} onClick={()=>{setIA(i);setIB(j);}}><title>A {i+1} ({A.modes[i].cm} cm⁻¹) / B {j+1} ({B.modes[j].cm} cm⁻¹): {fmt(v)}</title></rect>))}
    <rect pointerEvents="none" x={margin+ib*cellX} y={12+ia*cellY} width={cellX} height={cellY} stroke="#ffc95b" strokeWidth="2" fill="none"/>
    <text x={W/2} y={H-5} textAnchor="middle">State B modes 1–{B.modes.length} →</text>
    <text transform={`translate(13,${H/2}) rotate(-90)`} textAnchor="middle">State A modes 1–{A.modes.length} →</text>
   </svg><div className="q-matrix-key"><span>0 · orthogonal</span><i/><span>1 · same direction up to sign</span></div>
  </div><div>
   <div className="q-controls"><label className="q-field">A mode<select value={ia} onChange={e=>{const n=Number(e.target.value);setIA(n);setIB(bestMode(mat.score[n]));}}>{A.modes.map((m,i)=><option key={i} value={i}>#{i+1} · {m.cm} cm⁻¹</option>)}</select></label><label className="q-field">B mode<select value={ib} onChange={e=>setIB(Number(e.target.value))}>{B.modes.map((m,i)=><option key={i} value={i}>#{i+1} · {m.cm} cm⁻¹</option>)}</select></label></div>
   <div className="q-kpis"><div><span>Squared overlap</span><b>{fmt(score*score,4)}</b></div><div><span>Frequency shift B − A</span><b>{sign(B.modes[ib].cm-A.modes[ia].cm,1)} cm⁻¹</b></div></div>
   <button className="q-btn" onClick={()=>setIB(bestMode(mat.score[ia]))}>Highest-overlap B mode</button>
   <button className="q-btn" onClick={()=>{setPlaying(true);document.getElementById("q-structure").scrollIntoView({behavior:"smooth"});}}><Play size={14}/> Animate selected pair ↑</button>
   <p className="q-formula">Oᵢⱼ = |(M½uᵢ) · (M½Rvⱼ)|² / (‖M½uᵢ‖² ‖M½Rvⱼ‖²)</p>
   {mat.projected&&<div className="q-note"><Info size={16}/> Different atom counts: both modes are projected onto the common nuclei and individually normalized. Thus this is not an orthogonal transform between complete mode bases; correspondence is not one-to-one.</div>}
   <p className="q-muted">The matrix discards arbitrary mode sign; selected animations flip B's sign to match A. Degenerate or mixed modes can rotate into each other. A large overlap is a similarity metric, not proof of a uniquely tracked vibrational eigenstate. No IR intensity or kinetic rate is derived.</p>
  </div></div>
 </section>
}
);
export default function QuantumLab({onSelect}){
 const id0=atlas.some(q=>q.id===readParam("qdft"))?readParam("qdft"):"amino-sq";
 const [id,setId]=useState(id0);
 const q=atlas.find(q=>q.id===id);
 const allowed=order.filter(k=>q.states[k].accepted);
 const [a,setA]=useState(()=>allowed.includes(readParam("qa"))?readParam("qa"):allowed.includes("gas")?"gas":allowed[0]);
 const [b,setB]=useState(()=>allowed.includes(readParam("qb"))&&readParam("qb")!==a?readParam("qb"):allowed.includes("water")&&a!=="water"?"water":allowed.find(k=>k!==a));
 const [angle,setAngle]=useState([-.25,.2]),[hideH,setHideH]=useState(true),[spin,setSpin]=useState(true),[overlay,setOverlay]=useState(false),[highlight,setHighlight]=useState(0),[ia,setIA]=useState(0),[ib,setIB]=useState(0),[playing,setPlaying]=useState(false),[amp,setAmp]=useState(.25),[phase,setPhase]=useState(0);
 const aa=allowed.includes(a)?a:allowed[0],bb=allowed.includes(b)&&b!==aa?b:allowed.find(k=>k!==aa);
 const A=q.states[aa],B=q.states[bb];
 const comp=useMemo(()=>comparison(q,aa,bb),[id,aa,bb]);
 const mat=useMemo(()=>modeOverlap(q,aa,bb),[id,aa,bb]);
 const ai=Math.min(ia,A.modes.length-1),bi=Math.min(ib,B.modes.length-1);
 const modeSign=mat.score[ai][bi]<0?-1:1;
 const changeId=useCallback(v=>{setId(v);setHighlight(0);setIA(0);setIB(0);setPlaying(false);},[]);
 useEffect(()=>{writeParams({qdft:id,qa:aa,qb:bb});setIA(0);setIB(bestMode(mat.score[0]));setPlaying(false);setPhase(0);},[id,aa,bb]);
 useEffect(()=>{if(!playing){setPhase(0);return;}let timer;const start=performance.now();const animate=t=>{setPhase(Math.sin((t-start)/400));timer=requestAnimationFrame(animate);};timer=requestAnimationFrame(animate);return()=>cancelAnimationFrame(timer);},[playing]);
 const ea=energies(q);
 const heavy=A.positions.filter((_,i)=>q.commonSymbols[i] && q.commonSymbols[i]!=="H"),sharedCenter=heavy.reduce((a,p)=>p.map((v,j)=>a[j]+v/heavy.length),[0,0,0]);
 return <div className="content-page q-lab">
  <div className="q-hero"><div><p className="eyebrow">Matched nuclear coordinates · response under changed charge / solvent</p><h1>Quantum response atlas</h1><p>Explore how eight quinone scaffolds reorganize between an oxidized quinone, gas-phase semiquinone, implicit-water radical and one O-protonated tautomer. These 30 accepted archived minima come from the existing DFT library, not a new simulation or experiment.</p><div className="q-chips"><span>8 matched scaffold identities</span><span>30 accepted minima</span><span>2 failed minima excluded</span></div></div><Atom size={62}/></div>
  <OutcomeTable selected={id} setSelected={changeId}/>
  <section className="panel q-panel" id="q-structure"><div className="q-title-row"><div><h2>2 · Inspect two matched molecular states</h2><p>Aligned heavy nuclei in a shared coordinate orientation. Drag either model to rotate both. Select an atom to explain local redistribution.</p></div><button className="q-btn" onClick={()=>onSelect(q.id)}>Open original molecule <ArrowRight size={15}/></button></div>
  <div className="q-controls"><label className="q-field">Scaffold<select value={id} onChange={e=>changeId(e.target.value)}>{atlas.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label className="q-field">State A<select value={aa} onChange={e=>setA(e.target.value)}>{order.map(k=><option key={k} value={k} disabled={!q.states[k].accepted||k===bb}>{labels[k]}{!q.states[k].accepted?" (unavailable)":""}</option>)}</select></label><label className="q-field">State B<select value={bb} onChange={e=>setB(e.target.value)}>{order.map(k=><option key={k} value={k} disabled={!q.states[k].accepted||k===aa}>{labels[k]}{!q.states[k].accepted?" (unavailable)":""}</option>)}</select></label><button className="q-btn" onClick={()=>{setA(bb);setB(aa)}}>Swap A ↔ B</button></div>
  <div className="q-chips">{order.map(k=><StateChip key={k} s={q.states[k]} k={k}/>)}</div>{order.filter(k=>!q.states[k].accepted).map(k=><p className="q-muted" key={k}>{labels[k]}: {q.states[k].reason} · {stateLink(q.states[k])}</p>)}
  <div className="q-kpis"><div><span>Matched nuclei</span><b>{q.commonSymbols.length}</b></div><div><span>Heavy atom aligned RMSD</span><b>{fmt(comp.tr.heavyRmsd)} Å</b></div><div><span>Common atom aligned RMSD</span><b>{fmt(comp.tr.commonRmsd)} Å</b></div><div><span>Σ|Δspin|, common nuclei</span><b>{comp.l1!==null?fmt(comp.l1)+" e":"unavailable"}</b></div></div>
  <div className="q-view-toggles"><label><input type="checkbox" checked={!hideH} onChange={e=>setHideH(!e.target.checked)}/> Hydrogens</label><label><input type="checkbox" checked={spin} onChange={e=>setSpin(e.target.checked)}/> Spin colors</label><label><input type="checkbox" checked={overlay} onChange={e=>setOverlay(e.target.checked)}/> Overlay other minimum</label><button className="q-btn" onClick={()=>setAngle([-.25,.2])}><RotateCcw size={13}/> Reset view</button><button className="q-btn" onClick={()=>setPlaying(!playing)}>{playing?<Pause size={14}/>:<Play size={14}/>} {playing?"Pause":"Animate selected modes"}</button><label>Amplitude <input type="range" min=".05" max=".5" step=".05" value={amp} onChange={e=>setAmp(+e.target.value)}/>{amp.toFixed(2)} Å</label></div>
  <div className="q-views">
   <PositionPane s={A} positions={A.positions} other={overlay?comp.pb:null} otherState={B} sharedCenter={sharedCenter} highlight={highlight} setHighlight={setHighlight} hideH={hideH} spin={spin} angle={angle} setAngle={setAngle} mode={playing?A.modes[ai]:null} modeSign={1} phase={phase} amp={amp} title={"A · "+labels[aa]}/>
   <PositionPane s={B} positions={comp.pb} other={overlay?A.positions:null} otherState={A} sharedCenter={sharedCenter} highlight={highlight} setHighlight={setHighlight} hideH={hideH} spin={spin} angle={angle} setAngle={setAngle} mode={playing?B.modes[bi]:null} rot={comp.tr.r} modeSign={modeSign} phase={phase} amp={amp} title={"B · "+labels[bb]}/>
  </div>
  <p className="q-muted">Positive spin cyan; negative spin coral. Halo radius encodes |population| nonlinearly. Amber overlay is the other optimized minimum. Normal-mode playback uses matched phases, arbitrary amplitude and slow visual speed (not a real molecular clock, path or energy-conserving trajectory). The projection is drawn from archived 3D coordinates, with a fixed scale.</p>
  <div className="q-note"><Info size={16}/> For this scaffold: gas electronic affinity {ea.ea===null?"unavailable":fmt(ea.ea)+" eV"}; relaxed PCM-minus-gas electronic difference {ea.pcm===null?"unavailable":sign(ea.pcm,1)+" kJ/mol"}. No energy difference between different proton counts is interpreted as pKa, and no incompatible condition is substituted.</div>
  <AtomStats q={q} comp={comp} a={aa} b={bb} highlight={highlight} setHighlight={setHighlight}/>
  <button className="q-btn" onClick={()=>download("matched-nuclei-"+id+"-"+aa+"-"+bb+".csv",csv([["Atom","Element","aligned displacement A","spin A (e)","spin B (e)","spin delta (e)"],...comp.rows.map(x=>[x.i+1,x.el,x.d,x.a,x.b,x.delta])]),"text/csv")}><Download size={14}/> Export atom response CSV</button>
  </section>
  <ModeMatrix A={A} B={B} mat={mat} ia={ai} ib={bi} setIA={setIA} setIB={setIB} playing={playing} setPlaying={setPlaying} amp={amp} setAmp={setAmp}/>
  <VibrationLab q={q} a={aa} b={bb} ai={ai} bi={bi} setIA={setIA} setIB={setIB} setHighlight={setHighlight} changeId={changeId} setPlaying={setPlaying}/>
  <section className="panel q-panel"><h2>What these calculations are (and aren't)</h2><p>Accepted optimized PBE0/def2-SVPD structures and harmonic modes, with density fitting, are taken from the atlas' archived calculations. Gas-phase and IEF-PCM water (dielectric ≈78.36) may differ in both geometry and self-consistent electronic state. The model does not include explicit solvent, protein, finite-temperature ensembles, proton chemical potential, activation barriers, or actual biochemical rates. A bond-length or Mulliken-spin shift does not specify electrophilicity, a Fukui function, or detoxification. The O-protonated state is one tautomer only. Failed optimizations are not interpolated.</p><p>Atom numbering is preserved by the parent→radical graph construction and O-protonation appends one H. Pairwise rigid alignments use a proper rotation on the common heavy nuclei. Mode analysis uses standard-mass weighting of the archived normalized Cartesian mode displacements. Raw states include their own method and convergence metadata. <a href="https://github.com/InquilineKea/biomolecule-atlas/tree/main/scripts/quantum" target="_blank" rel="noreferrer">Reproducible source and derived-data script ↗</a></p></section>
 </div>;
}
