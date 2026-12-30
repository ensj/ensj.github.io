import { useEffect, useState } from 'preact/hooks'
import { DraggableLetters } from './DraggableLetters'
import { getRandomWord } from '../../lib/words'

function shuffle(a: string[]): string[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function WordJumbleGame() {
  const [word, setWord] = useState('')
  const [letters, setLetters] = useState<string[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    getRandomWord(5, 7).then((w) => {
      setWord(w)
      // A shuffle that lands on the word would start the game already won.
      let s = shuffle(w.split(''))
      for (let n = 0; s.join('') === w && n < 10; n++) s = shuffle(s)
      setLetters(s)
    }, () => setFailed(true))
  }, [])

  if (failed) return <p>Could not load the word list.</p>
  if (!word) return <p class="muted">Loading words…</p>

  const won = letters.join('') === word

  return (
    <div class="jumble">
      <DraggableLetters winState={won} letters={letters} onSort={setLetters} />
      <div class={`message${won ? ' show win' : ''}`} role="status">
        {won ? 'You did it!' : ' '}
      </div>
    </div>
  )
}
