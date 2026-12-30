import { useState } from 'preact/hooks'

const PITCH = 54

export default function TransposeDemo({ size = 4 }: { size?: number }) {
  const [flipped, setFlipped] = useState(false)
  const span = size * PITCH - 8
  const cells = Array.from({ length: size * size }, (_, i) => ({ r: Math.floor(i / size), c: i % size, n: i + 1 }))

  return (
    <div class="demo">
      <div class="label"><span>{`<TransposeDemo size={${size}} />`}</span><span>component inside a post</span></div>
      <div class="grid4" style={{ width: span + 'px', height: span + 'px' }}>
        {cells.map(({ r, c, n }) => (
          <div
            key={n}
            class={'cell' + (r === c ? ' diag' : '')}
            style={{ left: (flipped ? r : c) * PITCH + 'px', top: (flipped ? c : r) * PITCH + 'px' }}
          >
            {n}
          </div>
        ))}
      </div>
      <button class="btn" type="button" onClick={() => setFlipped(f => !f)}>Transpose</button>
    </div>
  )
}
