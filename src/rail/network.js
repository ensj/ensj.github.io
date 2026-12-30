// Stations in viewport fractions, not to scale. Korea runs across the top; the US below is one
// network: the West Coast down the left, the Water Level Route nearly level across to Albany and
// Boston, and the Pennsylvania loop under it through Harrisburg and Philadelphia up to New York.
export const NODES = {
  'Seoul': [0.02, 0.07], 'Suwon': [0.08, 0.10], 'Cheonan': [0.15, 0.14], 'Daejeon': [0.23, 0.17],
  'Gimcheon': [0.31, 0.19], 'Dongdaegu': [0.39, 0.20], 'Miryang': [0.45, 0.22], 'Busan': [0.50, 0.25],

  'San Francisco': [0.02, 0.36], 'Santa Clara': [0.09, 0.56], 'Salinas': [0.12, 0.70],
  'San Luis Obispo': [0.13, 0.79], 'Santa Barbara': [0.16, 0.87], 'Los Angeles': [0.20, 0.95],
  'Oakland': [0.15, 0.46], 'Sacramento': [0.21, 0.40], 'Salt Lake City': [0.29, 0.37], 'Denver': [0.37, 0.42],
  'Omaha': [0.46, 0.42], 'Chicago': [0.54, 0.40], 'Cleveland': [0.62, 0.36], 'Buffalo': [0.71, 0.32],
  'Albany': [0.80, 0.27], 'Poughkeepsie': [0.84, 0.43],
  'Pittsburgh': [0.62, 0.80], 'Harrisburg': [0.80, 0.97], 'Lancaster': [0.84, 0.95], 'Paoli': [0.865, 0.91],
  'Philadelphia': [0.89, 0.84], 'Trenton': [0.905, 0.76], 'Newark': [0.91, 0.69], 'New York Penn': [0.90, 0.60],
  'New Rochelle': [0.93, 0.51], 'Stamford': [0.955, 0.43], 'New Haven': [0.975, 0.33], 'Providence': [0.985, 0.23],
  'Boston': [0.97, 0.13],
};

export const LIVED = ['Seoul', 'Santa Clara', 'Stamford', 'Boston'];

// Line ends that run on off-screen. Busan is a real terminus by the sea, so it gets none.
export const SPUR_NODES = ['Seoul', 'San Francisco', 'Los Angeles', 'Boston'];

// A node's curve tangent comes from the first line it sits inside; a branch leaving a trunk
// blends that tangent with its own direction so it peels off instead of hooking.
export const LINES = [
  { color: '#F8CDD0', nodes: ['Seoul', 'Suwon', 'Cheonan', 'Daejeon', 'Gimcheon', 'Dongdaegu', 'Miryang', 'Busan'] },
  { color: '#B5DAD3', nodes: ['San Francisco', 'Santa Clara', 'Salinas', 'San Luis Obispo', 'Santa Barbara', 'Los Angeles'] },
  { color: '#C2CCE4', nodes: ['Chicago', 'Pittsburgh', 'Harrisburg', 'Lancaster', 'Paoli', 'Philadelphia', 'Trenton', 'Newark',
    'New York Penn', 'New Rochelle', 'Stamford', 'New Haven', 'Providence', 'Boston'] },
  { color: '#EBD7A2', nodes: ['Santa Clara', 'Oakland', 'Sacramento', 'Salt Lake City', 'Denver', 'Omaha', 'Chicago', 'Cleveland',
    'Buffalo', 'Albany', 'Boston'] },
  { color: '#C6DBBE', nodes: ['Albany', 'Poughkeepsie', 'New York Penn'] },
];

// Top service speeds (km/h). Accel = seconds to reach top speed on screen.
export const TRAINS = [
  { id: 'saemaul', art: 'saemaul', name: 'Saemaul-ho', kmh: 150, accel: 3.5, livery: '#3A6FB0', cars: ['stream', 'stream', 'stream'],
    route: ['Seoul', 'Suwon', 'Cheonan', 'Daejeon', 'Gimcheon', 'Dongdaegu', 'Miryang', 'Busan'] },
  { id: 'daylight', art: 'gs4', name: 'SP GS-4 Coast Daylight', kmh: 177, accel: 5, livery: '#E07A3F', cars: ['stream', 'stream', 'stream'],
    route: ['San Francisco', 'Santa Clara', 'Salinas', 'San Luis Obispo', 'Santa Barbara', 'Los Angeles'] },
  { id: 'zephyr', art: 'f7', name: 'California Zephyr, EMD F7', kmh: 127, accel: 4, livery: '#5B7083', cars: ['stream', 'stream', 'stream'],
    route: ['Chicago', 'Omaha', 'Denver', 'Salt Lake City', 'Sacramento', 'Oakland'] },
  { id: 'lakeshore', art: 'f7', name: 'Lake Shore Limited', kmh: 127, accel: 4, livery: '#4F7F6A', cars: ['coach', 'coach', 'coach'],
    route: ['Chicago', 'Cleveland', 'Buffalo', 'Albany', 'Poughkeepsie', 'New York Penn'] },
  { id: 'keystone', art: 'gg1', name: 'PRR GG1', kmh: 161, accel: 3, livery: '#B88A1E', cars: ['coach', 'coach', 'coach'],
    route: ['Harrisburg', 'Lancaster', 'Paoli', 'Philadelphia', 'Trenton', 'Newark', 'New York Penn'] },
  { id: 'hellgate', art: 'gg1', name: 'GG1, Amtrak era', kmh: 161, accel: 3, livery: '#C8323C', cars: ['coach', 'coach', 'coach'],
    route: ['New York Penn', 'New Rochelle', 'Stamford'] },
  { id: 'merchants', art: 'f7', name: 'New Haven FL9, Merchants Limited', kmh: 145, accel: 4, livery: '#3A3A3A', cars: ['coach', 'coach', 'coach'],
    route: ['Boston', 'Providence', 'New Haven', 'Stamford', 'New Rochelle', 'New York Penn'] },
];

const PX_PER_KMH = 0.42;
export const SCALE = 0.9;           // 80-unit locomotive art drawn 72px long
export const LOCO_LEN = 80 * SCALE;
export const CAR_LEN = 60 * SCALE;
export const COUPLER = 1.5;
export const consistLen = (t) => LOCO_LEN + t.cars.length * (CAR_LEN + COUPLER);
// A train stopped centred on a station spans half its length each way; closer stations get
// dropped so a stopped train never covers a second one.
const STOP_GAP = Math.max(...TRAINS.map(consistLen)) / 2 + 40;

const edgeKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const edgeFrom = (w, a, b) => { const e = w.edges.get(edgeKey(a, b)); return e.a === a ? e.pts : e.pts.slice().reverse(); };
const unit = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

function straight(from, dir, until) {
  const out = [];
  for (let d = 3; d < 3000; d += 3) {
    const p = [from[0] + dir[0] * d, from[1] + dir[1] * d];
    out.push(p);
    if (until(p, d)) break;
  }
  return out;
}

// Each edge is one cubic Hermite curve built from shared node tangents, so every
// train that uses an edge rides exactly the same track.
function buildNetwork(w) {
  const { W, H } = w;
  const pos = w.pos = {};
  for (const [name, [fx, fy]] of Object.entries(NODES)) pos[name] = [fx * W, 24 + fy * (H - 60)];
  const tangent = {};
  LINES.forEach((line, li) => line.nodes.forEach((name, i, n) => {
    const interior = i > 0 && i < n.length - 1;
    if (tangent[name] && !(interior && tangent[name].end)) return;
    const a = pos[n[Math.max(0, i - 1)]], b = pos[n[Math.min(n.length - 1, i + 1)]];
    const [x, y] = unit(b[0] - a[0], b[1] - a[1]);
    tangent[name] = { x, y, end: !interior, line: li };
  }));
  const edges = w.edges = new Map();
  LINES.forEach((line, li) => {
    for (let i = 0; i < line.nodes.length - 1; i++) {
      const a = line.nodes[i], b = line.nodes[i + 1];
      const A = pos[a], B = pos[b], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const chord = unit(B[0] - A[0], B[1] - A[1]);
      const dir = (t) => {
        const o = t.x * chord[0] + t.y * chord[1] < 0 ? -1 : 1;
        return t.line === li ? [t.x * o, t.y * o] : unit(t.x * o + chord[0], t.y * o + chord[1]);
      };
      const ta = dir(tangent[a]), tb = dir(tangent[b]);
      const pts = [];
      const steps = Math.max(8, Math.ceil(L / 3));
      let len = 0;
      for (let k = 0; k <= steps; k++) {
        const u = k / steps, u2 = u * u, u3 = u2 * u;
        const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
        pts.push([h00 * A[0] + h10 * ta[0] * L + h01 * B[0] + h11 * tb[0] * L,
                  h00 * A[1] + h10 * ta[1] * L + h01 * B[1] + h11 * tb[1] * L]);
        if (k) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      }
      edges.set(edgeKey(a, b), { a, b, pts, len, ferry: !!line.ferry, label: line.label, color: line.color });
    }
  });
  const degree = {};
  for (const e of edges.values()) { degree[e.a] = (degree[e.a] || 0) + 1; degree[e.b] = (degree[e.b] || 0) + 1; }
  // Spur nodes continue straight off-screen along their line's end direction.
  const spurs = w.spurs = {};
  w.stubs = [];
  const offscreen = (p) => p[0] < -90 || p[0] > W + 90 || p[1] < -90 || p[1] > H + 90;
  for (const name of SPUR_NODES) {
    const line = LINES.find(l => l.nodes[0] === name || l.nodes[l.nodes.length - 1] === name);
    const n = line.nodes, nb = n[0] === name ? n[1] : n[n.length - 2];
    const pts = edgeFrom(w, name, nb);
    const k = Math.min(10, pts.length - 1);
    spurs[name] = straight(pts[0], unit(pts[0][0] - pts[k][0], pts[0][1] - pts[k][1]), offscreen).reverse();
  }
  // Thin crowded stations along each line; ends, junctions, termini and homes always stay.
  const keep = new Set(LIVED);
  for (const t of TRAINS) { keep.add(t.route[0]); keep.add(t.route[t.route.length - 1]); }
  for (const [name, d] of Object.entries(degree)) if (d !== 2) keep.add(name);
  const shown = w.shown = new Set(keep);
  for (const line of LINES) {
    const n = line.nodes, along = [0];
    for (let i = 1; i < n.length; i++) along.push(along[i - 1] + edges.get(edgeKey(n[i - 1], n[i])).len);
    let last = -Infinity;
    n.forEach((name, i) => {
      if (keep.has(name)) { last = along[i]; return; }
      const j = n.findIndex((m, k) => k > i && keep.has(m));
      const next = j < 0 ? Infinity : along[j];
      if (along[i] - last >= STOP_GAP && next - along[i] >= STOP_GAP) { shown.add(name); last = along[i]; }
    });
  }
}

const headDir = (pts) => { const p = pts[pts.length - 1], q = pts[Math.max(0, pts.length - 11)]; return unit(p[0] - q[0], p[1] - q[1]); };
const startDir = (pts) => { const p = pts[0], q = pts[Math.min(10, pts.length - 1)]; return unit(q[0] - p[0], q[1] - p[1]); };

// The node after `end` that continues most nearly straight from `prev`; never a reversal.
function onward(w, prev, end) {
  const into = headDir(edgeFrom(w, prev, end));
  let best = null, bestDot = 0.2;
  for (const e of w.edges.values()) {
    if (e.a !== end && e.b !== end) continue;
    const other = e.a === end ? e.b : e.a;
    if (other === prev) continue;
    const d = startDir(edgeFrom(w, end, other));
    const dot = d[0] * into[0] + d[1] * into[1];
    if (dot > bestDot) { bestDot = dot; best = other; }
  }
  return best;
}

// Track past `end` arriving from `prev`, followed until it leaves the screen along a spur or has run
// a whole train's length behind the page column, so a train never vanishes in view.
// A dead end gets a short drawn stub so the train can still centre on the platform.
function beyond(w, prev, end, need, consist) {
  const out = [], seen = new Set([prev, end]);
  const behind = (p) => p[0] > w.colL + 12 && p[0] < w.colR - 12;
  let len = 0, hiddenRun = 0, last = w.pos[end];
  for (;;) {
    if (w.spurs[end]) return { pts: out.concat(w.spurs[end].slice().reverse()), off: true };
    const next = onward(w, prev, end);
    if (!next || seen.has(next)) break;
    seen.add(next);
    for (const p of edgeFrom(w, end, next).slice(1)) {
      const d = Math.hypot(p[0] - last[0], p[1] - last[1]);
      out.push(p); len += d; last = p;
      hiddenRun = behind(p) ? hiddenRun + d : 0;
      if (hiddenRun >= consist + 40 && len >= need) return { pts: out, off: false };
    }
    prev = end; end = next;
  }
  if (len >= need) return { pts: out, off: false };
  const ref = out.length > 10 ? out : edgeFrom(w, prev, end).concat(out);
  const p = ref[ref.length - 1];
  const stub = straight(p, headDir(ref), (_, d) => d >= need - len);
  w.stubs.push({ pts: [p, ...stub], color: w.edges.get(edgeKey(prev, end))?.color });
  return { pts: out.concat(stub), off: false };
}

function trainPath(w, route, consist) {
  const pts = [];
  const stops = [];
  for (let i = 0; i < route.length - 1; i++) {
    const seg = edgeFrom(w, route[i], route[i + 1]);
    if (i === 0) stops.push({ name: route[0], idx: 0 });
    pts.push(...(i === 0 ? seg : seg.slice(1)));
    stops.push({ name: route[i + 1], idx: pts.length - 1 });
  }
  const lead = beyond(w, route[1], route[0], consist, consist);
  const tail = beyond(w, route[route.length - 2], route[route.length - 1], consist / 2 + 12, consist);
  pts.unshift(...lead.pts.reverse());
  for (const st of stops) st.idx += lead.pts.length;
  pts.push(...tail.pts);
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const length = acc[acc.length - 1];
  // Trains stop with their middle at the station.
  const stations = stops.filter(s => w.shown.has(s.name)).map(s => Math.min(acc[s.idx] + consist / 2, length));
  return { pts, acc, length, stations, fromOffscreen: lead.off, toOffscreen: tail.off };
}

export function buildWorld(W, H, colL, colR) {
  const w = { W, H, colL, colR };
  buildNetwork(w);
  const runs = TRAINS.map((t) => {
    const consist = consistLen(t);
    const path = trainPath(w, t.route, consist);
    const vmax = t.kmh * PX_PER_KMH;
    const mirror = path.pts[path.pts.length - 1][0] < path.pts[0][0];
    return { t, path, vmax, mirror, consist, active: false, wait: 0 };
  });
  const { pos, edges, spurs, stubs, shown } = w;
  return { pos, edges, spurs, stubs, shown, runs };
}
