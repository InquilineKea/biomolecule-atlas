// Matched-nucleus comparisons of archived static DFT results.
export const labels={parent:"Neutral quinone · gas",gas:"Radical anion · gas",water:"Radical anion · PCM water",neutral:"O-protonated radical · PCM water"};
export const order=Object.keys(labels);
export const HARTREE_EV=27.211386245988;
export const HARTREE_KJMOL=2625.499638;
const masses={H:1.00794,C:12.0107,N:14.0067,O:15.9994,S:32.065,F:18.9984,Cl:35.453};
export const rotate=(p,r)=>r[0].map((_,j)=>p.reduce((s,x,i)=>s+x*r[i][j],0));
export const transform=(p,t)=>rotate(p,t.r).map((x,j)=>x+t.t[j]);
export const norm=p=>Math.hypot(...p);
export const dist=(a,b)=>norm(a.map((x,j)=>x-b[j]));
export function energies(q) {
 const s=q.states;
 return {
  ea:s.parent.accepted&&s.gas.accepted ? (s.parent.energyHartree-s.gas.energyHartree)*HARTREE_EV : null,
  pcm:s.gas.accepted&&s.water.accepted ? (s.water.energyHartree-s.gas.energyHartree)*HARTREE_KJMOL : null
 };
}
export function projectedMode(m,R,symbols) {
 const n=symbols.length;
 return Array.from({length:n},(_,i)=>rotate(m.d.slice(i*3,i*3+3),R).map(x=>x*Math.sqrt(masses[symbols[i]]||1))).flat();
}
const identity=[[1,0,0],[0,1,0],[0,0,1]];
export function modeOverlap(q,a,b) {
 const A=q.states[a], B=q.states[b], tr=q.transforms[a+":"+b];
 if (!tr) return null;
 const W=A.modes.map(m=>projectedMode(m,identity,q.commonSymbols));
 const V=B.modes.map(m=>projectedMode(m,tr.r,q.commonSymbols));
 const score=W.map(w=>V.map(v=>{
  const den=norm(w)*norm(v);
  return den>1e-12?Math.max(-1,Math.min(1,w.reduce((s,x,j)=>s+x*v[j],0)/den)):0;
 }));
 return {score,square:score.map(r=>r.map(x=>x*x)),projected:A.symbols.length!==B.symbols.length};
}
export function comparison(q,a,b) {
 const A=q.states[a],B=q.states[b],tr=q.transforms[a+":"+b];
 if (!tr) return null;
 const pb=B.positions.map(p=>transform(p,tr));
 const rows=q.commonSymbols.map((el,i)=>({i,el,d:dist(A.positions[i],pb[i]),a:A.spin?.[i]??null,b:B.spin?.[i]??null,delta:A.spin&&B.spin?B.spin[i]-A.spin[i]:null}));
 const bonds=A.bonds.filter(x=>x.a<rows.length&&x.b<rows.length).map(x=>({
  ...x,from:dist(A.positions[x.a],A.positions[x.b]),to:dist(pb[x.a],pb[x.b]),
  delta:dist(pb[x.a],pb[x.b])-dist(A.positions[x.a],A.positions[x.b])}));
 const group=(s,els)=>s.spin?els.reduce((o,e)=>(o[e]=s.spin.reduce((n,x,i)=>n+(s.symbols[i]===e?x:0),0),o),{}):null;
 const els=[...new Set([...A.symbols,...B.symbols])];
 return {rows,bonds,pb,tr,groupsA:group(A,els),groupsB:group(B,els),elements:els,l1:A.spin&&B.spin?rows.reduce((s,r)=>s+Math.abs(r.delta),0):null};
}
export const bestMode=(row)=>row.reduce((best,x,i)=>x*x>row[best]*row[best]?i:best,0);
