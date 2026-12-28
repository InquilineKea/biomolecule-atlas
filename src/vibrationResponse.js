// Bond-coordinate participation in archived Cartesian vibrational eigenvectors.
// Inputs are accepted optimized minima and their actual full modes, never
// interpolated coordinates. These are mass-normalized geometric projections,
// not dipole or polarizability derivatives, IR/Raman intensities or rate constants.
import {projectedMode,rotate} from "./redoxResponse.js";
export const MASS={H:1.00794,C:12.0107,N:14.0067,O:15.9994,S:32.065,F:18.9984,Cl:35.453};
const I=[[1,0,0],[0,1,0],[0,0,1]];
const dot=(a,b)=>a.reduce((s,x,j)=>s+x*b[j],0);
const length=a=>Math.sqrt(dot(a,a));
function unit(a){const norm=length(a);return norm>1e-14?a.map(x=>x/norm):null;}
export const bondKey=(i,j)=>[Math.min(i,j),Math.max(i,j)].join(":");
export function bondDirection(state,i,j){
 if(!state.positions||i===j||!state.positions[i]||!state.positions[j])return null;
 return unit(state.positions[j].map((x,k)=>x-state.positions[i][k]));
}
export function massMode(state,mode){
 const mass=state.symbols.map(x=>MASS[x]);
 if(mass.some(x=>!x)||mode.d.length!==3*mass.length)return null;
 const w=Array.from(mode.d,(v,k)=>v*Math.sqrt(mass[Math.floor(k/3)]));
 return unit(w);
}
// A bond-length gradient in the mass-weighted coordinate basis: (-rhat/sqrt(mi), +rhat/sqrt(mj)).
export function bondGradient(state,i,j){
 const r=bondDirection(state,i,j),mi=MASS[state.symbols[i]],mj=MASS[state.symbols[j]];
 if(!r||!mi||!mj)return null;
 const g=new Array(state.symbols.length*3).fill(0);for(let k=0;k<3;k++){g[3*i+k]=-r[k]/Math.sqrt(mi);g[3*j+k]=r[k]/Math.sqrt(mj);}
 return unit(g);
}
export function bondSpectrum(state,i,j){
 if(!state.accepted||!state.modes?.length)return null;
 const g=bondGradient(state,i,j);if(!g)return null;
 const rows=state.modes.map((mode,k)=>{
  const w=massMode(state,mode);
  if(!w)throw new Error("Unsupported/malformed mode");
  const projection=dot(g,w);
  return {index:k,cm:mode.cm,projection,raw:projection*projection};
 });
 const completeness=rows.reduce((a,r)=>a+r.raw,0);
 if(completeness<1e-12)return null;
 const modes=rows.map(r=>({...r,share:r.raw/completeness})),dominant=[...modes].sort((a,b)=>b.share-a.share||a.index-b.index);
 const centroid=modes.reduce((a,r)=>a+r.cm*r.share,0);
 // An effective number of contributing modes; invariant to eigenvector sign,
 // but not to rotation within a degenerate subspace. Use band aggregates for that.
 return {modes,dominant,completeness,centroid,effective:1/modes.reduce((a,r)=>a+r.share*r.share,0),maxShare:dominant[0].share};
}
export function commonBondRows(q,a,b,includeH=false){
 const A=q.states[a],B=q.states[b],n=q.commonSymbols.length;
 if(!A.accepted||!B.accepted)return [];
 const bB=new Map(B.bonds.map(x=>[bondKey(x.a,x.b),x]));
 return A.bonds.filter(x=>x.a<n&&x.b<n&&bB.has(bondKey(x.a,x.b))&&(includeH||[q.commonSymbols[x.a],q.commonSymbols[x.b]].every(el=>el!=="H"))).map(x=>{
  const i=Math.min(x.a,x.b),j=Math.max(x.a,x.b),key=bondKey(i,j),left=bondSpectrum(A,i,j),right=bondSpectrum(B,i,j);
  if(!left||!right)return null;
  const delta=right.centroid-left.centroid;
  const dA=length(A.positions[j].map((v,k)=>v-A.positions[i][k])),dB=length(B.positions[j].map((v,k)=>v-B.positions[i][k]));
  return {key,i,j,els:[q.commonSymbols[i],q.commonSymbols[j]],orderA:x.order,orderB:bB.get(key).order,left,right,delta,dA,dB};
 }).filter(Boolean);
}
export function bandShare(spectrum,lo,hi){
 if(!spectrum||!(lo<=hi))return null;
 return spectrum.modes.reduce((a,m)=>a+(m.cm>=lo&&m.cm<=hi?m.share:0),0);
}
export function orthonormalBasis(vectors,tol=1e-7){
 const basis=[];
 for(const v0 of vectors){
  const v=[...v0]; const original=length(v);
  if(original<=1e-14)continue;
  // Reorthogonalize to limit roundoff when projected common-atom vectors are dependent.
  for(let repeat=0;repeat<2;repeat++)for(const b of basis){const d=dot(v,b);for(let i=0;i<v.length;i++)v[i]-=d*b[i];}
  const norm=length(v);if(norm>tol*original)basis.push(v.map(x=>x/norm));
 }
 return basis;
}
export function spanOverlap(vA,vB){
 const A=orthonormalBasis(vA), B=orthonormalBasis(vB);
 if(!A.length||!B.length)return {rankA:A.length,rankB:B.length,trace:null,symmetric:null,retainedA:null,retainedB:null};
 const raw=A.reduce((s,a)=>s+B.reduce((u,b)=>u+dot(a,b)**2,0),0);
 const trace=Math.min(Math.min(A.length,B.length),Math.max(0,raw));
 return {rankA:A.length,rankB:B.length,trace,symmetric:trace/Math.max(A.length,B.length),retainedA:trace/A.length,retainedB:trace/B.length};
}
export function frequencyBandOverlap(q,a,b,midA,midB,half){
 const A=q.states[a],B=q.states[b],tr=q.transforms[a+":"+b];
 if(!tr||!A.accepted||!B.accepted||!Number.isFinite(half)||half<0)return null;
 const list=(state,mid)=>state.modes.map((m,i)=>({m,i})).filter(({m})=>Math.abs(m.cm-mid)<=half);
 const ma=list(A,midA),mb=list(B,midB);
 return {...spanOverlap(ma.map(({m})=>projectedMode(m,I,q.commonSymbols)),mb.map(({m})=>projectedMode(m,tr.r,q.commonSymbols))),a:ma.map(({i})=>i),b:mb.map(({i})=>i),projected:A.symbols.length!==B.symbols.length};
}
