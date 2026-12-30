import { generate, type Difficulty } from '@ensj/sudoku'
import { useEffect, useState } from 'preact/hooks'
import { Button } from './Button'
import { SudokuCell } from './SudokuCell'
import useEventListener from '../../hooks/useEventListener'

const toGuesses = (p: string) => p.split('').map((c) => (/[1-9]/.test(c) ? Number(c) : -1))

function formatTime(seconds: number): string {
  const pad = (n: number) => n.toString().padStart(2, '0')
  const h = Math.floor(seconds / 3600)
  const m = Math.floor(seconds / 60) % 60
  return h > 0 ? `${h}:${pad(m)}:${pad(seconds % 60)}` : `${m}:${pad(seconds % 60)}`
}

// Indices that repeat a digit within a row, column or box.
function findConflicts(g: number[]): boolean[] {
  const bad = new Array(81).fill(false)
  for (let i = 0; i < 9; i++) {
    const seen: number[][] = [new Array(10).fill(-1), new Array(10).fill(-1), new Array(10).fill(-1)]
    for (let j = 0; j < 9; j++) {
      const idx = [i * 9 + j, j * 9 + i, Math.floor(i / 3) * 27 + (i % 3) * 3 + Math.floor(j / 3) * 9 + (j % 3)]
      idx.forEach((k, s) => {
        const v = g[k]
        if (v === -1) return
        if (seen[s][v] === -1) seen[s][v] = k
        else bad[seen[s][v]] = bad[k] = true
      })
    }
  }
  return bad
}

export default function SudokuGame() {
  const [puzzle, setPuzzle] = useState(() => generate('medium'))
  const [guesses, setGuesses] = useState(() => toGuesses(puzzle))
  const [selected, setSelected] = useState(-1)
  const [loading, setLoading] = useState<Difficulty | null>(null)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)

  const incorrect = findConflicts(guesses)
  const solved = !guesses.includes(-1) && !incorrect.includes(true)

  useEffect(() => {
    if (startedAt === null || solved) return
    const tick = () => setElapsed(Math.floor((Date.now() - startedAt) / 1000))
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [startedAt, solved])

  const start = () => setStartedAt((s) => s ?? Date.now())

  const put = (v: number) => {
    if (selected === -1 || puzzle[selected] !== '.') return
    start()
    setGuesses(guesses.map((g, i) => (i === selected ? v : g)))
  }

  useEventListener('keydown', (e) => {
    const k = (e as KeyboardEvent).key
    if (/^[1-9]$/.test(k)) put(Number(k))
    else if (k === 'Backspace' || k === 'Delete') put(-1)
  })

  const regenerate = (d: Difficulty) => {
    setLoading(d)
    // Let the loading label paint before the synchronous generator runs.
    setTimeout(() => {
      const p = generate(d)
      setPuzzle(p)
      setGuesses(toGuesses(p))
      setSelected(-1)
      setStartedAt(null)
      setElapsed(0)
      setLoading(null)
    }, 20)
  }

  return (
    <div class="sudoku">
      <div class="row">
        {(['easy', 'medium', 'hard'] as const).map((d) => (
          <Button disabled={loading !== null} onClick={() => regenerate(d)}>
            {d.charAt(0).toUpperCase() + d.slice(1)}
            {loading === d && '…'}
          </Button>
        ))}
        <span class="timer" data-testid="timer">
          {formatTime(elapsed)}
          {solved && ' - solved'}
        </span>
      </div>
      <div class="grid" role="grid" aria-label="Sudoku board">
        {guesses.map((g, i) => (
          <SudokuCell
            key={`${puzzle}-${i}`}
            guess={g}
            incorrect={incorrect[i]}
            given={puzzle[i] !== '.'}
            selected={selected === i}
            onClick={() => {
              start()
              setSelected(i)
            }}
          />
        ))}
      </div>
      <div class="pad">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => (
          <Button onClick={() => put(v)}>{v}</Button>
        ))}
        <Button aria-label="Clear cell" onClick={() => put(-1)}>
          x
        </Button>
      </div>
    </div>
  )
}
