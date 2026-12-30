import { CAR_ART, LOCO_ART } from './art.js';
import { buildWorld, CAR_LEN, COUPLER, LINES, LIVED, LOCO_LEN, SCALE, TRAINS } from './network.js';
import { startRuns, step } from './sim.js';

const BODY_INK = '#B09C9E';
const BODY_FILL = '#FCF8F7';
const LINE = '#F8CDD0';
const STATION_RING = '#F2A5AA';
const LABEL = '#C9B2B4';
const CORAL = '#FA878D';
const CORAL_DEEP = '#B8434D';
const CORAL_SOFT = '#FDE2E2';
const MONO = 'source-code-pro, Menlo, Monaco, Consolas, "Courier New", monospace';

function soften(hex, amount) {
  const paper = [0xFC, 0xF8, 0xF7];
  return '#' + [1, 3, 5].map((i, k) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - amount) + paper[k] * amount).toString(16).padStart(2, '0')).join('');
}

function svgImage(inner, width, livery) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * SCALE * 3}" height="${24 * SCALE * 3}" viewBox="0 0 ${width} 24" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><g stroke="${BODY_INK}" fill="${BODY_FILL}">${inner.body}</g><g stroke="${livery}">${inner.livery}</g></svg>`;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return img;
}

function pointAt(path, s) {
  const { pts, acc } = path;
  if (s <= 0) return pts[0];
  if (s >= path.length) return pts[pts.length - 1];
  let lo = 0, hi = acc.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (acc[mid] < s) lo = mid; else hi = mid; }
  const f = (s - acc[lo]) / (acc[hi] - acc[lo] || 1);
  return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * f, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * f];
}

// Mobile toolbars change only the height by a few percent; rebuilding would respawn every train.
export function sameLayout(prev, next) {
  return prev.W === next.W && prev.left === next.left && prev.right === next.right
    && Math.abs(next.H - prev.H) < prev.H * 0.2;
}

// innerHeight grows when a phone toolbar hides; sizing to the large viewport avoids a bare strip.
export function layoutHeight(inner, lvh) {
  return Math.max(inner, lvh || 0);
}

// lvh is 0 where the unit is unsupported, so layoutHeight falls back to innerHeight.
function viewportHeight() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100lvh;visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  const lvh = probe.offsetHeight;
  probe.remove();
  return layoutHeight(window.innerHeight, lvh);
}

export function startRailMap(canvas, column) {
  const ctx = canvas.getContext('2d');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let still = motion.matches;
  let W = 0, H = 0, dpr = 1, staticLayer = null, world = null, built = null, raf = 0;

  const images = {};
  for (const t of TRAINS) {
    const livery = soften(t.livery, 0.3);
    images[t.id] = svgImage(LOCO_ART[t.art], 80, livery);
    for (const kind of new Set(t.cars)) images[`${t.id}:${kind}`] = svgImage(CAR_ART[kind], 60, livery);
  }

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = viewportHeight();
    canvas.width = W * dpr; canvas.height = H * dpr;
    // Fixed px size so a skipped relayout does not stretch the canvas.
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    const col = column.getBoundingClientRect();
    built = { W, H, left: col.left, right: col.right };
    world = buildWorld(W, H, col.left, col.right);
    startRuns(world.runs, still, Math.random);
    drawStatic();
    if (still) frame(0, 0);
  }

  function labelX(g, name, x) {
    const w = g.measureText(name).width / 2;
    return Math.min(Math.max(x, 8 + w), W - 8 - w);
  }

  function drawStatic() {
    const { pos, edges, spurs, stubs, shown } = world;
    staticLayer = document.createElement('canvas');
    staticLayer.width = W * dpr; staticLayer.height = H * dpr;
    const g = staticLayer.getContext('2d');
    g.scale(dpr, dpr);
    const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
    g.fillStyle = paper;
    g.fillRect(0, 0, W, H);

    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = LINE;
    const spurColor = (name) => LINES.find(l => l.nodes[0] === name || l.nodes.at(-1) === name).color;
    const tracks = [...edges.values(),
      ...Object.entries(spurs).map(([name, pts]) => ({ pts: [...pts, pos[name]], color: spurColor(name) })), ...stubs];
    for (const e of tracks) {
      g.strokeStyle = e.color || LINE;
      g.lineWidth = e.ferry ? 1.6 : 2.5;
      g.setLineDash(e.ferry ? [5, 6] : []);
      g.beginPath();
      e.pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    }
    g.setLineDash([]);

    g.font = `500 10px ${MONO}`;
    g.textAlign = 'center';
    const degree = {};
    for (const e of edges.values()) { degree[e.a] = (degree[e.a] || 0) + 1; degree[e.b] = (degree[e.b] || 0) + 1; }
    for (const e of edges.values()) if (e.label) {
      const [x, y] = e.pts[e.pts.length >> 1];
      g.fillStyle = LABEL; g.fillText(e.label, x, y - 8);
    }
    for (const name of shown) {
      if (LIVED.includes(name)) continue;
      const [x, y] = pos[name];
      const hub = degree[name] > 2 || TRAINS.filter(t => t.route.includes(name)).length > 1;
      g.beginPath();
      if (hub) g.roundRect(x - 8, y - 5, 16, 10, 5); else g.arc(x, y, 4.5, 0, Math.PI * 2);
      g.fillStyle = paper; g.fill();
      g.lineWidth = hub ? 2.2 : 1.8; g.strokeStyle = STATION_RING; g.stroke();
      g.fillStyle = LABEL;
      g.fillText(name, labelX(g, name, x), y + 18);
    }

    // Homes: a soft glow, a solid coral stop and a pill label. The ripples are drawn per frame.
    g.font = `600 10.5px ${MONO}`;
    for (const name of LIVED) {
      const [x, y] = pos[name];
      const glow = g.createRadialGradient(x, y, 0, x, y, 46);
      glow.addColorStop(0, 'rgba(250,135,141,0.22)');
      glow.addColorStop(1, 'rgba(250,135,141,0)');
      g.fillStyle = glow;
      g.fillRect(x - 46, y - 46, 92, 92);
      g.beginPath(); g.arc(x, y, 6.5, 0, Math.PI * 2); g.fillStyle = CORAL; g.fill();
      g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fillStyle = paper; g.fill();
      const w = g.measureText(name).width + 14, lx = labelX(g, name, x), ly = y + 13;
      const px = Math.min(Math.max(lx - w / 2, 6), W - 6 - w);
      g.beginPath(); g.roundRect(px, ly, w, 17, 3); g.fillStyle = CORAL_SOFT; g.fill();
      g.fillStyle = CORAL_DEEP; g.fillText(name, px + w / 2, ly + 12);
    }
  }

  function drawHomes(now) {
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = CORAL;
    LIVED.forEach((name, i) => {
      const [x, y] = world.pos[name];
      for (let k = 0; k < 2; k++) {
        const p = still ? 0.45 + k * 0.25 : (now / 3200 + i * 0.27 + k * 0.5) % 1;
        ctx.globalAlpha = (1 - p) * 0.6;
        ctx.beginPath(); ctx.arc(x, y, 8 + p * 30, 0, Math.PI * 2); ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  }

  function drawVehicle(r, img, center, len) {
    if (center < 0 || center - len / 2 > r.path.length) return;
    const back = pointAt(r.path, center - len / 2), front = pointAt(r.path, center + len / 2);
    const dx = front[0] - back[0], dy = front[1] - back[1];
    ctx.save();
    ctx.translate((back[0] + front[0]) / 2, (back[1] + front[1]) / 2);
    if (r.mirror) { ctx.rotate(Math.atan2(-dy, -dx)); ctx.scale(-1, 1); }
    else ctx.rotate(Math.atan2(dy, dx));
    // The art's own rail is at y=22.5 of 24; pin it to the track so wheels sit on the line.
    ctx.drawImage(img, -len / 2, -22.5 * SCALE, len, 24 * SCALE);
    ctx.restore();
  }

  function frame(dt, now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(staticLayer, 0, 0, W, H);
    drawHomes(now);
    const { runs } = world;
    for (const r of runs) {
      if (!r.active) continue;
      if (!still) step(r, dt, runs, Math.random);
      if (r.alpha <= 0) continue;
      ctx.globalAlpha = r.alpha;
      let back = r.s;
      drawVehicle(r, images[r.t.id], back - LOCO_LEN / 2, LOCO_LEN);
      back -= LOCO_LEN + COUPLER;
      for (const kind of r.t.cars) {
        drawVehicle(r, images[`${r.t.id}:${kind}`], back - CAR_LEN / 2, CAR_LEN);
        back -= CAR_LEN + COUPLER;
      }
    }
    ctx.globalAlpha = 1;
  }

  let last = performance.now();
  function loop(now) {
    frame(Math.min(0.05, (now - last) / 1000), now);
    last = now;
    raf = requestAnimationFrame(loop);
  }

  function run() {
    cancelAnimationFrame(raf);
    if (still) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const col = column.getBoundingClientRect();
      if (built && sameLayout(built, { W: window.innerWidth, H: viewportHeight(), left: col.left, right: col.right })) return;
      layout();
    }, 150);
  });
  motion.addEventListener('change', (e) => { still = e.matches; layout(); run(); });

  layout();
  Promise.all(Object.values(images).map(img => (img.decode ? img.decode().catch(() => {}) : null)))
    .then(() => (document.fonts ? document.fonts.ready : null))
    .then(() => { layout(); run(); });
}
