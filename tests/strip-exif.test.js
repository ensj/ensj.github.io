import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { hasExif, scan, stripFile, stripIfNeeded } from '../scripts/strip-exif.mjs'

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

test('scan finds files in subfolders and fails on heic, skips non-images', async () => {
  const root = mkdtempSync(join(dir, 'scan-'))
  mkdirSync(join(root, 'a', 'b'), { recursive: true })
  await plain().png().toFile(join(root, 'a', 'b', 'deep.png'))
  writeFileSync(join(root, 'x.heic'), 'x')
  writeFileSync(join(root, 'doc.pdf'), 'x')
  const { ok, bad } = await scan([root])
  expect(ok).toEqual([join(root, 'a', 'b', 'deep.png')])
  expect(bad.map((b) => b.file)).toEqual([join(root, 'x.heic')])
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
  expect(await stripIfNeeded(dirty)).toBe(false)
})
