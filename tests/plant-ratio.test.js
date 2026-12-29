import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compareMeans,chooseVisible} from '../public/library/plant-ratio-core.js';
const data=JSON.parse(readFileSync(new URL('../public/library/plant-root-metabolomics.json',import.meta.url),'utf8'));
test('source counts match all three assay and MSI groups',()=>{
 assert.deepEqual([0,1,2].map(i=>['MS1','MS2','MS3','MS4'].map(l=>data.filter(x=>x[0]===i&&x[2]===l).length)),[[14,17,11,469],[63,12,28,274],[21,0,3,103]]);
});
test('malic acid source mean and relative SD',()=>{
 const r=data.find(x=>x[1]==='NF07_Malic Acid OOO-TMS');const c=compareMeans(r[7],r[8],0,4);
 assert.ok(Math.abs(c.ratio-21.13)<.02);assert.ok(Math.abs(c.rsdA-118.1)<.1);assert.equal(c.sensitivity.low,0);
});
test('denominator crossing zero is unbounded, not deceptively finite',()=>{
 const c=compareMeans([10,1],[2,1],0,1);assert.equal(c.ratio,10);assert.equal(c.lowDenominator,true);assert.equal(c.sensitivity.high,null);
 assert.equal(compareMeans([10,0],[2,1],0,1).ratio,null);assert.equal(compareMeans([10,null],[2,1],0,1).ratio,null);
 assert.deepEqual(compareMeans([10,1],[2,1],1,1).sensitivity,{low:1,high:1});
});
test('selected record cannot remain visible after incompatible filtering',()=>{
 const a={},b={};assert.equal(chooseVisible(a,[b]),b);assert.equal(chooseVisible(a,[]),null);assert.equal(chooseVisible(a,[b,a]),a);
});
