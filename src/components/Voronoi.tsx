import { Delaunay } from 'd3-delaunay'
import { useEffect, useState } from 'preact/hooks'

const width = 900, height = 600, radius = 20

export default function Voronoi() {
  const [d, setD] = useState('')

  // Random points must not be drawn during render, or server and client markup differ.
  useEffect(() => {
    const vertices = Array.from(poissonDiscSampler(width / 8, height / 8, (width * 7) / 8, (height * 7) / 8, radius))
    setD(Delaunay.from(vertices).voronoi([0.5, 0.5, width - 0.5, height - 0.5]).render())
  }, [])

  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
      <path d={d} fill="var(--coral-soft)" stroke="var(--coral-deep)" stroke-width="1" />
    </svg>
  )
}

function* poissonDiscSampler(x0: number, y0: number, x1: number, y1: number, radius: number) {
  const k = 30
  const width = x1 - x0
  const height = y1 - y0
  const radius2 = radius * radius
  const radius2_3 = 3 * radius2
  const cellSize = radius * Math.SQRT1_2
  const gridWidth = Math.ceil(width / cellSize)
  const gridHeight = Math.ceil(height / cellSize)
  const grid = new Array<number[] | undefined>(gridWidth * gridHeight)
  const queue: number[][] = []

  yield sample(width / 2 + Math.random() * radius, height / 2 + Math.random() * radius)

  pick: while (queue.length) {
    const i = (Math.random() * queue.length) | 0
    const parent = queue[i]

    for (let j = 0; j < k; ++j) {
      const a = 2 * Math.PI * Math.random()
      const r = Math.sqrt(Math.random() * radius2_3 + radius2)
      const x = parent[0] + r * Math.cos(a)
      const y = parent[1] + r * Math.sin(a)
      if (0 <= x && x < width && 0 <= y && y < height && far(x, y)) {
        yield sample(x, y)
        continue pick
      }
    }

    const r = queue.pop() as number[]
    if (i < queue.length) queue[i] = r
  }

  function far(x: number, y: number) {
    const i = (x / cellSize) | 0
    const j = (y / cellSize) | 0
    const i0 = Math.max(i - 2, 0)
    const j0 = Math.max(j - 2, 0)
    const i1 = Math.min(i + 3, gridWidth)
    const j1 = Math.min(j + 3, gridHeight)
    for (let j = j0; j < j1; ++j) {
      const o = j * gridWidth
      for (let i = i0; i < i1; ++i) {
        const s = grid[o + i]
        if (s) {
          const dx = s[0] - x
          const dy = s[1] - y
          if (dx * dx + dy * dy < radius2) return false
        }
      }
    }
    return true
  }

  function sample(x: number, y: number): [number, number] {
    queue.push((grid[gridWidth * ((y / cellSize) | 0) + ((x / cellSize) | 0)] = [x, y]))
    return [x + x0, y + y0]
  }
}
