import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { hasExif, stripFile } from '../scripts/strip-exif.mjs'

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
