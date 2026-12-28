// Shareable view state lives in the query string; every writer goes through here so
// independent components do not overwrite each other's parameters.
export const readParam = (key) =>
  typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get(key);

export function writeParams(values) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  for (const [k, v] of Object.entries(values))
    if (v === null || v === undefined || v === "" || v === false) url.searchParams.delete(k);
    else url.searchParams.set(k, String(v));
  window.history.replaceState({}, "", url);
}

// "o2=50,pH=7.1" <-> { o2: 50, pH: 7.1 }; only keys present in `defaults` are accepted.
export const encodeDiff = (state, defaults) =>
  Object.keys(defaults).filter((k) => state[k] !== defaults[k]).map((k) => `${k}=${state[k]}`).join(",");
export function decodeDiff(text, defaults) {
  const out = { ...defaults };
  for (const part of (text || "").split(",")) {
    const [k, v] = part.split("=");
    if (!(k in defaults) || v === undefined) continue;
    if (typeof defaults[k] === "number") { if (Number.isFinite(+v)) out[k] = +v; }
    else out[k] = v;
  }
  return out;
}

export const parseSelection = (text) => {
  const [type, id] = (text || "").split(":");
  return (type === "node" || type === "reaction") && id ? { type, id } : null;
};
