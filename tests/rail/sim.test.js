import { describe, expect, test } from 'vitest'
import { buildWorld, TRAINS } from '../../src/rail/network.js'
import { sameLayout, layoutHeight } from '../../src/rail/render.js'
import { legPos, planLeg, startRuns, step } from '../../src/rail/sim.js'

// mulberry32: a seeded rand so a run is reproducible.
function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const DT = 1 / 60
const train = () => ({ t: { accel: 4 }, vmax: 60 })

describe('planLeg and legPos', () => {
  const legs = [
    { name: 'D=400 from rest', to: 400, moving: false },
    { name: 'D=60 from rest', to: 60, moving: false },
    { name: 'D=400 already moving', to: 400, moving: true },
    { name: 'open leg from rest', to: undefined, moving: false },
  ]
  for (const { name, to, moving } of legs) {
    test(name, () => {
      const r = train()
      planLeg(r, 0, to, moving)
      const L = r.leg
      const frames = Number.isFinite(L.total) ? Math.ceil(L.total / DT) + 5 : Math.ceil(10 / DT)
      let s = legPos(L), v = moving ? r.vmax : 0
      for (let i = 0; i < frames; i++) {
        L.t = Math.min(L.t + DT, L.total)
        const next = legPos(L)
        const speed = (next - s) / DT
        expect(next).toBeGreaterThanOrEqual(s)
        expect(Math.abs(speed - v)).toBeLessThan(1)
        s = next
        v = speed
      }
      if (to === undefined) expect(v).toBeCloseTo(r.vmax, 6)
      else {
        expect(Math.abs(s - to)).toBeLessThan(1e-6)
        expect(v).toBe(0)
      }
    })
  }
})

describe('scheduling', () => {
  for (const [W, H, colL, colR] of [[1440, 900, 356, 1084], [1200, 800, 220, 980]]) {
    test(`at most 3 active and every train runs, ${W}x${H}`, () => {
      const rand = seeded(7)
      const { runs } = buildWorld(W, H, colL, colR)
      startRuns(runs, false, rand)
      const seen = new Set()
      let maxActive = 0
      for (let f = 0; f < 600 / DT; f++) {
        for (const r of runs) if (r.active) step(r, DT, runs, rand)
        const active = runs.filter((r) => r.active)
        maxActive = Math.max(maxActive, active.length)
        for (const r of active) seen.add(r.t.id)
      }
      expect(maxActive).toBeLessThanOrEqual(3)
      expect([...seen].sort()).toEqual(TRAINS.map((t) => t.id).sort())
    })
  }
})

describe('sameLayout', () => {
  const base = { W: 390, H: 844, left: 0, right: 390 }
  test('ignores a phone toolbar height change', () => {
    expect(sameLayout(base, { ...base, H: 760 })).toBe(true)
  })
  test('rebuilds on width, column or large height change', () => {
    expect(sameLayout(base, { ...base, W: 844 })).toBe(false)
    expect(sameLayout(base, { ...base, left: 20 })).toBe(false)
    expect(sameLayout(base, { ...base, H: 500 })).toBe(false)
  })
})

describe('layoutHeight', () => {
  test('uses the larger of inner and large viewport height', () => {
    expect(layoutHeight(760, 844)).toBe(844)
    expect(layoutHeight(844, 760)).toBe(844)
  })
  test('falls back to innerHeight when lvh is unsupported', () => {
    expect(layoutHeight(760, 0)).toBe(760)
  })
})
