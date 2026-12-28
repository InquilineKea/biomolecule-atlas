import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {energies,comparison,modeOverlap,rotate,dist,bestMode,HARTREE_EV,HARTREE_KJMOL} from "../src/redoxResponse.js";
const read=(p)=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const Q=read("../src/data/quantum.response.json");
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
test("quantum atlas retains all 32 archive states, rejecting unavailable minima and verifying hashes",()=>{
 assert.equal(Q.length,8);
 let okay=0;
 for(const q of Q) for(const [kind,s] of Object.entries(q.states)){
  if(s.source) {const f=readFileSync(new URL("../public/"+s.source,import.meta.url));assert.equal(createHash("sha256").update(f).digest("hex"),s.sha256);const raw=JSON.parse(f);assert.equal(s.accepted,raw.accepted);if(s.accepted){assert.deepEqual(s.positions,raw.positions);assert.deepEqual(s.modes,raw.modes);near(s.energyHartree,raw.energyHartree);}}
  if(s.accepted){okay++;assert.equal(s.symbols.length,q.commonSymbols.length+(kind==="neutral"?1:0));assert.deepEqual(s.symbols.slice(0,q.commonSymbols.length),q.commonSymbols);assert.equal(s.modes.length,3*s.symbols.length-6);if(kind==="neutral")assert.ok(s.bonds.some(b=>b.a===s.protonatedOxygen&&b.b===q.commonSymbols.length));}
  else assert.ok(!s.positions&&!s.modes&&!s.energyHartree);
 }
 assert.equal(okay,30);
});
test("electron affinity and apparent PCM energy differences are gated by same-scaffold accepted minima",()=>{
 for(const q of Q){let s=q.states,e=energies(q);if(s.parent.accepted&&s.gas.accepted)near(e.ea,(s.parent.energyHartree-s.gas.energyHartree)*HARTREE_EV);else assert.equal(e.ea,null);
  if(s.gas.accepted&&s.water.accepted)near(e.pcm,(s.water.energyHartree-s.gas.energyHartree)*HARTREE_KJMOL);else assert.equal(e.pcm,null);
 }
 assert.equal(energies(Q.find(q=>q.id==="dopac-sq")).ea,null);assert.equal(energies(Q.find(q=>q.id==="duro-sq")).pcm,null);
});
test("proper rotations, equal common atom RMSDs under reversal and preserved bond distances",()=>{
 for(const q of Q) for(const [key,tr] of Object.entries(q.transforms)){
  const [a,b]=key.split(":");const c=comparison(q,a,b);const r=comparison(q,b,a);
  near(c.tr.heavyRmsd,r.tr.heavyRmsd,1e-7);
  near(c.tr.commonRmsd,r.tr.commonRmsd,1e-7);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)near(tr.r.reduce((s,v)=>s+v[i]*v[j],0),i===j?1:0,1e-8);
  const R=tr.r,det=R[0][0]*(R[1][1]*R[2][2]-R[1][2]*R[2][1])-R[0][1]*(R[1][0]*R[2][2]-R[1][2]*R[2][0])+R[0][2]*(R[1][0]*R[2][1]-R[1][1]*R[2][0]);near(det,1,1e-8);
  near(Math.sqrt(c.rows.reduce((s,x)=>s+x.d*x.d,0)/c.rows.length),tr.commonRmsd,1e-7);
  for(const x of c.bonds)near(x.to,dist(q.states[b].positions[x.a],q.states[b].positions[x.b]),1e-8);
  if(c.l1!==null){near(c.l1,r.l1);near(c.rows.reduce((s,x)=>s+x.delta,0),q.states[b].spin.slice(0,c.rows.length).reduce((s,x)=>s+x,0)-q.states[a].spin.slice(0,c.rows.length).reduce((s,x)=>s+x,0));}
 }
});
test("normal-mode similarity is bounded, symmetric under reversal and supports unequal atom counts",()=>{
 for(const q of Q)for(const key of Object.keys(q.transforms)){
  const [a,b]=key.split(":");const m=modeOverlap(q,a,b),r=modeOverlap(q,b,a);
  assert.equal(m.square.length,q.states[a].modes.length);assert.equal(m.square[0].length,q.states[b].modes.length);
  assert.equal(m.projected,q.states[a].symbols.length!==q.states[b].symbols.length);
  for(let i=0;i<m.square.length;i++)for(let j=0;j<m.square[i].length;j++){const v=m.square[i][j];assert.ok(v>=0&&v<=1);near(v,r.square[j][i],1e-8);}
 }
 assert.equal(bestMode([0.2,-0.95,0.91]),1);
});
test("same-shape identical modes have unit overlap; sign reversal preserves square",()=>{
 const q={commonSymbols:["C","O"],states:{a:{symbols:["C","O"],modes:[{d:[1,0,0,0,1,0]}]},b:{symbols:["C","O"],modes:[{d:[-1,0,0,0,-1,0]}]}},transforms:{"a:b":{r:[[1,0,0],[0,1,0],[0,0,1]]}}};
 const m=modeOverlap(q,"a","b");near(m.score[0][0],-1);near(m.square[0][0],1);
});
