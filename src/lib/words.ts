let loading: Promise<string[]> | undefined

// One fetch of the 4 MB list per page; both word games share it.
export function loadWords(): Promise<string[]> {
  loading ??= fetch('/words_alpha.txt')
    .then((r) => {
      if (!r.ok) throw new Error(`words_alpha.txt: ${r.status}`)
      return r.text()
    })
    .then((t) => t.split(/\r?\n/).filter(Boolean))
  return loading
}

export async function getRandomWord(minLength = 5, maxLength = 7): Promise<string> {
  const words = (await loadWords()).filter((w) => w.length >= minLength && w.length <= maxLength)
  return words[Math.floor(Math.random() * words.length)]
}
