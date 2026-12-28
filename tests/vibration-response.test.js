import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {bondSpectrum,commonBondRows,massMode,bondGradient,bandShare,spanOverlap,frequencyBandOverlap} from "../src/vibrationResponse.js";
const q=JSON.parse(readFileSync(new URL("../src/data/quantum.response.json",import.meta.url)));
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,a+" != "+b);
test("every accepted structure yields sign-invariant normalized bond-coordinate spectra",()=>{
 let count=0,min=Infinity,max=0;
 for(const x of q)for(const s of Object.values(x.states)){
  if(!s.accepted)continue;
  for(const b of s.bonds){
   const spec=bondSpectrum(s,b.a,b.b),reverse=bondSpectrum(s,b.b,b.a);
   assert.ok(spec&&spec.completeness>0.8&&spec.completeness<1.2,x.id+" "+spec?.completeness);
   near(spec.modes.reduce((a,r)=>a+r.share,0),1);
   near(spec.centroid,reverse.centroid);
   near(bandShare(spec,-Infinity,Infinity),1);near(bandShare(spec,4001,5000),0);
   assert.ok(spec.effective>=1-1e-9&&spec.effective<=s.modes.length+1e-7);
   assert.ok(spec.dominant[0].share>=spec.dominant.at(-1).share);
   const signFlip={...s,modes:s.modes.map(m=>({...m,d:m.d.map(v=>-v)}))};
   near(bondSpectrum(signFlip,b.a,b.b).centroid,spec.centroid);
   count++; min=Math.min(min,spec.completeness);max=Math.max(max,spec.completeness);
  }
 }
 assert.ok(count>500);console.log("Complete-state bond spectra",count,"completeness",min,max);
});
test("proper mass-normalized projection for two atoms and rigid rotation invariance",()=>{
 const state={accepted:true,symbols:["C","O"],positions:[[0,0,0],[2,0,0]],modes:[{cm:100,d:[-1,0,0,1,0,0]},{cm:500,d:[0,-1,0,0,1,0]}]};
 const s=bondSpectrum(state,0,1);near(s.centroid,100);near(s.modes[0].share,1);near(s.modes[1].share,0);
 const r={...state,positions:[[0,0,0],[0,2,0]],modes:state.modes.map(m=>({...m,d:[-m.d[1],m.d[0],m.d[2],-m.d[4],m.d[3],m.d[5]]}))};
 near(bondSpectrum(r,0,1).centroid,100);
 const w=massMode(state,state.modes[0]),g=bondGradient(state,0,1);near(w.reduce((a,x)=>a+x*x,0),1);near(g.reduce((a,x)=>a+x*x,0),1);
});
test("matched common-bond spectra reverse centroids and exclude added proton or H unless requested",()=>{
 for(const x of q)for(const key of Object.keys(x.transforms)){
  const [a,b]=key.split(":"),rows=commonBondRows(x,a,b),reverse=commonBondRows(x,b,a);
  assert.ok(rows.length>0);
  for(const r of rows){const s=reverse.find(v=>v.key===r.key);assert.ok(s);near(r.delta,-s.delta);assert.ok(!r.els.includes("H"));}
  assert.ok(commonBondRows(x,a,b,true).every(r=>r.j<x.commonSymbols.length));
 }
});
test("frequency subspace matching unchanged by sign flips or rotations inside basis and detects rank imbalance",()=>{
 const A=[[1,0,0],[0,1,0]],B=[[2,2,0],[-1,1,0],[-1,1,0]];
 const match=spanOverlap(A,B);near(match.symmetric,1);assert.equal(match.rankB,2);
 const miss=spanOverlap(A,[[0,0,1]]);near(miss.symmetric,0);
 const subset=spanOverlap(A,[[0,1,0]]);near(subset.symmetric,.5);near(subset.retainedA,.5);near(subset.retainedB,1);
 assert.equal(spanOverlap(A,[]).trace,null);
});
test("same-window band overlaps of actual modes are bounded and reversible including proton projection",()=>{
 for(const x of q)for(const key of Object.keys(x.transforms)){
 const [a,b]=key.split(":"),v=frequencyBandOverlap(x,a,b,1500,1450,120),r=frequencyBandOverlap(x,b,a,1450,1500,120);
 if(v.trace!==null){near(v.symmetric,r.symmetric);near(v.retainedA,r.retainedB);assert.ok(v.symmetric>=0&&v.symmetric<=1);}
 else assert.equal(r.trace,null);
 }
});
