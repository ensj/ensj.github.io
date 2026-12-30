import { describe, expect, test } from 'vitest'
import { buildWorld, LIVED } from '../../src/rail/network.js'

describe('buildWorld', () => {
  for (const [W, H, colL, colR] of [[1440, 900, 356, 1084], [390, 844, 0, 390]]) {
    const world = buildWorld(W, H, colL, colR)
    const hidden = ([x]) => x > colL + 12 && x < colR - 12

    test(`trains enter and leave unseen, ${W}x${H}`, () => {
      for (const { t, path } of world.runs) {
        const first = path.pts[0], last = path.pts[path.pts.length - 1]
        expect(path.fromOffscreen || hidden(first), `${t.id} start ${first}`).toBe(true)
        expect(path.toOffscreen || hidden(last), `${t.id} end ${last}`).toBe(true)
      }
    })

    test(`stations are non-empty and strictly increasing, ${W}x${H}`, () => {
      for (const { t, path } of world.runs) {
        expect(path.stations.length, t.id).toBeGreaterThan(0)
        for (let i = 1; i < path.stations.length; i++)
          expect(path.stations[i], t.id).toBeGreaterThan(path.stations[i - 1])
      }
    })

    test(`homes are always shown, ${W}x${H}`, () => {
      for (const name of LIVED) expect(world.shown.has(name), name).toBe(true)
    })
  }
})
