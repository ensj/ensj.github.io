import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { albumRule, hasExif, publicRule, scan, stripFile, stripIfNeeded } from '../scripts/strip-exif.mjs'

let dir
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'strip-exif-'))
})
afterAll(() => rmSync(dir, { recursive: true, force: true }))

test('stripFile removes EXIF, bakes orientation, caps the long edge', async () => {
  const file = join(dir, 'gps.jpg')
  await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#c33' } })
    // withExif ignores IFD0 Orientation in this sharp; set it via withMetadata.
    .withMetadata({ orientation: 6 })
    .withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '37/1 20/1 0/1' } })
    .jpeg()
    .toFile(file)
  expect(await hasExif(file)).toBe(true)

  await stripFile(file)

  expect(await hasExif(file)).toBe(false)
  const { width, height } = await sharp(file).metadata()
  expect(Math.max(width, height)).toBeLessThanOrEqual(2560)
  expect(width).toBeLessThan(height)
})

const plain = () => sharp({ create: { width: 100, height: 80, channels: 3, background: '#369' } })

test('XMP-only metadata is flagged', async () => {
  const file = join(dir, 'xmp.jpg')
  await plain().withXmp('<x:xmpmeta xmlns:x="adobe:ns:meta/"></x:xmpmeta>').jpeg().toFile(file)
  expect(await hasExif(file)).toBe(true)
})

test('clean file passes the check', async () => {
  const file = join(dir, 'clean.jpg')
  await plain().jpeg().toFile(file)
  expect(await hasExif(file)).toBe(false)
})

test('scan finds files in subfolders and dotfiles, skips safe types', async () => {
  const root = mkdtempSync(join(dir, 'scan-'))
  mkdirSync(join(root, 'a', 'b'), { recursive: true })
  await plain().png().toFile(join(root, 'a', 'b', 'deep.png'))
  await plain().png().toFile(join(root, '.hidden.png'))
  writeFileSync(join(root, 'doc.pdf'), 'x')
  const { ok, bad } = await scan([publicRule(root)])
  expect(ok.sort()).toEqual([join(root, '.hidden.png'), join(root, 'a', 'b', 'deep.png')])
  expect(bad).toEqual([])
})

test('album fails on heic and jfif; public fails on unknown extension', async () => {
  const album = mkdtempSync(join(dir, 'album-'))
  writeFileSync(join(album, 'x.heic'), 'x')
  writeFileSync(join(album, 'y.jfif'), 'x')
  expect((await scan([albumRule(album)])).bad.map((b) => b.file).sort()).toEqual([join(album, 'x.heic'), join(album, 'y.jfif')])
  const pub = mkdtempSync(join(dir, 'pub-'))
  writeFileSync(join(pub, 'z.heic'), 'x')
  writeFileSync(join(pub, 'w.qqq'), 'x')
  expect((await scan([publicRule(pub)])).bad.map((b) => b.file).sort()).toEqual([join(pub, 'w.qqq'), join(pub, 'z.heic')])
})

test('.DS_Store is neither ok nor bad', async () => {
  const root = mkdtempSync(join(dir, 'ds-'))
  writeFileSync(join(root, '.DS_Store'), 'x')
  expect(await scan([publicRule(root)])).toEqual({ ok: [], bad: [] })
})

test('missing root counts as empty', async () => {
  expect(await scan([albumRule(join(dir, 'nope'))])).toEqual({ ok: [], bad: [] })
})

test('animated images are refused and left untouched', async () => {
  const file = join(dir, 'anim.gif')
  const frame = (c) => sharp({ create: { width: 20, height: 20, channels: 3, background: c } }).raw().toBuffer()
  const raw = Buffer.concat([await frame('#f00'), await frame('#00f')])
  await sharp(raw, { raw: { width: 20, height: 40, channels: 3, pageHeight: 20 } }).gif().toFile(file)
  const before = readFileSync(file)
  expect((await sharp(file).metadata()).pages).toBe(2)
  await expect(stripFile(file)).rejects.toThrow(/animated/)
  expect(readFileSync(file).equals(before)).toBe(true)
})

test('stripFile keeps the ICC profile', async () => {
  const file = join(dir, 'icc.jpg')
  await plain().withIccProfile('p3').withExif({ IFD3: { GPSLatitudeRef: 'N' } }).jpeg().toFile(file)
  expect((await sharp(file).metadata()).icc).toBeTruthy()
  await stripFile(file)
  expect(await hasExif(file)).toBe(false)
  expect((await sharp(file).metadata()).icc).toBeTruthy()
})

test('stripIfNeeded leaves clean files byte-identical and strips dirty ones', async () => {
  const clean = join(dir, 'clean2.jpg')
  await plain().jpeg().toFile(clean)
  const before = readFileSync(clean)
  expect(await stripIfNeeded(clean)).toBe(false)
  expect(readFileSync(clean).equals(before)).toBe(true)

  const dirty = join(dir, 'dirty.jpg')
  await plain().withXmp('<x:xmpmeta xmlns:x="adobe:ns:meta/"></x:xmpmeta>').jpeg().toFile(dirty)
  expect(await stripIfNeeded(dirty)).toBe(true)
  expect(await hasExif(dirty)).toBe(false)
  const stripped = readFileSync(dirty)
  expect(await stripIfNeeded(dirty)).toBe(false)
  expect(readFileSync(dirty).equals(stripped)).toBe(true)
})
