import { useState } from 'preact/hooks'

interface Props {
  winState: boolean
  letters: string[]
  onSort: (newLetters: string[]) => void
}

export function DraggableLetters({ winState, letters, onSort }: Props) {
  const [dragging, setDragging] = useState(false)
  const [draggable, setDraggable] = useState(-1)
  const [dragged, setDragged] = useState(-1)
  const [over, setOver] = useState(-1)

  const dragStart = (idx: number, e: DragEvent) => {
    if (!e.dataTransfer) return
    e.dataTransfer.setData('text/plain', letters[idx])
    e.dataTransfer.effectAllowed = 'move'
    setDragging(true)
    setDragged(idx)
    setOver(idx)
  }

  const dragEnd = () => {
    setDragging(false)
    setDraggable(-1)
    setDragged(-1)
    setOver(-1)
  }

  const dragOver = (idx: number, e: DragEvent) => {
    setOver(idx)
    if (idx === dragged) return
    e.preventDefault()
    e.stopPropagation()
  }

  const drop = (target: number) => {
    if (dragged === target) return
    const next = letters.slice()
    next.splice(target, 0, next.splice(dragged, 1)[0])
    onSort(next)
  }

  // Per-letter handlers do not fire in the container's padding, so the end slots need the container.
  const edgeTarget = (e: DragEvent): number | null => {
    const kids = Array.from((e.currentTarget as HTMLElement).children) as HTMLElement[]
    if (kids.length === 0) return null
    if (e.clientX < kids[0].getBoundingClientRect().left) return 0
    if (e.clientX > kids[kids.length - 1].getBoundingClientRect().right) return kids.length - 1
    return null
  }

  const containerDragOver = (e: DragEvent) => {
    if (!dragging) return
    const idx = edgeTarget(e)
    if (idx === null) return
    setOver(idx)
    e.preventDefault()
  }

  const containerDrop = (e: DragEvent) => {
    if (!dragging || e.target !== e.currentTarget) return
    const idx = edgeTarget(e)
    if (idx === null) return
    e.preventDefault()
    drop(idx)
  }

  // Live preview: show the letters as they would sit if dropped now.
  const shown = letters.slice()
  if (dragging && over !== dragged) shown.splice(over, 0, shown.splice(dragged, 1)[0])

  // Repeated letters need distinct keys so a dragged tile keeps its DOM node.
  const seen: Record<string, number> = {}

  return (
    <div class={`letters${winState ? ' win' : ''}`} aria-dropeffect="move" onDragOver={containerDragOver} onDrop={containerDrop}>
      {shown.map((data, idx) => {
        seen[data] = (seen[data] ?? 0) + 1
        return (
          <div
            key={`${data}${seen[data]}`}
            class={`letter${dragging && idx === over ? ' over' : ''}`}
            role="option"
            aria-selected={false}
            draggable={draggable === idx && !winState}
            onMouseDown={() => setDraggable(idx)}
            onMouseUp={() => setDraggable(-1)}
            onDragStart={(e) => dragStart(idx, e)}
            onDragEnd={dragEnd}
            onDragOver={(e) => dragOver(idx, e)}
            onDrop={() => drop(idx)}
          >
            {data}
          </div>
        )
      })}
    </div>
  )
}
