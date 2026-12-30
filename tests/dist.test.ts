import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { readDist } from './helpers'

test('home has original title and intro', () => {
  const html = readDist('index.html')
  expect(html).toContain("<title>Junhyun's Scribbles</title>")
  expect(html).toContain("Junhyun Lim's")
  expect(html).toContain('small blog for personal scribbles')
  expect(html).not.toMatch(/fonts\.googleapis/)
})

test('old asset URLs survive', () => {
  for (const p of ['Colloquium.pdf', 'JHL_Resume___April_2022.pdf', 'images/junhyun.jpeg', 'fonts/cmunrm.otf', 'fonts/InterboroughSign-Regular.woff2'])
    expect(existsSync(`dist/${p}`)).toBe(true)
})

const slugs = ['renewal', 'first-post', 'matrix-transpose', 'git-blame', 'fibpseudoprime']
test('every post builds', () => { for (const s of slugs) expect(existsSync(`dist/blog/${s}/index.html`)).toBe(true) })
test('home lists posts newest first with verbatim previews', () => {
  const html = readDist('index.html')
  const order = ['The Blog Renewal', 'FibPseudoprime', 'Why git blame', 'A Short (?) Introduction', 'First Post'].map(t => html.indexOf(t))
  expect(order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1]))).toBe(true)
  expect(html).toContain('I was working with Shaunak Mashalkar at the time.')
  expect(html).toMatch(/<em>quite<\/em>/)
})
test('math renders and code survives', () => {
  const t = readDist('blog/matrix-transpose/index.html')
  expect(t).toContain('class="katex"')
  expect(t).not.toContain('$$')
  expect(readDist('blog/git-blame/index.html')).toContain('git blame &lt;filename&gt;')
})
test('fibpseudoprime embeds the colloquium PDF', () => expect(readDist('blog/fibpseudoprime/index.html')).toContain('/Colloquium.pdf'))
test('about keeps original text and resume', () => {
  const a = readDist('about/index.html')
  expect(a).toContain('I also go by')
  expect(a).toContain('/JHL_Resume___April_2022.pdf')
})
test('home redirects old hash URLs', () => expect(readDist('index.html')).toContain('location.hash'))
test('post page keeps Blogs nav active', () =>
  expect(readDist('blog/git-blame/index.html')).toMatch(/<a href="\/"[^>]*aria-current="page"[^>]*>Blogs<\/a>/))
test('transpose GIF is self-hosted', () => {
  expect(readDist('blog/matrix-transpose/index.html')).toContain('/images/Matrix_transpose.gif')
  expect(existsSync('dist/images/Matrix_transpose.gif')).toBe(true)
})
test('hash redirect runs in head', () => {
  const html = readDist('index.html')
  expect(html.indexOf('location.hash')).toBeLessThan(html.indexOf('<body'))
})
test('git blame screenshot is self-hosted', () => {
  expect(readDist('blog/git-blame/index.html')).toContain('/images/git-blame-example.png')
  expect(existsSync('dist/images/git-blame-example.png')).toBe(true)
})
test('transpose demo island follows the GIF; draft stippling page is excluded', () => {
  const html = readDist('blog/matrix-transpose/index.html')
  const gif = html.indexOf('Matrix_transpose.gif')
  const island = html.search(/<astro-island[^>]*component-url="[^"]*TransposeDemo/)
  expect(gif).toBeGreaterThan(0)
  expect(island).toBeGreaterThan(gif)
  expect(existsSync('dist/blog/stippling-demo')).toBe(false)
})

const games = ['sudoku', 'hangman', 'wordjumble', 'prices', 'voronoi', 'stippling']
test('play index links to every game', () => {
  const html = readDist('play/index.html')
  for (const g of games) expect(html).toContain(`href="/play/${g}/"`)
})
test.each(games)('play/%s page hydrates an island', (g) => {
  expect(readDist(`play/${g}/index.html`)).toContain('<astro-island')
})
test('words list is shipped for hangman and jumble', () => expect(existsSync('dist/words_alpha.txt')).toBe(true))

test('album page shows the empty state', () => {
  expect(readDist('album/index.html')).toContain('No photos yet.')
})

test('no editor code ships in dist', () => {
  const walk = (d: string): string[] =>
    readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]))
  const text = /\.(html|js|mjs|css|json|xml|txt|svg|map)$/
  const hits = walk('dist').filter((f) => text.test(f) && /keystatic|react-dom/i.test(readFileSync(f, 'utf8')))
  expect(hits).toEqual([])
})

test('matrix-transpose math is build-time KaTeX and the demo is a hydrating island', () => {
  const t = readDist('blog/matrix-transpose/index.html')
  expect(t.match(/class="katex"/g)).toHaveLength(13)
  expect(t).not.toContain('katex-error')
  expect(t).toMatch(/<astro-island[^>]*component-url="[^"]*TransposeDemo[^>]*client="visible"/)
})
