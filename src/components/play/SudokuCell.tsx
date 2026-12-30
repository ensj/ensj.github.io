import { useState } from 'preact/hooks'

interface Props {
  guess: number
  incorrect: boolean
  given: boolean
  selected: boolean
  onClick: () => void
}

export function SudokuCell({ guess, incorrect, given, selected, onClick }: Props) {
  // Pencil marks live in the cell; they are scratch notes, not game state.
  const [marks, setMarks] = useState<boolean[]>(new Array(9).fill(false))
  const cls = `sq${given ? ' given' : ''}${selected ? ' selected' : ''}${incorrect ? ' bad' : ''}`

  if (given) return <div class={cls}>{guess}</div>
  if (guess !== -1) return <div class={cls} onClick={onClick}>{guess}</div>

  return (
    <div class={`${cls} marks`} onClick={onClick}>
      {Array.from({ length: 9 }, (_, i) => (
        <span
          class={marks[i] ? 'on' : ''}
          onClick={(e) => {
            if (!selected) return
            e.stopPropagation()
            setMarks(marks.map((m, j) => (j === i ? !m : m)))
          }}
        >
          {i + 1}
        </span>
      ))}
    </div>
  )
}
