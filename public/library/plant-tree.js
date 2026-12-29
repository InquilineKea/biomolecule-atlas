// The living tree: one dot per reported molecule, on the family tree of the plants.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const canvas = $("wheel"), panel = $("side"), tip = $("wheel-tip");
  if (!canvas || !panel) return;
  const ctx = canvas.getContext("2d");
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[x]));
  const COLORS = ["#e76624", "#9887ef", "#0aac23", "#338ced", "#d28e05", "#e24d8b", "#6f8a7d"];
  const cur = JSON.parse($("data").textContent);
  const fam = Object.fromEntries(cur.fams.map((f) => [f.id, f.name]));
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nf = (n) => n.toLocaleString("en-US");
  const many = (n, one, more = one + "s") => nf(n) + " " + (n === 1 ? one : more);

  let D, nodes = [], leaves = [], dots, twins, byCid = new Map(), lineageNode = {};
  let sel = { type: "home" }, lit = null, paths = [], marked = new Set(), hover = null;
  let W = 0, H = 0, dpr = 1;
  const cam = { z: 1, rot: 0 }, goal = { z: 1, rot: 0 };
  const R0 = 0.315, COLS = 3, TAU = Math.PI * 2;
  let step = 0.07, grow = 0.015;

  /* ---------- layout: a sunflower of petals around a family tree ---------- */
  function layout() {
    const majors = new Set(["Mosses & liverworts", "Clubmosses & spikemosses", "Ferns & horsetails", "Gymnosperms", "Magnoliids", "Monocots", "Superrosids", "Superasterids"]);
    let height = 0;
    const walk = (raw, parent, major) => {
      const node = { parent, kids: [], major: majors.has(raw.n) ? raw.n : major, id: nodes.length };
      nodes.push(node);
      if (raw.c) {
        node.name = raw.n;
        node.kids = raw.c.map((c) => walk(c, node, node.major));
        node.h = 1 + Math.max(...node.kids.map((k) => k.h));
        node.leaves = node.kids.flatMap((k) => k.leaves);
      } else {
        node.s = raw.s; node.h = 0; node.leaves = [raw.s];
        node.name = D.species[raw.s].e;
        leaves[raw.s] = node;
      }
      height = Math.max(height, node.h);
      return node;
    };
    const root = walk(D.tree, null, "");
    let slot = 0; const at = [];
    leaves.forEach((l, i) => { if (i && l.major !== leaves[i - 1].major) slot += 0.7; at[i] = slot; slot += 1; });
    slot += 1.6;
    step = TAU / slot; grow = (step / (COLS + 0.55)) * 0.98;
    leaves.forEach((l, i) => { l.a = (at[i] + 0.8) * step - Math.PI / 2; l.r = R0 - 0.022; });
    const place = (n) => {
      if (!n.kids.length) return;
      n.kids.forEach(place);
      n.a = (n.kids[0].a + n.kids[n.kids.length - 1].a) / 2;
      n.r = 0.03 + (R0 - 0.085) * Math.pow(1 - n.h / height, 0.82);
    };
    place(root);
    const total = D.species.reduce((a, s) => a + s.r.length, 0);
    dots = { n: total, a: new Float32Array(total), r: new Float32Array(total), g: new Uint8Array(total), m: new Uint16Array(total), s: new Uint8Array(total), start: [] };
    let k = 0;
    D.species.forEach((sp, si) => {
      dots.start[si] = k;
      sp.r.forEach((m, j) => {
        const row = Math.floor(j / COLS), col = j % COLS;
        dots.a[k] = leaves[si].a + (col - (COLS - 1) / 2 + (row % 2 ? 0.22 : -0.22)) * (step / (COLS + 0.55));
        dots.r[k] = R0 * Math.pow(1 + grow, row + 0.6);
        dots.g[k] = D.compounds[m][3]; dots.m[k] = m; dots.s[k] = si; k++;
      });
      leaves[si].end = R0 * Math.pow(1 + grow, Math.ceil(sp.r.length / COLS) + 0.6);
    });
    dots.start.push(k);
    // The same molecule can sit under two PubChem numbers. Treat an identical name as one.
    const names = new Map(); twins = [];
    D.compounds.forEach((c, i) => {
      byCid.set(String(c[0]), i);
      const key = c[1].toLowerCase();
      if (!names.has(key)) names.set(key, []);
      names.get(key).push(i); twins[i] = names.get(key);
    });
    const where = D.compounds.map(() => []);
    D.species.forEach((sp, si) => sp.r.forEach((m) => where[m].push(si)));
    D.where = where.map((w, i) => (twins[i].length > 1 ? [...new Set(twins[i].flatMap((t) => where[t]))].sort((a, b) => a - b) : w));
    leaves.forEach((l, i) => { const id = D.species[i].l; if (id) lineageNode[id] = l; });
    lineageNode.fern = nodes.find((n) => n.name === "Ferns & horsetails");
  }

  /* ---------- camera ---------- */
  const small = () => W < 560;
  const base = () => (small() ? Math.min(W, H) / 2 / 0.83 : Math.min(W, H) / 2 / 1.0);
  function view() {
    const S = base() * cam.z, t = Math.min(1, Math.max(0, (cam.z - 1) / 1.1)), e = t * t * (3 - 2 * t);
    return { S, cx: W / 2, cy: H / 2 + e * 0.6 * S, rot: cam.rot };
  }
  const pt = (v, a, r) => [v.cx + v.S * r * Math.cos(a + v.rot), v.cy + v.S * r * Math.sin(a + v.rot)];
  function face(a, z) {
    let r = -Math.PI / 2 - a;
    r = cam.rot + Math.atan2(Math.sin(r - cam.rot), Math.cos(r - cam.rot));
    goal.rot = r; if (z) goal.z = z;
    wake();
  }
  let raf = 0;
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function tick() {
    raf = 0;
    const k = still ? 1 : 0.16, dz = goal.z - cam.z, dr = goal.rot - cam.rot;
    cam.z += dz * k; cam.rot += dr * k;
    const moving = Math.abs(dz) > 0.002 || Math.abs(dr) > 0.0005;
    if (!moving) { cam.z = goal.z; cam.rot = goal.rot; }
    draw();
    if (moving) wake();
  }
  function size() {
    const b = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = b.width; H = b.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    wake();
  }

  /* ---------- drawing ---------- */
  function edge(v, n) {
    const p = n.parent; if (!p) return;
    const a0 = p.a + v.rot, a1 = n.a + v.rot;
    const [x0, y0] = pt(v, p.a, p.r); ctx.moveTo(x0, y0);
    ctx.arc(v.cx, v.cy, v.S * p.r, a0, a1, a1 < a0);
    const [x1, y1] = pt(v, n.a, n.r); ctx.lineTo(x1, y1);
  }
  function draw() {
    if (!D || !W) return;
    const v = view();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round";
    // branches
    ctx.beginPath(); nodes.forEach((n) => edge(v, n));
    ctx.strokeStyle = paths.length ? "#4d7a66" : "#7fae93"; ctx.globalAlpha = paths.length ? 0.6 : 0.85;
    ctx.lineWidth = Math.max(1, 1.5 * Math.sqrt(cam.z)); ctx.stroke(); ctx.globalAlpha = 1;
    if (paths.length) {
      ctx.beginPath(); paths.forEach((n) => edge(v, n));
      ctx.strokeStyle = sel.color || "#e9f6d4"; ctx.lineWidth = 3 * Math.sqrt(cam.z); ctx.stroke();
    }
    // joints
    const jr = 2.6 * Math.sqrt(cam.z);
    nodes.forEach((n) => {
      if (n.s !== undefined) return;
      const [x, y] = pt(v, n.a, n.r);
      ctx.beginPath(); ctx.arc(x, y, hover && hover.node === n ? jr * 2 : sel.node === n ? jr * 1.8 : jr, 0, TAU);
      ctx.fillStyle = hover && hover.node === n || sel.node === n ? "#f5f9e8" : "#9ac5a0"; ctx.fill();
    });
    // dots
    const unit = v.S * grow * 0.46, off = (x, y) => x < -8 || y < -8 || x > W + 8 || y > H + 8;
    for (const pass of lit ? [0, 1] : [1]) {
      for (let g = 0; g < 7; g++) {
        ctx.beginPath();
        for (let i = 0; i < dots.n; i++) {
          if (dots.g[i] !== g || (lit && !!lit[i] !== !!pass)) continue;
          const [x, y] = pt(v, dots.a[i], dots.r[i]); if (off(x, y)) continue;
          let q = unit * dots.r[i];
          if (lit && pass && sel.type === "mol") q = Math.max(q * 1.7, 4.5);
          if (lit && pass && sel.type === "trail") q = Math.max(q, 2.6);
          if (q < 0.9) ctx.rect(x - 0.8, y - 0.8, 1.6, 1.6);
          else { ctx.moveTo(x + q, y); ctx.arc(x, y, q, 0, TAU); }
        }
        ctx.fillStyle = COLORS[g]; ctx.globalAlpha = pass ? (g === 6 && !lit ? 0.7 : 1) : 0.13; ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    if (hover && hover.dot !== undefined) {
      const i = hover.dot, [x, y] = pt(v, dots.a[i], dots.r[i]);
      ctx.beginPath(); ctx.arc(x, y, Math.max(5, unit * dots.r[i] * 1.5), 0, TAU); ctx.fillStyle = COLORS[dots.g[i]]; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke();
    }
    // end marks: cut lists, empty branches, checked records
    leaves.forEach((l, i) => {
      const sp = D.species[i], n = sp.r.length;
      if (n && n === sp.cap) {
        ctx.beginPath(); const r = v.S * (l.end + 0.006), a = l.a + v.rot, w = step * 0.4;
        ctx.arc(v.cx, v.cy, r, a - w, a + w); ctx.lineCap = "butt";
        ctx.strokeStyle = "#f3f8e9"; ctx.globalAlpha = lit && !marked.has(i) ? 0.25 : 0.85; ctx.lineWidth = 1.6 * Math.sqrt(cam.z); ctx.stroke(); ctx.globalAlpha = 1;
      }
      if (!n) {
        const [x, y] = pt(v, l.a, R0 + 0.004); ctx.beginPath(); ctx.arc(x, y, Math.max(2.4, v.S * 0.0095), 0, TAU);
        ctx.strokeStyle = marked.has(i) ? "#fff" : "#a9c8b4"; ctx.lineWidth = marked.has(i) ? 2.4 : 1.4; ctx.stroke();
      }
      if (l.checked) {
        const [x, y] = pt(v, l.a, R0 - 0.022), q = Math.max(3, v.S * 0.0085);
        ctx.beginPath(); ctx.moveTo(x, y - q); ctx.lineTo(x + q, y); ctx.lineTo(x, y + q); ctx.lineTo(x - q, y); ctx.closePath();
        ctx.fillStyle = "#f3f8e9"; ctx.fill();
      }
    });
    // names
    const gap = step * R0 * v.S, all = gap > 7.2;
    ctx.textBaseline = "middle";
    leaves.forEach((l, i) => {
      const on = marked.has(i) || (hover && hover.s === i);
      if (!all && !on) return;
      if (!all && on && marked.size > 9 && !(hover && hover.s === i)) return;
      const a = l.a + v.rot, r = Math.max(l.end, R0 + 0.012) + 0.02, fs = Math.min(cam.z > 1.4 ? 15 : 12.5, Math.max(8.5, step * r * v.S * 0.7)), [x, y] = pt(v, l.a, r);
      if (off(x, y) && !on) return;
      const flip = Math.cos(a) < 0;
      const f = on ? Math.max(fs, marked.size > 20 ? 10 : 12) : fs;
      ctx.save(); ctx.translate(x, y); ctx.rotate(flip ? a + Math.PI : a);
      ctx.font = (on ? "700 " : "500 ") + f + "px system-ui,-apple-system,sans-serif";
      ctx.textAlign = flip ? "right" : "left";
      if (small() && cam.z < 1.3) { // room is tight on a phone: write inward over the petals
        ctx.lineWidth = 4; ctx.strokeStyle = "#061714"; ctx.lineJoin = "round"; ctx.textAlign = flip ? "left" : "right"; ctx.strokeText(l.name, 0, 0);
      }
      ctx.fillStyle = on ? "#ffffff" : marked.size ? "#7f9f8d" : "#cfe3d3"; ctx.fillText(l.name, 0, 0); ctx.restore();
    });
    // clade names once there is room for them
    if (cam.z > 1.7 || (hover && hover.node) || sel.node) {
      ctx.textAlign = "center";
      nodes.forEach((n) => {
        if (n.s !== undefined || !n.parent) return;
        const on = (hover && hover.node === n) || sel.node === n;
        if (!on && (cam.z <= 1.7 || n.leaves.length < 2 || n.kids.length < 2)) return;
        const [x, y] = pt(v, n.a, n.r); if (off(x, y)) return;
        ctx.font = (on ? "700 13px" : "500 11px") + " system-ui,-apple-system,sans-serif";
        const w = ctx.measureText(n.name).width, X = Math.min(W - w / 2 - 6, Math.max(w / 2 + 6, x));
        ctx.lineWidth = 4; ctx.lineJoin = "round"; ctx.strokeStyle = "#071b18"; ctx.strokeText(n.name, X, y + 14);
        ctx.fillStyle = on ? "#fff" : "#a7c9b1"; ctx.fillText(n.name, X, y + 14);
      });
    }
  }

  /* ---------- picking ---------- */
  function hit(x, y, touch) {
    const v = view(), dx = x - v.cx, dy = y - v.cy, r = Math.hypot(dx, dy) / v.S, a = Math.atan2(dy, dx) - v.rot;
    const pad = touch ? 20 : 10;
    let best = null, bd = pad;
    if (r < R0 - 0.03) {
      nodes.forEach((n) => { if (n.s !== undefined || !n.parent) return; const [nx, ny] = pt(v, n.a, n.r), d = Math.hypot(nx - x, ny - y); if (d < bd) { bd = d; best = { node: n }; } });
      return best;
    }
    let si = -1, da = step * 0.62;
    leaves.forEach((l, i) => { const d = Math.abs(Math.atan2(Math.sin(a - l.a), Math.cos(a - l.a))); if (d < da) { da = d; si = i; } });
    if (si < 0 || r > 1.02) return null;
    const out = { s: si }, tight = grow * R0 * v.S < (touch ? 7 : 2.4);
    if (!tight) {
      let dd = touch ? 16 : 9;
      for (let i = dots.start[si]; i < dots.start[si + 1]; i++) {
        const [px, py] = pt(v, dots.a[i], dots.r[i]), d = Math.hypot(px - x, py - y);
        if (d < dd) { dd = d; out.dot = i; }
      }
    }
    if (out.dot === undefined && r > leaves[si].end + 0.3) return null;
    return out;
  }
  let down = null, moved = false;
  const local = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.addEventListener("pointerdown", (e) => { const [x, y] = local(e); down = { x, y, id: e.pointerId }; moved = false; });
  canvas.addEventListener("pointermove", (e) => {
    const [x, y] = local(e);
    if (down) {
      const dx = x - down.x, dy = y - down.y;
      if (!moved && Math.hypot(dx, dy) > 6) { moved = true; try { canvas.setPointerCapture(down.id); } catch {} tip.hidden = true; }
      if (moved) {
        const v = view();
        const turn = cam.z < 1.4 ? Math.atan2(y - v.cy, x - v.cx) - Math.atan2(down.y - v.cy, down.x - v.cx) : dx / (0.62 * v.S);
        cam.rot += Math.atan2(Math.sin(turn), Math.cos(turn)); goal.rot = cam.rot; down.x = x; down.y = y; wake();
      }
      return;
    }
    if (e.pointerType === "touch") return;
    const h = hit(x, y); const key = (q) => (q ? [q.dot, q.s, q.node && q.node.id].join() : "");
    if (key(h) !== key(hover)) { hover = h; wake(); }
    canvas.style.cursor = h ? "pointer" : "grab";
    label(h, x, y);
  });
  function label(h, x, y) {
    if (!h) { tip.hidden = true; return; }
    if (h.node) tip.innerHTML = "<b>" + esc(h.node.name) + "</b><small>" + many(h.node.leaves.length, "plant") + " · click to open</small>";
    else if (h.dot !== undefined) { const m = dots.m[h.dot], n = D.where[m].length; tip.innerHTML = "<b>" + esc(short(D.compounds[m][1], 90)) + "</b><small>" + esc(D.groups[D.compounds[m][3]][1]) + " · in " + many(n, "plant") + " here</small>"; }
    else { const s = D.species[h.s]; tip.innerHTML = "<b>" + esc(s.e) + "</b><small><i>" + esc(s.n) + "</i> · " + (s.r.length ? many(s.r.length, "molecule") : "no list yet") + "</small>"; }
    tip.hidden = false;
    const w = tip.offsetWidth, th = tip.offsetHeight;
    tip.style.left = Math.max(6, Math.min(W - w - 6, x + 16)) + "px"; tip.style.top = (y + th + 24 > H ? y - th - 12 : y + 18) + "px";
  }
  canvas.addEventListener("pointerleave", () => { hover = null; tip.hidden = true; wake(); });
  canvas.addEventListener("pointercancel", () => { down = null; });
  canvas.addEventListener("pointerup", (e) => {
    const was = down; down = null; if (!was || moved) return;
    const [x, y] = local(e), h = hit(x, y, e.pointerType === "touch");
    if (!h) return;
    if (h.node) go({ type: "clade", id: h.node.id });
    else if (h.dot !== undefined && (cam.z > 1.5 || e.pointerType !== "touch")) go({ type: "mol", m: dots.m[h.dot], from: h.s });
    else go({ type: "plant", s: h.s });
    settle();
  });
  canvas.addEventListener("wheel", (e) => { if (!e.ctrlKey) return; e.preventDefault(); goal.z = Math.min(5, Math.max(1, goal.z * Math.exp(-e.deltaY * 0.012))); wake(); }, { passive: false });
  canvas.addEventListener("keydown", (e) => {
    const s = sel.type === "plant" ? sel.s : -1, n = D ? D.species.length : 0;
    if (e.key === "ArrowRight") { e.preventDefault(); go({ type: "plant", s: (s + 1) % n }); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go({ type: "plant", s: (s - 1 + n) % n }); }
    if (e.key === "Escape") go({ type: "home" });
  });
  $("zoom-in").onclick = () => { goal.z = Math.min(5, goal.z * 1.6); const n = sel.type === "plant" ? leaves[sel.s] : sel.node; if (n) face(n.a); wake(); };
  $("zoom-out").onclick = () => { goal.z = Math.max(1, goal.z / 1.6); wake(); };
  $("zoom-all").onclick = () => { goal.z = 1; wake(); };

  /* ---------- pictures, one at a time so PubChem is not flooded ---------- */
  const queue = []; let busy = false;
  function pump() {
    if (busy) return; let im;
    while ((im = queue.shift()) && !im.isConnected);
    if (!im) return; busy = true;
    const next = () => { busy = false; pump(); };
    im.onload = next;
    im.onerror = () => { im.replaceWith(Object.assign(document.createElement("div"), { className: "nopic", textContent: "Picture unavailable" })); next(); };
    im.src = im.dataset.src; setTimeout(() => { if (busy && !im.complete) next(); }, 2500);
  }
  const pic = (c) => '<img alt="Structure of ' + esc(short(c[1], 80)) + ' from PubChem" width="300" height="300" data-src="https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/' + c[0] + '/PNG?image_size=300x300">';
  const short = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

  /* ---------- the side panel ---------- */
  const TRAILS = [
    { id: "quercetin", t: "Follow one molecule: quercetin", d: "A flavonoid found from bracken to cranberry. Watch which branches light up.", run: () => ({ type: "mol", m: byCid.get("5280343") }) },
    { id: "brain", t: "Brain chemicals that plants make", d: "Serotonin, melatonin, GABA, nicotine, caffeine and a dopamine relative.", re: /^(serotonin|melatonin|γ-aminobutyric acid|\(−\)-nicotine|caffeine|3,4-dihydroxyphenylacetic acid)$/i,
      say: "Serotonin sits in cacao and sea buckthorn, melatonin in goldthread, GABA in the sago cycad, nicotine in field horsetail. Olive has DOPAC, which neurons also make when they break down dopamine.",
      more: [["serotonin.html", "Serotonin in this atlas"], ["dopac.html", "DOPAC in this atlas"], ["dopamine.html", "Dopamine in this atlas"]] },
    { id: "quinones", t: "Quinones: from walnut to dopamine", d: "Flytrap, walnut, danshen and tea carry reactive rings like the ones dopamine oxidizes into.", re: /quinone|naphthalene-1,[24]-dione|phenanthrene-9,10-dione|anthracene-9,10-dione|tanshin(?!lactone)|^plumbagin$/i, not: /lactone/i, also: ["walnut"],
      say: "Black walnut lights up too: its juglone is one of the 38 checked records. This atlas already holds juglone, plumbagin and dopamine's own quinone, so you can put them side by side.",
      more: [["juglone.html", "Juglone"], ["plumbagin.html", "Plumbagin"], ["daq.html", "Dopamine's quinone"]] },
    { id: "alkaloids", t: "Alkaloids cluster on a few branches", d: "Pepper, periwinkle, clubmoss, lotus and barberry hold most of them here.", run: () => ({ type: "group", g: 3 }) },
    { id: "edges", t: "Where this map runs out", d: "Empty branches, and lists that were cut short.", run: () => ({ type: "edges" }) },
  ];
  const groupRows = (counts, active) => '<ul class="mixrows">' + counts.map((n, g) => n ? '<li><button type="button" data-g="' + g + '" aria-pressed="' + (active === g) + '"><span class="gdot" style="--c:' + COLORS[g] + '"></span>' + esc(D.groups[g][1]) + "<b>" + nf(n) + "</b></button></li>" : "").join("") + "</ul>";
  const mix = (counts) => '<div class="mix" aria-hidden="true">' + counts.map((n, g) => n ? '<i style="--c:' + COLORS[g] + ";flex:" + n + '"></i>' : "").join("") + "</div>";
  const crumbs = (n) => { const up = []; for (let p = n.parent; p && p.parent; p = p.parent) up.unshift(p); return up.length ? '<div class="crumbs">' + up.map((p) => '<button type="button" data-node="' + p.id + '">' + esc(p.name) + "</button>").join("<span>›</span>") + "</div>" : ""; };
  const back = '<button type="button" class="back" data-home>← Back to the start</button>';
  const molRows = (ms, max = 40) => '<ul class="mollist">' + ms.slice(0, max).map((m) => { const c = D.compounds[m], n = D.where[m].length; return '<li><button type="button" data-m="' + m + '"><span class="gdot" style="--c:' + COLORS[c[3]] + '"></span><em title="' + esc(c[1]) + '">' + esc(c[1]) + "</em><small>" + many(n, "plant") + "</small></button></li>"; }).join("") + "</ul>" + (ms.length > max ? "<p>and " + nf(ms.length - max) + " more, lit on the tree.</p>" : "");
  const readable = (m) => { const n = D.compounds[m][1]; return n.length < 34 && !/^CID |[[\](){}]|^\d/.test(n); };
  const tally = (list) => { const c = Array(7).fill(0); list.forEach((m) => c[D.compounds[m][3]]++); return c; };
  function checked(ids) {
    const rows = cur.rows.filter((r) => ids.includes(r.taxon));
    if (!rows.length) return "";
    return "<h3>Checked by hand ◆ " + rows.length + '</h3><ul class="checked">' + rows.map((r) => "<li><b>" + esc(r.name) + "</b>" + esc(r.context) + " · " + esc(fam[r.family]) + ' · <a href="' + esc(cur.sources[r.source][1]) + '" target="_blank" rel="noopener">study ↗</a></li>').join("") + "</ul>";
  }

  function home() {
    const cut = D.species.filter((s) => s.r.length && s.r.length === s.cap).length;
    return "<h2>Start anywhere</h2><p>Tap a plant, a branch or a dot. Or take one of these walks.</p>" +
      TRAILS.map((t) => '<button type="button" class="trail" data-trail="' + t.id + '"><b>' + esc(t.t) + "</b><span>" + esc(t.d) + "</span></button>").join("") +
      '<h3>How to read it</h3><p>Each dot is a molecule that a published source reported in that plant. Dots are colored by chemical group and stacked in the same order everywhere.</p><p class="cutnote">Petal length is not richness. ' + cut + " of the " + D.species.filter((s) => s.r.length).length + " lists were cut at a limit of 105 or 150, shown by a white line at the tip.</p>";
  }
  function plant(si) {
    const s = D.species[si], l = leaves[si], n = s.r.length, c = tally(s.r);
    const only = s.r.filter((m) => D.where[m].length === 1).length;
    const picks = s.r.filter(readable).sort((a, b) => (D.where[a].length - D.where[b].length) || D.compounds[a][1].length - D.compounds[b][1].length);
    const seen = new Set(), show = []; for (const m of picks) { const g = D.compounds[m][3]; if (!seen.has(g) && g < 6) { seen.add(g); show.push(m); } if (show.length === 4) break; }
    for (const m of picks) { if (show.length >= 4) break; if (!show.includes(m)) show.push(m); }
    let h = back + crumbs(l) + "<h2>" + esc(s.e) + "</h2><p><i>" + esc(s.n) + "</i></p>";
    if (n) {
      h += "<p><b>" + many(n, "molecule") + "</b> listed. " + (n - only ? nf(only) + " appear on no other plant here." : "None of them appears on another plant here.") + "</p>";
      h += n === s.cap ? '<p class="cutnote">This list was cut at ' + s.cap + ". The source may hold more, and a famous molecule can be missing.</p>" : n >= s.cap * 0.95 ? '<p class="cutnote">This list stops at ' + n + ", close to the limit of " + s.cap + ", so it may have been cut too.</p>" : '<p class="cutnote">Below the limit of ' + s.cap + ", so this is what the search returned. A short list means little was recorded, not that the plant makes little.</p>";
      h += mix(c) + groupRows(c, sel.g);
      if (show.length) h += '<h3>Four to look at</h3><div class="thumbs">' + show.map((m) => '<button type="button" data-m="' + m + '">' + pic(D.compounds[m]) + "<span>" + esc(D.compounds[m][1]) + "</span></button>").join("") + "</div>";
    } else {
      h += '<p class="cutnote">No molecule list for this plant yet. That is a gap in the collection, not a plant without chemistry.</p>';
      if (l.parent.leaves.some((x) => D.species[x].r.length)) h += '<p>Its nearest branch here is <button type="button" class="back" data-node="' + l.parent.id + '">' + esc(l.parent.name) + "</button></p>";
    }
    if (s.l) { const t = cur.taxa.find((x) => x.id === s.l); h += checked([s.l]); if (t) h += "<p>" + esc(t.desc) + "</p>"; }
    if (n) {
      const q = "?taxon=" + encodeURIComponent(s.n);
      h += '<div class="golinks"><a href="plant-compounds.html' + q + '#gallery">All ' + n + " pictures →</a>" + (c[0] || s.r.some((m) => D.compounds[m][4] >= 0) ? '<a href="plant-polyphenols.html' + q + '#gallery">Polyphenols by family →</a>' : "") + "</div>";
    }
    const N = D.species.length, p = (si - 1 + N) % N, x = (si + 1) % N;
    return h + '<div class="pager"><button type="button" data-s="' + p + '">← ' + esc(D.species[p].e) + '</button><button type="button" data-s="' + x + '">' + esc(D.species[x].e) + " →</button></div>";
  }
  function clade(n) {
    const list = [...new Set(n.leaves.flatMap((i) => D.species[i].r))], c = tally(list), empty = n.leaves.filter((i) => !D.species[i].r.length);
    const shared = list.map((m) => [m, D.where[m].filter((s) => n.leaves.includes(s)).length]).filter((x) => x[1] > 1).sort((a, b) => b[1] - a[1] || D.compounds[a[0]][1].length - D.compounds[b[0]][1].length);
    const seen = new Set(), top = []; for (const [m] of shared) { const k = D.compounds[m][1].toLowerCase(); if (!seen.has(k)) { seen.add(k); top.push(m); } }
    return back + crumbs(n) + "<h2>" + esc(n.name) + "</h2><p><b>" + many(n.leaves.length, "plant") + "</b>, " + many(list.length, "different molecule") + " listed." + (empty.length ? " " + empty.length + (empty.length === 1 ? " has" : " have") + " no list yet." : "") + "</p>" + mix(c) + groupRows(c, sel.g) +
      '<h3>Plants on this branch</h3><div class="plants">' + n.leaves.map((i) => '<button type="button" data-s="' + i + '">' + esc(D.species[i].e) + "</button>").join("") + "</div>" +
      (top.length ? "<h3>Listed in more than one of them</h3>" + molRows(top, 8).replace(/<p>and .*?<\/p>/, "") : "") + checked(n.leaves.map((i) => D.species[i].l).filter(Boolean));
  }
  function meet(list) {
    const up = (i) => { const o = []; for (let n = leaves[i]; n; n = n.parent) o.push(n); return o; };
    return list.slice(1).reduce((n, i) => { const a = new Set(up(i)); while (!a.has(n)) n = n.parent; return n; }, leaves[list[0]]);
  }
  function mol(m) {
    const c = D.compounds[m], w = D.where[m], lane = c[4] >= 0 ? D.lanes[c[4]][1] : "";
    let h = back + "<h2" + (c[1].length > 30 ? ' class="long"' : "") + ">" + esc(c[1]) + '</h2><p><span class="gdot" style="--c:' + COLORS[c[3]] + '"></span> ' + esc(D.groups[c[3]][1]) + (lane ? " · " + esc(lane) : "") + '</p><div class="bigpic">' + pic(c) + "</div>";
    if (w.length > 1) h += "<p><b>Listed in " + many(w.length, "plant") + "</b> here. Their lines meet at <button type=\"button\" class=\"back\" data-node=\"" + meet(w).id + '">' + esc(meet(w).name) + '</button>.</p><p class="cutnote">Lit branches join the plants with a record. They don\'t show that a shared ancestor made it: plants can invent the same molecule twice, and dark plants may just lack a record.</p>';
    else h += "<p><b>Listed in one plant</b> here. Others may have it without a record.</p>";
    h += '<div class="plants">' + w.map((i) => '<button type="button" data-s="' + i + '">' + esc(D.species[i].e) + "</button>").join("") + '</div><div class="golinks">' + (c[5] ? '<a href="' + c[5] + '.html">Its page in this atlas, with 3D →</a>' : "") + '<a href="https://www.wikidata.org/wiki/' + c[2] + '#P703" target="_blank" rel="noopener">Who reported it ↗</a><a href="https://pubchem.ncbi.nlm.nih.gov/compound/' + c[0] + '" target="_blank" rel="noopener">PubChem ↗</a></div>';
    if (twins[m].length > 1) h += "<p>PubChem lists this name under " + twins[m].length + " numbers. They are joined here.</p>";
    return h;
  }
  function found(title, ms, words, extra = "") {
    const seen = new Set(), list = ms.slice().sort((a, b) => D.where[b].length - D.where[a].length || D.compounds[a][1].length - D.compounds[b][1].length).filter((m) => { const k = D.compounds[m][1].toLowerCase(); return !seen.has(k) && seen.add(k); });
    const plants = new Set(ms.flatMap((m) => D.where[m]));
    return back + "<h2>" + title + "</h2>" + (list.length ? "<p><b>" + many(list.length, "molecule") + "</b> in " + many(plants.size, "plant") + ".</p>" : "") + words + extra + (list.length ? molRows(list) : "");
  }

  /* ---------- one place that changes what is shown ---------- */
  function light(test) { const a = new Uint8Array(dots.n); for (let i = 0; i < dots.n; i++) if (test(i)) a[i] = 1; return a; }
  const toRoot = (list, stop) => { const o = new Set(); list.forEach((i) => { for (let n = leaves[i]; n && n !== stop; n = n.parent) o.add(n); }); return [...o]; };
  function go(next, quiet) {
    if (next.type === "mol" && next.m === undefined) return;
    sel = next; lit = null; paths = []; marked = new Set(); hover = null; tip.hidden = true;
    let html = "", zoom = 0, angle = null; const url = {};
    if (sel.type === "home") { html = home(); goal.z = 1; wake(); }
    if (sel.type === "plant") {
      const s = D.species[sel.s]; marked.add(sel.s); paths = toRoot([sel.s]);
      lit = light((i) => dots.s[i] === sel.s && (sel.g === undefined || dots.g[i] === sel.g));
      html = plant(sel.s); angle = leaves[sel.s].a; zoom = Math.max(goal.z, small() ? 3.2 : 1); url.taxon = s.r.length ? s.n : s.l || "";
    }
    if (sel.type === "clade") {
      const n = nodes[sel.id]; sel.node = n; n.leaves.forEach((i) => marked.add(i)); paths = toRoot(n.leaves);
      lit = light((i) => marked.has(dots.s[i]) && (sel.g === undefined || dots.g[i] === sel.g)); html = clade(n); angle = n.a; zoom = small() && n.leaves.length < 14 ? Math.max(1.9, Math.min(goal.z, 3.2)) : 1; url.branch = n.name;
    }
    if (sel.type === "mol") {
      const same = new Set(twins[sel.m]); const w = D.where[sel.m]; w.forEach((i) => marked.add(i)); sel.color = COLORS[D.compounds[sel.m][3]];
      paths = w.length > 1 ? toRoot(w, meet(w)) : toRoot(w); lit = light((i) => same.has(dots.m[i])); html = mol(sel.m); zoom = w.length > 1 ? 1 : goal.z; url.cid = D.compounds[sel.m][0];
      if (w.length === 1) angle = leaves[w[0]].a;
    }
    if (sel.type === "group") {
      lit = light((i) => dots.g[i] === sel.g); const ms = D.compounds.map((c, i) => i).filter((i) => D.compounds[i][3] === sel.g);
      html = found(esc(D.groups[sel.g][1]), ms, sel.g === 6 ? '<p class="cutnote">Their names didn\'t match any rule, so they stay gray. They are real records waiting to be sorted.</p>' : '<p class="cutnote">Sorted from names, not from checked structures. A few will be in the wrong group.</p>'); url.group = D.groups[sel.g][0]; zoom = 1;
    }
    if (sel.type === "find") {
      const w = sel.q.toLowerCase().split(/\s+/).filter(Boolean);
      const ps = D.species.map((s, i) => i).filter((i) => w.every((t) => (D.species[i].n + " " + D.species[i].e).toLowerCase().includes(t)));
      const ms = D.compounds.map((c, i) => i).filter((i) => w.every((t) => D.compounds[i][1].toLowerCase().includes(t) || String(D.compounds[i][0]) === t));
      const set = new Set(ms); ps.forEach((i) => marked.add(i)); lit = light((i) => set.has(dots.m[i]) || marked.has(dots.s[i])); zoom = 1; url.q = sel.q;
      const hits = cur.rows.filter((r) => w.every((t) => r.name.toLowerCase().includes(t)));
      html = found("“" + esc(sel.q) + "”", ms, (ps.length ? '<div class="plants">' + ps.map((i) => '<button type="button" data-s="' + i + '">' + esc(D.species[i].e) + "</button>").join("") + "</div>" : "") +
        (hits.length ? "<h3>In the checked records ◆</h3><div class=\"plants\">" + hits.map((r) => '<button type="button" data-l="' + r.taxon + '">' + esc(r.name) + "</button>").join("") + "</div>" : "") +
        (!ms.length ? '<p class="cutnote">' + (hits.length || ps.length ? "No molecule in the big list has that name." : "Nothing here has that name.") + " Many lists were cut short, so this is not proof of absence.</p><p><a href=\"plant-compounds.html#search-live\">Search the live database by plant →</a></p>" : ""));
    }
    if (sel.type === "trail") {
      const t = sel.t, ms = D.compounds.map((c, i) => i).filter((i) => t.re.test(D.compounds[i][1]) && !(t.not && t.not.test(D.compounds[i][1])));
      const set = new Set(ms); lit = light((i) => set.has(dots.m[i])); ms.forEach((m) => D.where[m].forEach((i) => marked.add(i)));
      (t.also || []).forEach((id) => marked.add(lineageNode[id].s)); paths = toRoot([...marked]); zoom = 1; url.walk = t.id;
      html = found(esc(t.t), ms, "<p>" + esc(t.say) + '</p><div class="golinks">' + t.more.map((x) => '<a href="' + x[0] + '">' + esc(x[1]) + " →</a>").join("") + "</div>");
    }
    if (sel.type === "edges") {
      const empty = D.species.map((s, i) => i).filter((i) => !D.species[i].r.length), cut = D.species.map((s, i) => i).filter((i) => D.species[i].r.length && D.species[i].r.length === D.species[i].cap);
      empty.forEach((i) => marked.add(i)); lit = light(() => false); paths = toRoot(empty); zoom = 1; url.walk = "edges";
      html = back + "<h2>Where this map runs out</h2><p><b>" + empty.length + " branches have no list yet.</b> They are open circles on the tree.</p><div class=\"plants\">" + empty.map((i) => '<button type="button" data-s="' + i + '">' + esc(D.species[i].e) + "</button>").join("") +
        "</div><h3>" + cut.length + " lists were cut short</h3><p>The first search stopped at 105 molecules per plant and the second at 150. The first kept the highest PubChem numbers, so older, better-known molecules are the ones most likely to be missing. The second went through names in alphabetical order.</p><p class=\"cutnote\">Example: magnolol, honokiol and paclitaxel are in the checked records but not in the big list for magnolia or yew.</p><p><a href=\"plant-compounds.html#search-live\">Look up any plant live →</a></p>";
    }
    panel.innerHTML = html; panel.scrollTop = 0;
    queue.length = 0; panel.querySelectorAll("img[data-src]").forEach((im) => queue.push(im)); pump();
    if (zoom) goal.z = zoom;
    if (angle !== null && (goal.z > 1.4)) face(angle); wake();
    chips();
    const u = new URL(location.href); for (const k of ["taxon", "cid", "group", "q", "walk", "branch"]) u.searchParams.delete(k);
    for (const k in url) if (url[k]) u.searchParams.set(k, url[k]);
    if (!quiet) try { history.replaceState(null, "", u); } catch {}
    if (window.plantTrip && sel.type === "plant" && D.species[sel.s].r.length) window.plantTrip.set(D.species[sel.s].n);
    if (sel.type !== "find") $("tree-q").value = "";
  }
  function chips() { document.querySelectorAll("#groups [data-chip]").forEach((b) => b.setAttribute("aria-pressed", String((sel.type === "group" || sel.g !== undefined) && sel.g === +b.dataset.chip))); }
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.home !== undefined) go({ type: "home" });
    else if (d.node) go({ type: "clade", id: +d.node });
    else if (d.s) go({ type: "plant", s: +d.s });
    else if (d.m) go({ type: "mol", m: +d.m });
    else if (d.l) { const n = lineageNode[d.l]; go(n.s !== undefined ? { type: "plant", s: n.s } : { type: "clade", id: n.id }); }
    else if (d.g) { const g = sel.g === +d.g ? undefined : +d.g; go(sel.type === "clade" ? { type: "clade", id: sel.id, g } : { type: "plant", s: sel.s, g }); }
    else if (d.trail) { const t = TRAILS.find((x) => x.id === d.trail); go(t.run ? t.run() : { type: "trail", t }); }
    settle();
  });
  // On one-column screens, keep the tree and the start of the panel in view together.
  function settle() {
    if (!matchMedia("(max-width:1000px)").matches) return;
    const top = panel.getBoundingClientRect().top;
    if (top < 0 || top > innerHeight - 130) document.querySelector(".tools").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  }
  window.plantTree = {
    lineage(id) { const n = lineageNode[id]; if (!D || !n) return; go(n.s !== undefined ? { type: "plant", s: n.s } : { type: "clade", id: n.id }); },
  };
  window.addEventListener("plant-clear", () => D && go({ type: "home" }));

  fetch("plant-tree.json?v=1").then((r) => { if (!r.ok) throw Error("load"); return r.json(); }).then((d) => {
    D = d; layout();
    leaves.forEach((l, i) => { const id = D.species[i].l; l.checked = id ? cur.rows.filter((r) => r.taxon === id).length : 0; });
    const c = Array(7).fill(0); D.compounds.forEach((x) => c[x[3]]++);
    $("groups").innerHTML = c.map((n, g) => '<button type="button" class="gchip" data-chip="' + g + '" aria-pressed="false" style="--c:' + COLORS[g] + '"><i></i>' + esc(D.groups[g][1]) + " <small>" + nf(n) + "</small></button>").join("");
    $("groups").onclick = (e) => { const b = e.target.closest("[data-chip]"); if (!b) return; const g = +b.dataset.chip; if (sel.type === "plant" || sel.type === "clade") go({ ...sel, g: sel.g === g ? undefined : g }); else go(sel.type === "group" && sel.g === g ? { type: "home" } : { type: "group", g }); };
    let wait; $("tree-q").addEventListener("input", (e) => { clearTimeout(wait); const q = e.target.value.trim(); wait = setTimeout(() => go(q.length > 1 ? { type: "find", q } : { type: "home" }), 220); });
    new ResizeObserver(size).observe(canvas); size();
    const p = new URLSearchParams(location.search), t = p.get("taxon");
    const si = D.species.findIndex((s) => s.n === t);
    if (si >= 0) go({ type: "plant", s: si }, true);
    else if (t && lineageNode[t]) window.plantTree.lineage(t);
    else if (p.get("cid") && byCid.has(p.get("cid"))) go({ type: "mol", m: byCid.get(p.get("cid")) }, true);
    else if (D.groups.some((g) => g[0] === p.get("group"))) go({ type: "group", g: D.groups.findIndex((g) => g[0] === p.get("group")) }, true);
    else if (nodes.some((n) => n.kids.length && n.name === p.get("branch"))) go({ type: "clade", id: nodes.find((n) => n.kids.length && n.name === p.get("branch")).id }, true);
    else if (TRAILS.some((x) => x.id === p.get("walk"))) { const w = TRAILS.find((x) => x.id === p.get("walk")); go(w.run ? w.run() : { type: "trail", t: w }, true); }
    else if ((p.get("q") || "").length > 1) { const q = p.get("q").slice(0, 80); go({ type: "find", q }, true); $("tree-q").value = q; }
    else { if (!still) { cam.rot = -0.9; cam.z = 0.6; } go({ type: "home" }, true); }
  }).catch(() => { panel.innerHTML = '<h2>The tree did not load</h2><p>Reload the page, or open the <a href="plant-compounds.html#gallery">molecule pictures</a> directly.</p>'; });
})();
