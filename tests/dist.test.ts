import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

export function readDist(path: string): string {
  return readFileSync(`dist/${path}`, 'utf8')
}

test('home has original title and intro', () => {
  const html = readDist('index.html')
  expect(html).toContain("<title>Junhyun's Scribbles</title>")
  expect(html).toContain("Junhyun Lim's")
  expect(html).toContain('small blog for personal scribbles')
  expect(html).not.toMatch(/fonts\.googleapis/)
})

test('old asset URLs survive', () => {
  for (const p of ['Colloquium.pdf', 'JHL_Resume___April_2022.pdf', 'images/junhyun.jpeg', 'fonts/cmunrm.otf'])
    expect(existsSync(`dist/${p}`)).toBe(true)
})
