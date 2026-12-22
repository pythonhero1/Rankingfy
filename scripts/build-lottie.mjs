#!/usr/bin/env node
/**
 * Generates Rankingfy's original Lottie animations into public/lottie/*.json.
 * Hand-authored geometry in code keeps them small, reproducible and on-brand.
 * Run: node scripts/build-lottie.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const C = {
  electric: '#568AFF', ink: '#2556CC', mint: '#61E3BA', mintInk: '#0F7A5A', violet: '#8A7BFF',
  navy: '#19253A', white: '#FFFFFF', sky: '#E3ECFF', mist: '#C9D7F5',
};
const rgb = (hex, a = 1) => [...[1, 3, 5].map((i) => +(parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)), a];

// ── primitives ──────────────────────────────────────────────────────────
const st = (k) => ({ a: 0, k });
const ease = (n) => ({ i: { x: Array(n).fill(0.25), y: Array(n).fill(1) }, o: { x: Array(n).fill(0.6), y: Array(n).fill(0) } });
/** Animated property from [[t, value], ...]; values may be numbers or arrays. */
const anim = (frames) => ({
  a: 1,
  k: frames.map(([t, v], i) => {
    const s = Array.isArray(v) ? v : [v];
    return i < frames.length - 1 ? { t, s, ...ease(s.length) } : { t, s };
  }),
});
const tr = ({ p = [0, 0], a = [0, 0], s = [100, 100], r = 0, o = 100 } = {}) => ({
  ty: 'tr', p: p.a ? p : st(p), a: st(a), s: s.a ? s : st(s), r: r.a ? r : st(r), o: o.a ? o : st(o), sk: st(0), sa: st(0), nm: 'Transform',
});
const el = (w, h, p = [0, 0]) => ({ ty: 'el', d: 1, p: st(p), s: st([w, h]), nm: 'Ellipse' });
const rc = (w, h, r = 0, p = [0, 0]) => ({ ty: 'rc', d: 1, p: st(p), s: st([w, h]), r: st(r), nm: 'Rect' });
const path = (v, closed = false, ii, oo) => ({
  ty: 'sh', nm: 'Path', ks: st({ v, i: ii ?? v.map(() => [0, 0]), o: oo ?? v.map(() => [0, 0]), c: closed }),
});
const fill = (hex, o = 100) => ({ ty: 'fl', c: st(rgb(hex)), o: o.a ? o : st(o), r: 1, nm: 'Fill' });
const stroke = (hex, w, o = 100, dash) => ({
  ty: 'st', c: st(rgb(hex)), o: o.a ? o : st(o), w: st(w), lc: 2, lj: 2, ml: 4, nm: 'Stroke',
  ...(dash ? { d: [{ n: 'd', nm: 'dash', v: st(dash[0]) }, { n: 'g', nm: 'gap', v: st(dash[1]) }, { n: 'o', nm: 'offset', v: st(0) }] } : {}),
});
const trim = (e, s = st(0)) => ({ ty: 'tm', s, e, o: st(0), m: 1, nm: 'Trim' });
const group = (items, t = {}) => ({ ty: 'gr', nm: 'Group', it: [...items, tr(t)] });

let ind = 0;
const layer = (nm, shapes, ks = {}, op, extra = {}) => ({
  ddd: 0, ind: ++ind, ty: 4, nm, sr: 1, ao: 0, bm: 0, ip: 0, op, st: 0,
  ks: {
    o: ks.o ?? st(100), r: ks.r ?? st(0), p: ks.p ?? st([0, 0, 0]), a: ks.a ?? st([0, 0, 0]), s: ks.s ?? st([100, 100, 100]),
  },
  shapes, ...extra,
});
// Layers are listed front to back: Lottie paints the first layer in the array on top.
const doc = (nm, w, h, op, layers) => ({ v: '5.7.4', fr: 60, ip: 0, op, w, h, nm, ddd: 0, assets: [], markers: [], layers });

// ── 1. AI orbit: a cited source at the centre of orbiting answers ─────────
function aiOrbit() {
  ind = 0; const OP = 360; const W = 400; const cx = 200; const cy = 200;
  const orbits = [
    { rx: 170, ry: 66, rot: -18, col: C.electric, dur: OP, nodes: [[C.mint, 14], [C.violet, 9]] },
    { rx: 130, ry: 50, rot: 24, col: C.violet, dur: OP / 1.5, nodes: [[C.electric, 11]] },
    { rx: 92, ry: 34, rot: -40, col: C.mint, dur: OP / 2, nodes: [[C.ink, 8], [C.mint, 7]] },
  ];
  const layers = [];
  // Core pulse
  layers.push(layer('core', [
    group([el(58, 58), fill(C.ink)]),
    group([el(58, 58), fill(C.white, 18)], { p: [-8, -8], s: [60, 60] }),
    group([path([[-11, 1], [-3, 9], [12, -7]]), stroke(C.white, 5)]),
  ], { p: st([cx, cy, 0]), s: anim([[0, [100, 100, 100]], [60, [108, 108, 100]], [120, [100, 100, 100]], [180, [108, 108, 100]], [240, [100, 100, 100]], [300, [108, 108, 100]], [OP, [100, 100, 100]]]) }, OP));
  layers.push(layer('source dial', [
    group([el(94, 94), stroke(C.mint, 3, 65, [2, 10])]),
    group([el(78, 78), fill(C.violet, 18)]),
  ], { p: st([cx, cy, 0]) }, OP));
  // Ripples
  [0, 120, 240].forEach((t0) => layers.push(layer('ripple', [group([el(60, 60), stroke(C.electric, 2)])], {
    p: st([cx, cy, 0]),
    s: anim([[t0, [100, 100, 100]], [t0 + 120, [330, 330, 100]]]),
    o: anim([[t0, 70], [t0 + 120, 0]]),
  }, OP)));
  orbits.forEach((ob) => {
    // Orbit ring (static, dashed)
    layers.push(layer('orbit', [group([el(ob.rx * 2, ob.ry * 2), stroke(ob.col, 1.6, 45, [3, 7])])], { p: st([cx, cy, 0]), r: st(ob.rot) }, OP));
    // Nodes travel along the ellipse: positions sampled per keyframe
    ob.nodes.forEach(([col, size], ni) => {
      const steps = 24; const frames = [];
      const turns = Math.round(OP / ob.dur);
      for (let k = 0; k <= steps * turns; k++) {
        const ang = (k / steps) * Math.PI * 2 + ni * Math.PI;
        const x = Math.cos(ang) * ob.rx; const y = Math.sin(ang) * ob.ry;
        const rr = (ob.rot * Math.PI) / 180;
        frames.push([Math.round((k / (steps * turns)) * OP), [+(cx + x * Math.cos(rr) - y * Math.sin(rr)).toFixed(1), +(cy + x * Math.sin(rr) + y * Math.cos(rr)).toFixed(1), 0]]);
      }
      const pos = { a: 1, k: frames.map(([t, s], i) => (i < frames.length - 1 ? { t, s, i: { x: [1, 1, 1], y: [1, 1, 1] }, o: { x: [0, 0, 0], y: [0, 0, 0] } } : { t, s })) };
      layers.push(layer('node', [
        group([el(size * 2.6, size * 2.6), fill(col, 18)]),
        group([el(size, size), fill(col)]),
        group([el(size * 0.4, size * 0.4), fill(C.white, 80)], { p: [-size * 0.15, -size * 0.15] }),
      ], { p: pos }, OP));
    });
  });
  // Citation chips that blink in
  [[70, 92, 30], [312, 300, 150], [320, 96, 260]].forEach(([x, y, t0]) => layers.push(layer('chip', [
    group([rc(56, 22, 11), fill(C.white), stroke(C.mist, 1.5)]),
    group([el(8, 8), fill(C.mint)], { p: [-16, 0] }),
    group([rc(22, 4, 2), fill(C.mist)], { p: [6, 0] }),
  ], {
    p: st([x, y, 0]),
    s: anim([[t0, [0, 0, 100]], [t0 + 24, [100, 100, 100]], [t0 + 80, [100, 100, 100]], [t0 + 100, [0, 0, 100]]]),
  }, OP)));
  return doc('Rankingfy AI orbit', W, 400, OP, layers);
}

// ── 2. Audit scan: a page is crawled row by row and issues are resolved ───
function auditScan() {
  ind = 0; const OP = 300; const W = 400; const H = 300;
  const layers = [];
  const rows = [[110, 230], [146, 180], [182, 210], [218, 150]];
  // Beam sweeps down
  layers.push(layer('beam', [
    group([rc(300, 3, 1.5), fill(C.mint)]),
    group([rc(300, 36, 6, [0, -18]), fill(C.mint, 14)]),
  ], { p: anim([[0, [200, 84, 0]], [150, [200, 244, 0]], [151, [200, 244, 0]], [300, [200, 84, 0]]]), o: anim([[0, 0], [12, 100], [138, 100], [150, 0], [162, 100], [288, 100], [300, 0]]) }, OP));
  // Check badges pop as beam passes each row
  rows.forEach(([y], i) => {
    const t0 = 20 + i * 34;
    layers.push(layer(`check-${i}`, [
      group([el(22, 22), fill(i === 2 ? C.violet : C.mintInk)]),
      group([path([[-5, 0], [-1.5, 4], [5, -4]]), stroke(C.white, 2.6)]),
    ], { p: st([318, y, 0]), s: anim([[t0, [0, 0, 100]], [t0 + 16, [118, 118, 100]], [t0 + 26, [100, 100, 100]], [270, [100, 100, 100]], [290, [0, 0, 100]]]) }, OP));
  });
  // Rows: grey skeleton bars whose fill shifts to brand as they are scanned
  rows.forEach(([y, w], i) => {
    const t0 = 18 + i * 34;
    layers.push(layer(`row-${i}`, [
      group([rc(w, 12, 6, [w / 2 - 120, 0]), fill(C.electric, anim([[0, 0], [t0, 0], [t0 + 20, 100], [270, 100], [295, 0]]))]),
      group([rc(w, 12, 6, [w / 2 - 120, 0]), fill(C.mist)]),
      group([rc(26, 26, 7), fill(C.sky)], { p: [-150, 0] }),
    ], { p: st([200, y, 0]) }, OP));
  });
  // Browser window
  layers.push(layer('window', [
    ...[110, 146, 182, 218].map(y => group([rc(284, 30, 9, [0, y-150]), fill(C.sky, 45)])),
    group([el(8, 8), fill('#FF8A80')], { p: [-130, -98] }),
    group([el(8, 8), fill('#FFD166')], { p: [-116, -98] }),
    group([el(8, 8), fill(C.mint)], { p: [-102, -98] }),
    group([rc(150, 12, 6, [30, -98]), fill(C.sky)]),
    group([path([[-160, -82], [160, -82]]), stroke(C.mist, 1.5)]),
    group([rc(320, 220, 18), fill(C.white), stroke(C.mist, 2)]),
  ], { p: st([200, 150, 0]) }, OP));
  // Shadow
  layers.push(layer('shadow', [group([rc(300, 30, 15), fill(C.ink, 10)])], { p: st([206, 272, 0]) }, OP));
  return doc('Rankingfy audit scan', W, H, OP, layers);
}

// ── 3. Growth: bars rise, the trend line draws, the goal is reached ───────
function growth() {
  ind = 0; const OP = 300; const W = 400; const H = 300;
  const layers = [];
  const pts = [[60, 220], [110, 205], [160, 212], [210, 176], [260, 160], [310, 118], [350, 84]];
  // Goal flag
  layers.push(layer('flag', [
    group([path([[0, 0], [0, -34]]), stroke(C.navy, 2.5)]),
    group([path([[0, -34], [22, -27], [0, -20]], true), fill(C.mint)]),
  ], { p: st([350, 78, 0]), s: anim([[150, [0, 0, 100]], [175, [110, 110, 100]], [185, [100, 100, 100]], [280, [100, 100, 100]], [298, [0, 0, 100]]]) }, OP));
  // End dot
  layers.push(layer('dot', [group([el(26, 26), fill(C.ink, 18)]), group([el(13, 13), fill(C.white), stroke(C.ink, 3.5)])],
    { p: st([350, 84, 0]), s: anim([[130, [0, 0, 100]], [150, [120, 120, 100]], [160, [100, 100, 100]], [280, [100, 100, 100]], [298, [0, 0, 100]]]) }, OP));
  // Line (trim path)
  const v = pts.map(([x, y]) => [x - 200, y - 150]);
  layers.push(layer('trend points', v.slice(1, -1).map(point =>
    group([el(9, 9, point), fill(C.white), stroke(C.ink, 2.5)])
  ), { p: st([200, 150, 0]), o: anim([[0, 0], [110, 0], [145, 100], [270, 100], [285, 0]]) }, OP));
  layers.push(layer('line', [group([path(v), stroke(C.ink, 5), trim(anim([[30, 0], [140, 100], [280, 100], [298, 0]]))])], { p: st([200, 150, 0]) }, OP));
  // Area under the line
  layers.push(layer('area', [group([path([...v, [150, 90], [-140, 90]], true), fill(C.electric, anim([[60, 0], [150, 16], [280, 16], [298, 0]]))])], { p: st([200, 150, 0]) }, OP));
  // Bars grow from baseline (anchor at bottom)
  [[70, 40], [120, 58], [170, 50], [220, 84], [270, 98], [320, 132]].forEach(([x, h], i) => {
    const t0 = 8 + i * 12;
    layers.push(layer(`bar-${i}`, [group([rc(26, h, 6, [0, -h / 2]), fill(i === 5 ? C.violet : C.sky)])], {
      p: st([x, 240, 0]),
      s: anim([[t0, [100, 0, 100]], [t0 + 30, [100, 100, 100]], [280, [100, 100, 100]], [298, [100, 0, 100]]]),
    }, OP));
  });
  // Grid
  layers.push(layer('grid', [0, 1, 2, 3].map((i) => group([path([[-170, 0], [170, 0]]), stroke(C.mist, 1.2, 70, [4, 6])], { p: [0, -i * 50] })), { p: st([200, 240, 0]) }, OP));
  return doc('Rankingfy growth', W, H, OP, layers);
}

// ── 4. Local pin: a business pin drops into the map with ripples ──────────
function localPin() {
  ind = 0; const OP = 240; const W = 320; const H = 300;
  const layers = [];
  // Teardrop map pin with explicit bezier handles (top, right, tip, left)
  const pinPath = { ty: 'sh', nm: 'Pin', ks: st({
    v: [[0, -48], [25, -23], [0, 20], [-25, -23]],
    i: [[-13.8, 0], [0, -13.8], [8, -10], [0, 12]],
    o: [[13.8, 0], [0, 12], [-8, -10], [0, -13.8]],
    c: true,
  }) };
  layers.push(layer('pin', [
    group([el(16, 16), fill(C.white)], { p: [0, -23] }),
    group([pinPath, fill(C.mintInk)]),
  ], {
    p: anim([[0, [160, 40, 0]], [36, [160, 150, 0]], [48, [160, 134, 0]], [60, [160, 150, 0]], [200, [160, 150, 0]], [230, [160, 40, 0]]]),
    o: anim([[0, 0], [12, 100], [210, 100], [230, 0]]),
  }, OP));
  layers.push(layer('pin-shadow', [group([el(34, 10), fill(C.navy, 22)])], {
    p: st([160, 172, 0]), s: anim([[0, [30, 30, 100]], [36, [100, 100, 100]], [48, [80, 80, 100]], [60, [100, 100, 100]], [200, [100, 100, 100]], [230, [30, 30, 100]]]),
  }, OP));
  [48, 98, 148].forEach((t0) => layers.push(layer('ripple', [group([el(60, 22), stroke(C.mint, 2.5)])], {
    p: st([160, 172, 0]), s: anim([[t0, [60, 60, 100]], [t0 + 70, [360, 360, 100]]]), o: anim([[t0, 90], [t0 + 70, 0]]),
  }, OP)));
  // Other places (dim) and route
  [[60, 90], [262, 110], [230, 240], [78, 222]].forEach(([x, y]) => layers.push(layer('place', [group([el(10, 10), fill(C.electric, 45)])], { p: st([x, y, 0]) }, OP)));
  layers.push(layer('route', [group([path([[-100, 70], [-60, 40], [-10, 40], [0, 14]]), stroke(C.ink, 3, 80, [2, 8]), trim(anim([[60, 0], [130, 100], [200, 100], [230, 0]]))])], { p: st([160, 150, 0]) }, OP));
  layers.push(layer('you', [group([el(26, 26), fill(C.electric, 25)]), group([el(12, 12), fill(C.ink), stroke(C.white, 3)])], { p: st([60, 220, 0]) }, OP));
  // Streets
  layers.push(layer('streets', [
    group([path([[-160, -40], [160, -40]]), stroke(C.white, 14)]),
    group([path([[-160, 60], [160, 60]]), stroke(C.white, 10)]),
    group([path([[-70, -150], [-70, 150]]), stroke(C.white, 12)]),
    group([path([[90, -150], [90, 150]]), stroke(C.white, 8)]),
    group([path([[-160, 120], [-40, 40], [160, 20]]), stroke(C.sky, 22, 100)]),
  ], { p: st([160, 150, 0]) }, OP));
  layers.push(layer('city blocks', [
    ...[-114, -32, 38, 122].flatMap(x => [-100, 10, 104].map(y =>
      group([rc(50, 52, 7, [x, y]), fill(x === 38 || y === 104 ? '#cbeee4' : '#d8e4f8')])
    )),
  ], { p: st([160, 150, 0]) }, OP));
  layers.push(layer('ground', [group([rc(320, 300, 28), fill('#EEF3FB')])], { p: st([160, 150, 0]) }, OP));
  return doc('Rankingfy local pin', W, H, OP, layers);
}

mkdirSync('public/lottie', { recursive: true });
const out = { 'ai-orbit': aiOrbit(), 'audit-scan': auditScan(), growth: growth(), 'local-pin': localPin() };
for (const [name, data] of Object.entries(out)) {
  const json = JSON.stringify(data);
  writeFileSync(`public/lottie/${name}.json`, json);
  console.log(`public/lottie/${name}.json  ${(json.length / 1024).toFixed(1)} KB  ${data.layers.length} layers`);
}
