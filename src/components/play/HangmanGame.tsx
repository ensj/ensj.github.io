import { useEffect, useState } from 'preact/hooks'
import { Button } from './Button'
import useEventListener from '../../hooks/useEventListener'
import { getRandomWord } from '../../lib/words'

const LIVES = 5
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('')

export default function HangmanGame() {
  const [word, setWord] = useState('')
  const [failed, setFailed] = useState(false)
  const [clues, setClues] = useState<string[]>([])
  const [wrong, setWrong] = useState<string[]>([])
  const [current, setCurrent] = useState('')

  useEffect(() => {
    getRandomWord(5, 7).then(setWord, () => setFailed(true))
  }, [])

  const lives = LIVES - wrong.length
  const won = word !== '' && word.split('').every((c) => clues.includes(c))
  const lost = lives <= 0
  const over = won || lost

  useEventListener('keydown', (e) => {
    const k = (e as KeyboardEvent).key
    if (k.length === 1 && /^[a-zA-Z]$/.test(k)) setCurrent(k.toLowerCase())
  })

  const guess = () => {
    if (!word || current === '' || over || clues.includes(current) || wrong.includes(current)) return
    if (word.includes(current)) setClues([...clues, current])
    else setWrong([...wrong, current])
  }

  if (failed) return <p>Could not load the word list.</p>
  if (!word) return <p class="muted">Loading words…</p>

  return (
    <div class="hangman">
      <div class={`answer${won ? ' win' : ''}`} aria-label="Word to guess">
        {word.split('').map((c) => {
          const shown = clues.includes(c)
          const reveal = lost && !shown
          return <span class={reveal ? 'miss' : ''}>{shown || reveal ? c : '_'}</span>
        })}
      </div>
      <div class={`message${over ? ` show ${won ? 'win' : 'loss'}` : ''}`} role="status">
        {won ? 'Congratulations, you won!' : lost ? 'Awwh, better luck next time!' : ' '}
      </div>
      <div class="panels">
        <div class="panel">
          <div class="label">Lives Left:</div>
          <div class="big" data-testid="lives">{lives}</div>
        </div>
        <div class="panel grow">
          <div class="label">Wrong Guesses:</div>
          <div class="wrong">{wrong.map((w) => <span>{w}</span>)}</div>
        </div>
        <div class="panel pick">
          <div class="big" data-testid="current">{current || '_'}</div>
          <Button onClick={guess}>Guess!</Button>
        </div>
      </div>
      <div class="keys">
        {LETTERS.map((l) => (
          <Button
            class={l === current ? 'active' : ''}
            disabled={clues.includes(l) || wrong.includes(l)}
            onClick={() => setCurrent(l)}
          >
            {l}
          </Button>
        ))}
      </div>
    </div>
  )
}
