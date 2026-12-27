import test from "node:test";
import assert from "node:assert/strict";
import {
  simulate,
  defaultParams,
  comtRate,
  transition,
  rates,
} from "../src/kinetics.js";
import { decayRows, comtRows } from "../src/data/evidence.js";
const near = (a, b, tol = 1e-10) =>
  assert.ok(Math.abs(a - b) < tol, `${a} != ${b}`);
for (const d of decayRows)
  test(d.id + " reproduces measured half-life and exponential decay", () => {
    const r = simulate(
      { ...defaultParams, halfLife: d.halfLife, time: d.halfLife * 3 },
      300,
    );
    for (const row of r.rows)
      near(row.values[0], Math.exp((-Math.LN2 * row.time) / d.halfLife));
    near(r.rows[100].values[0], 0.5);
    near(r.rows.at(-1).values[5], 0.875);
    assert.ok(r.massError < 1e-10);
  });
test("time zero and zero input have defined results", () => {
  const r = simulate({ ...defaultParams, initial: 0, time: 0, halfLife: 42 });
  assert.equal(r.massError, 0);
  assert.ok(r.rows.every((x) => x.values.every((v) => v === 0)));
  const t = transition({ ...defaultParams, halfLife: 42 }, 0);
  near(t[0][0], 1);
  near(t[1][0], 0);
});
test("GSH and nucleophile units are molar in second-order rates", () => {
  const r = rates({
    ...defaultParams,
    halfLife: 42,
    kGSH: 100,
    gsh: 1,
    kAdduct: 200,
    nucleophile: 10,
  });
  near(r.gsh, 0.1);
  near(r.adduct, 0.002);
});
test("competing irreversible sinks agree with analytic branching fractions", () => {
  const p = {
    ...defaultParams,
    halfLife: 42,
    kGSH: 200,
    gsh: 1,
    kAdduct: 100,
    nucleophile: 10,
    kRed: 0.1,
    time: 30,
  };
  const r = simulate(p),
    rr = r.rates,
    total = rr.loss + rr.red + rr.gsh + rr.adduct,
    last = r.rows.at(-1).values;
  near(last[0], Math.exp(-total * p.time));
  near(last[1], (rr.red / total) * (1 - last[0]));
  near(last[3], (rr.gsh / total) * (1 - last[0]));
  near(last[4], (rr.adduct / total) * (1 - last[0]));
});
test("cycling model preserves scaffold mass and non-negativity across supported extremes", () => {
  for (const halfLife of [3, 42, 756])
    for (const k of [0, 0.001, 1]) {
      const r = simulate({
        ...defaultParams,
        initial: 100,
        time: 7200,
        halfLife,
        kRed: k,
        kOx: k,
        kMethyl: k,
        kGSH: 10000,
        gsh: 10,
        kAdduct: 10000,
        nucleophile: 1000,
      });
      assert.ok(r.massError < 1e-6, r.massError);
      assert.ok(
        r.rows.every((row) =>
          row.values.every((v) => v >= -1e-12 && Number.isFinite(v)),
        ),
      );
    }
});
test("transition result is independent of output sampling interval", () => {
  const p = {
    ...defaultParams,
    halfLife: 732,
    time: 1800,
    kRed: 0.01,
    kOx: 0.005,
    kMethyl: 0.003,
    kGSH: 80,
    gsh: 0.2,
  };
  const a = simulate(p, 300),
    b = simulate(p, 50);
  a.rows
    .at(-1)
    .values.forEach((v, i) => near(v, b.rows.at(-1).values[i], 1e-9));
});
test("invalid parameters are rejected", () => {
  for (const value of [-1, NaN, Infinity])
    assert.throws(() =>
      simulate({ ...defaultParams, halfLife: 42, kGSH: value }),
    );
  for (const value of [0, -1, NaN, Infinity])
    assert.throws(() => simulate({ ...defaultParams, halfLife: value }));
  assert.throws(() => simulate({ ...defaultParams, halfLife: 42, gsh: 11 }));
  assert.throws(() => simulate({ ...defaultParams, halfLife: 42 }, 0));
});
test("COMT reaches half Vmax at Km, with correct volume conversion", () => {
  for (const c of comtRows) {
    const r = comtRate(c.km, c.km, c.vmax, 16.2);
    near(r.specific, c.vmax / 2);
    near(r.volumetric, ((c.vmax / 2) * 16.2) / 1000);
    near(comtRate(0, c.km, c.vmax).specific, 0);
  }
  assert.throws(() => comtRate(-1, 3, 9));
  assert.throws(() => comtRate(2, 0, 9));
});
