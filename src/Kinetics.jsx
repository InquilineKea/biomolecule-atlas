import React, { useMemo, useState } from "react";
import { Button, Input, Switch } from "@devin/ds-kit";
import { Download, Info, RotateCcw } from "lucide-react";
import {
  allSources as sources,
  kineticConstants,
  decayRows,
  comtRows,
} from "./data/evidence";
import { simulate, defaultParams, poolNames, comtRate } from "./kinetics";
import { download, number, csv } from "./utils";
export const chartColors = [
  "#2674b9",
  "#bd7650",
  "#7761b4",
  "#2e9177",
  "#c34e62",
  "#778697",
];
export function SourceLink({ id }) {
  return (
    <a href={sources[id].url} target="_blank" rel="noreferrer">
      {sources[id].author}, {sources[id].year} ↗
    </a>
  );
}
export function RateTable({ molecule = null }) {
  const rows = molecule
    ? kineticConstants.filter((r) => r.molecules.includes(molecule.id))
    : kineticConstants;
  return (
    <div className="rate-table">
      <div className="section-heading">
        <div>
          <h3>
            {molecule ? "Curated kinetic data" : "Source-qualified constants"}
          </h3>
          <p>
            Conditions are part of the value. Kₘ, Vmax, kcat and disappearance k
            are not interchangeable.
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            download(
              "kinetic-constants.csv",
              csv([
                [
                  "parameter",
                  "value",
                  "reported_error",
                  "unit",
                  "status",
                  "molecules",
                  "conditions",
                  "source",
                  "notes",
                ],
                ...rows.map((r) => [
                  r.parameter,
                  r.value,
                  r.uncertainty ?? "",
                  r.unit,
                  r.status,
                  r.molecules.join(";"),
                  r.conditions,
                  sources[r.source].url,
                  r.note,
                ]),
              ]),
              "text/csv",
            )
          }
        >
          <Download size={14} />
          CSV
        </Button>
      </div>
      {rows.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Substrate / parameter</th>
                <th>Value</th>
                <th>Evidence</th>
                <th>Assay & interpretation</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <small>{r.molecules.join(", ")}</small>
                    <strong>{r.parameter}</strong>
                  </td>
                  <td className="numeric">
                    {number(r.value)}
                    {r.uncertainty != null && <> ± {number(r.uncertainty)}</>}
                    <span>{r.unit}</span>
                  </td>
                  <td>
                    <span className={"status " + r.status.toLowerCase()}>
                      {r.status}
                    </span>
                    <SourceLink id={r.source} />
                  </td>
                  <td>
                    <strong>{r.conditions}</strong>
                    <p>{r.note}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-inline">
          <Info size={19} />
          <div>
            <strong>No molecule-specific rate constant curated.</strong>
            <p>
              This is a data gap, not evidence of zero reactivity. No rates from
              other steroids are silently substituted.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
export function LineChart({
  rows,
  names = poolNames,
  yMax = 1,
  xLabel = "Time (s)",
  yLabel = "Concentration (µM)",
  band = null,
  point = null,
}) {
  const W = 820,
    H = 320,
    L = 65,
    R = 24,
    T = 22,
    B = 52;
  const xMax = rows.at(-1)?.time || 1,
    yTop = yMax || 1;
  const x = (t) => L + (t / xMax) * (W - L - R),
    y = (v) => H - B - (v / yTop) * (H - T - B);
  const line = (rs, index) =>
    rs
      .map(
        (r, i) =>
          `${i ? "L" : "M"}${x(r.time).toFixed(2)},${y(r.values[index]).toFixed(2)}`,
      )
      .join(" ");
  return (
    <div className="chart-wrap">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={names.join(", ") + " plotted against " + xLabel}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line
              x1={L}
              x2={W - R}
              y1={y(f * yTop)}
              y2={y(f * yTop)}
              className="grid-line"
            />
            <text x={L - 10} y={y(f * yTop) + 4} textAnchor="end">
              {number(f * yTop)}
            </text>
            <text x={x(f * xMax)} y={H - B + 22} textAnchor="middle">
              {number(f * xMax)}
            </text>
          </g>
        ))}
        <text x={W / 2} y={H - 8} textAnchor="middle">
          {xLabel}
        </text>
        <text
          transform={`translate(16,${H / 2}) rotate(-90)`}
          textAnchor="middle"
        >
          {yLabel}
        </text>
        {band && (
          <path
            d={
              band[0]
                .map((r, i) => `${i ? "L" : "M"}${x(r.time)},${y(r.values[0])}`)
                .join(" ") +
              band[1]
                .slice()
                .reverse()
                .map((r) => ` L${x(r.time)},${y(r.values[0])}`)
                .join("") +
              " Z"
            }
            fill={chartColors[0]}
            opacity=".12"
          />
        )}
        {names.map((n, i) => (
          <path
            key={n}
            d={line(rows, i)}
            fill="none"
            stroke={chartColors[i]}
            strokeWidth="2.5"
          />
        ))}
        {point && (
          <circle
            cx={x(point.x)}
            cy={y(point.y)}
            r="5"
            fill={chartColors[point.index || 0]}
            stroke="white"
            strokeWidth="2"
          />
        )}
      </svg>
      <div className="chart-legend">
        {names.map((n, i) => (
          <span key={n}>
            <i style={{ background: chartColors[i] }} />
            {n}
          </span>
        ))}
      </div>
    </div>
  );
}
function NumericControl({
  label,
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  unit,
  hint,
}) {
  return (
    <label className="numeric-control">
      <span>
        {label}
        <small>{unit}</small>
      </span>
      <input
        type="range"
        aria-label={label + " slider"}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      />
      <Input
        type="number"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          if (e.target.value !== "" && Number.isFinite(+e.target.value))
            onChange(Math.min(max, Math.max(min, +e.target.value)));
        }}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
}
export default function Kinetics({ onSelect }) {
  const [mode, setMode] = useState("quinone"),
    [compound, setCompound] = useState("e1q34"),
    [params, setParams] = useState(defaultParams),
    [uncertainty, setUncertainty] = useState(true),
    [comt, setComt] = useState("s2"),
    [substrate, setSubstrate] = useState(10),
    [enzyme, setEnzyme] = useState(16.2);
  const d = decayRows.find((x) => x.id === compound),
    p = { ...params, halfLife: d.halfLife };
  const result = useMemo(() => simulate(p), [compound, params]);
  const band = useMemo(
    () =>
      uncertainty
        ? [
            simulate({ ...p, halfLife: d.halfLife - d.error }).rows,
            simulate({ ...p, halfLife: d.halfLife + d.error }).rows,
          ]
        : null,
    [compound, params, uncertainty],
  );
  const set = (k, v) => setParams((old) => ({ ...old, [k]: v }));
  const assay = comtRows.find((x) => x.id === comt),
    rate = comtRate(substrate, assay.km, assay.vmax, enzyme);
  const comtChart = Array.from({ length: 161 }, (_, i) => ({
    time: i * 0.5,
    values: comtRows.map((c) => comtRate(i * 0.5, c.km, c.vmax).specific),
  }));
  return (
    <div className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">
            From chemical evidence to a transparent model
          </p>
          <h1>Kinetics workbench</h1>
          <p>
            Explore measured assays and ask what-if questions without turning
            assumptions into measurements.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() =>
            download(
              "kinetics-session.json",
              JSON.stringify(
                {
                  schemaVersion: 1,
                  model: mode,
                  compound,
                  parameters: p,
                  assumptions:
                    "All optional competing rates are illustrative, not fitted to Timblin.",
                  halfLifeSource: sources[d.source],
                  comt: { ...assay, substrate, enzyme },
                },
                null,
                2,
              ),
              "application/json",
            )
          }
        >
          <Download size={16} />
          Save parameters
        </Button>
      </div>
      <div className="tab-strip">
        <button
          onClick={() => setMode("quinone")}
          className={mode === "quinone" ? "active" : ""}
        >
          Quinone fate
        </button>
        <button
          onClick={() => setMode("comt")}
          className={mode === "comt" ? "active" : ""}
        >
          COMT assay kinetics
        </button>
      </div>
      {mode === "quinone" ? (
        <>
          <div className="callout">
            <Info size={18} />
            <p>
              <strong>Mechanistic sandbox, not a calibrated cell model.</strong>{" "}
              Only the aqueous disappearance half-life is anchored to an assay.
              Optional competition rates are assumptions. No predicted
              inflammation, cancer risk or safe dose.
            </p>
          </div>
          <div className="kinetics-grid">
            <aside className="parameter-panel">
              <h3>Starting quinone</h3>
              <label className="field">
                Measured substrate
                <select
                  value={compound}
                  onChange={(e) => {
                    const id = e.target.value;
                    setCompound(id);
                    set(
                      "time",
                      id === "cgenq" ? 30 : id === "e1q23" ? 180 : 1800,
                    );
                  }}
                >
                  {decayRows.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="measured-box">
                <span className="status measured">Measured</span>
                <strong>t½ = {d.reported}</strong>
                <p>37 °C · pH 7.4</p>
                <SourceLink id={d.source} />
              </div>
              <NumericControl
                label="Initial quinone"
                unit="µM"
                value={params.initial}
                max={100}
                step={0.1}
                onChange={(v) => set("initial", v)}
              />
              <NumericControl
                label="Duration"
                unit="s"
                value={params.time}
                min={1}
                max={7200}
                onChange={(v) => set("time", v)}
              />
              <label className="switch-label">
                <Switch
                  checked={uncertainty}
                  onCheckedChange={setUncertainty}
                  size="sm"
                />
                Show reported t½ variation
              </label>
              <h3 className="subheading">Optional competition</h3>
              <p className="muted">
                All rates below are <strong>assumed</strong>. Zero disables a
                pathway.
              </p>
              <NumericControl
                label="Reduction k′"
                unit="s⁻¹"
                value={params.kRed}
                max={1}
                step={0.001}
                onChange={(v) => set("kRed", v)}
                hint="Quinone → catechol; lumped enzymatic + chemical reduction."
              />
              <NumericControl
                label="Reoxidation k′"
                unit="s⁻¹"
                value={params.kOx}
                max={1}
                step={0.001}
                onChange={(v) => set("kOx", v)}
              />
              <NumericControl
                label="Methylation k′"
                unit="s⁻¹"
                value={params.kMethyl}
                max={1}
                step={0.001}
                onChange={(v) => set("kMethyl", v)}
                hint="Illustrative first-order sink; NOT the measured E2 COMT assay."
              />
              <NumericControl
                label="GSH addition k₂"
                unit="M⁻¹ s⁻¹"
                value={params.kGSH}
                max={10000}
                step={10}
                onChange={(v) => set("kGSH", v)}
              />
              <NumericControl
                label="Fixed GSH"
                unit="mM"
                value={params.gsh}
                max={10}
                step={0.1}
                onChange={(v) => set("gsh", v)}
              />
              <NumericControl
                label="Other addition k₂"
                unit="M⁻¹ s⁻¹"
                value={params.kAdduct}
                max={10000}
                step={10}
                onChange={(v) => set("kAdduct", v)}
              />
              <NumericControl
                label="Fixed nucleophile"
                unit="µM"
                value={params.nucleophile}
                max={1000}
                step={1}
                onChange={(v) => set("nucleophile", v)}
              />
              <Button
                variant="secondary"
                onClick={() =>
                  setParams({
                        ...defaultParams,
                        initial: params.initial,
                        time: params.time,
                      })
                }
              >
                <RotateCcw size={14} />
                Reset to measured decay only
              </Button>
            </aside>
            <div className="kinetics-output">
              <section className="panel">
                <div className="section-heading">
                  <div>
                    <h2>Where does the scaffold go?</h2>
                    <p>
                      {d.name} ·{" "}
                      {Object.entries(params).some(
                        ([k, v]) =>
                          [
                            "kRed",
                            "kOx",
                            "kMethyl",
                            "kGSH",
                            "kAdduct",
                          ].includes(k) && v > 0,
                      )
                        ? "Illustrative competing pathways"
                        : "Measured disappearance only"}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      download(
                        "quinone-trajectories.csv",
                        csv([
                          [
                            "time_s",
                            ...poolNames.map(
                              (n) => n.replaceAll(" ", "_") + "_uM",
                            ),
                          ],
                          ...result.rows.map((r) => [r.time, ...r.values]),
                        ]),
                        "text/csv",
                      )
                    }
                  >
                    <Download size={14} />
                    CSV
                  </Button>
                </div>
                <LineChart
                  rows={result.rows}
                  yMax={params.initial || 1}
                  band={band}
                />
                <p className="chart-note">
                  Shading varies the reported half-life by ± its reported error
                  only; it is not a confidence interval for the cellular model.
                </p>
                <div className="metric-row">
                  <div>
                    <small>Derived disappearance k</small>
                    <strong>
                      {number(result.rates.loss)} <span>s⁻¹</span>
                    </strong>
                  </div>
                  <div>
                    <small>Quinone remaining at {params.time} s</small>
                    <strong>
                      {number(result.rows.at(-1).values[0])} <span>µM</span>
                    </strong>
                  </div>
                  <div>
                    <small>Scaffold mass error</small>
                    <strong>
                      {result.massError.toExponential(1)} <span>µM</span>
                    </strong>
                  </div>
                </div>
              </section>
              <section className="panel">
                <h3>Try a controlled comparison</h3>
                <p>
                  Hold the quinone constant, then add competing sinks. These are
                  illustrative parameters, not measured physiological rates.
                </p>
                <div className="button-row">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setParams({
                        ...defaultParams,
                        initial: params.initial,
                        time: params.time,
                      })
                    }
                  >
                    Decay alone
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setParams({
                        ...defaultParams,
                        initial: params.initial,
                        time: params.time,
                        kGSH: 100,
                        gsh: 1,
                      })
                    }
                  >
                    Assumed GSH capture
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setParams({
                        ...defaultParams,
                        initial: params.initial,
                        time: params.time,
                        kRed: 0.01,
                        kOx: 0.005,
                        kMethyl: 0.003,
                      })
                    }
                  >
                    Assumed redox competition
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onSelect(d.id)}
                  >
                    Inspect {d.name} in 3D →
                  </Button>
                </div>
              </section>
              <section className="panel equations">
                <h3>Equations & boundaries</h3>
                <pre>{`dQ/dt = kox C − (kloss + kred + kGSH[GSH] + kNu[Nu]) Q\ndC/dt = kred Q − (kox + kmethyl) C\ndM/dt = kmethyl C\ndG/dt = kGSH[GSH] Q\ndA/dt = kNu[Nu] Q\ndL/dt = kloss Q\nQ + C + M + G + A + L = Q₀`}</pre>
                <p>
                  Q: quinone; C: catechol; M: methylated pool; G: GSH adduct; A:
                  other nucleophile adduct; L: other products. Concentrations
                  are µM; time is seconds. GSH and nucleophile inputs are
                  converted to molar concentrations in bimolecular rates.
                </p>
                <p>
                  One homogeneous compartment; fixed GSH and nucleophile
                  reservoirs; pseudo-first-order reduction and methylation; no
                  transport, cofactor depletion, explicit semiquinone/ROS, gene
                  regulation or DNA repair. Adduct pools are irreversible
                  bookkeeping, not chemically unique products. Loss of trappable
                  quinone is not necessarily detoxification.
                </p>
                <p>
                  Integration: constant-rate transition matrix via
                  uniformization and scaling/squaring; nonnegative pools and
                  scaffold mass conservation are checked automatically.
                </p>
              </section>
            </div>
          </div>
        </>
      ) : (
        <div className="kinetics-grid">
          <aside className="parameter-panel">
            <h3>Reproduce a measured assay</h3>
            <label className="field">
              Enzyme and substrate
              <select
                value={comt}
                onChange={(e) => {
                  setComt(e.target.value);
                  setEnzyme(
                    comtRows.find((r) => r.id === e.target.value)
                      .enzymeConcentration,
                  );
                }}
              >
                {comtRows.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.enzyme} · {r.substrate}
                  </option>
                ))}
              </select>
            </label>
            <NumericControl
              label="Substrate"
              unit="µM"
              value={substrate}
              max={80}
              step={0.1}
              onChange={setSubstrate}
            />
            <NumericControl
              label="Enzyme protein"
              unit="mg L⁻¹"
              value={enzyme}
              max={100}
              step={0.1}
              onChange={setEnzyme}
            />
            <p>
              1 mg L⁻¹ = 1 µg mL⁻¹. Protein concentration converts a specific
              activity into volumetric activity.
            </p>
            <SourceLink id="bai" />
          </aside>
          <div className="kinetics-output">
            <section className="panel">
              <h2>Substrate saturation</h2>
              <p>
                Wild-type recombinant human COMT. Apparent Michaelis–Menten
                curves at fixed 100 µM SAM.
              </p>
              <LineChart
                rows={comtChart}
                names={comtRows.map((c) => c.enzyme + " / " + c.substrate)}
                yMax={18}
                xLabel="Catechol estrogen (µM)"
                yLabel="Specific rate (nmol mg⁻¹ min⁻¹)"
                point={{
                  x: substrate,
                  y: rate.specific,
                  index: comtRows.indexOf(assay),
                }}
              />
              <div className="metric-row">
                <div>
                  <small>Apparent Kₘ</small>
                  <strong>
                    {assay.km} <span>µM</span>
                  </strong>
                </div>
                <div>
                  <small>Specific activity at [S]</small>
                  <strong>
                    {number(rate.specific)} <span>nmol mg⁻¹ min⁻¹</span>
                  </strong>
                </div>
                <div>
                  <small>Volumetric rate at [enzyme]</small>
                  <strong>
                    {number(rate.volumetric)} <span>µM min⁻¹</span>
                  </strong>
                </div>
              </div>
            </section>
            <section className="panel">
              <h3>Do not treat Vmax as kcat</h3>
              <p>
                v = Vmax [S] / (Kₘ + [S]). Volumetric v = specific v × enzyme
                protein (mg L⁻¹) / 1000. These are total O-methylation
                activities; regioisomer branching is not reconstructed.
              </p>
              <p>{sources.bai.detail}</p>
              <p>
                The table does not report confidence intervals. Cellular enzyme
                abundance, methyl donor availability and other substrates are
                unknown; this is not a cellular COMT flux prediction.
              </p>
            </section>
          </div>
        </div>
      )}
      <RateTable />
      <div className="callout warning">
        <Info size={18} />
        <p>
          <strong>Not yet parameterized:</strong> Estrogen CYP hydroxylation,
          spontaneous catechol oxidation, semiquinone cycling, molecule-specific
          GSH/DNA/protein addition, transport and in-vivo NQO1 competition.
          Missing numbers stay missing; CYP17A1 assay constants are included,
          but the steroid pathway network remains qualitative.
        </p>
      </div>
    </div>
  );
}
