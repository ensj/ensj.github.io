let loading: Promise<string[]> | undefined

// One fetch of the 4 MB list per page; both word games share it. A failure is not cached so a remount retries.
export function loadWords(): Promise<string[]> {
  loading ??= fetch('/words_alpha.txt')
    .then((r) => {
      if (!r.ok) throw new Error(`words_alpha.txt: ${r.status}`)
      return r.text()
    })
    .then((t) => t.split(/\r?\n/).filter(Boolean))
    .catch((e) => {
      loading = undefined
      throw e
    })
  return loading
}

export async function getRandomWord(minLength = 5, maxLength = 7): Promise<string> {
  const words = (await loadWords()).filter((w) => w.length >= minLength && w.length <= maxLength)
  if (words.length === 0) throw new Error('no words of the requested length')
  return words[Math.floor(Math.random() * words.length)]
}
