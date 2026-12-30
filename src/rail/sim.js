export const ACTIVE = 3;
export const DWELL = 2.4;
export const FADE = 0.8;
export const EDGE_FADE = 150;  // px over which a train fades where its path ends behind the page

// One leg runs from rest (or already at speed) to rest at the next stop, or on for good after the
// last one. Speed follows smoothstep ramps, so acceleration also starts and ends at zero.
export function planLeg(r, from, to, moving) {
  const D = to === undefined ? Infinity : to - from;
  const ramps = (moving ? 0 : 1) + (to === undefined ? 0 : 1);
  const ta = r.t.accel;
  let vp = r.vmax;
  if (ramps && ramps * vp * vp * ta / (2 * r.vmax) > D) vp = Math.sqrt(2 * D * r.vmax / (ta * ramps));
  const T = ta * vp / r.vmax, dr = vp * T / 2;
  const cruise = Math.max(0, (D - dr * ramps) / vp);
  const up = !moving, down = to !== undefined;
  r.leg = { from, D, vp, T, dr, up, down, cruise, t: 0, total: (up ? T : 0) + cruise + (down ? T : 0) };
}

export const rampDist = (u) => u * u * u - u * u * u * u / 2;  // ∫ smoothstep; 1/2 at u = 1

export function legPos(L) {
  let t = L.t, d = 0;
  if (L.up) { if (t < L.T) return L.vp * L.T * rampDist(t / L.T); t -= L.T; d = L.dr; }
  if (t < L.cruise) return d + L.vp * t;
  return L.D - L.vp * L.T * rampDist(Math.max(0, L.T - (t - L.cruise)) / L.T);
}

// A train rolls in at speed from an off-screen spur, or fades in at speed behind the page column.
export function spawn(r, at) {
  const p = r.path;
  r.s = at ?? (p.fromOffscreen ? 0 : Math.min(r.consist, p.length));
  r.dwell = 0;
  r.ramp = at != null || p.fromOffscreen ? 1 : 0;
  r.alpha = r.ramp;
  r.next = p.stations.findIndex(x => x > r.s + 0.5);
  if (r.next < 0) r.next = p.stations.length;
  planLeg(r, r.s, p.stations[r.next], at == null);
}

function activate(r, wait) { r.active = true; r.wait = wait; spawn(r, null); }

// A leaving train hands its slot to a different idle one, so at most ACTIVE run at once.
export function pickIdle(runs, except, rand) {
  const idle = runs.filter(x => !x.active && x !== except);
  return idle[Math.floor(rand() * idle.length)];
}

export function startRuns(runs, still, rand) {
  for (let k = 0; k < ACTIVE; k++) {
    const r = pickIdle(runs, null, rand);
    if (still) { r.active = true; spawn(r, r.path.stations[Math.min(1, r.path.stations.length - 1)]); }
    else activate(r, k * 3);
  }
}

export function step(r, dt, runs, rand) {
  if (r.wait > 0) { r.wait -= dt; return; }
  const p = r.path;
  r.ramp = Math.min(1, r.ramp + dt / FADE);
  if (r.dwell > 0) {
    r.dwell -= dt;
    if (r.dwell <= 0) planLeg(r, r.s, p.stations[r.next], false);
  } else {
    const L = r.leg;
    L.t = Math.min(L.t + dt, L.total);
    r.s = L.from + legPos(L);
    if (L.t >= L.total) {
      r.dwell = DWELL;
      do r.next++; while (p.stations[r.next] !== undefined && p.stations[r.next] <= r.s + 0.5);
    }
  }
  const fadeOut = p.toOffscreen ? 1 : Math.max(0, Math.min(1, (p.length - r.s) / EDGE_FADE));
  r.alpha = Math.min(r.ramp, fadeOut);
  const end = p.toOffscreen ? p.length + r.consist : p.length;
  if (r.s >= end) { r.active = false; activate(pickIdle(runs, r, rand), 1 + rand() * 3); }
}
