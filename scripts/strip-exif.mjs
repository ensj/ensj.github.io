import { readdir, rename } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const roots = [join(root, 'src', 'assets', 'album'), join(root, 'public')]
const handled = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.tif', '.tiff'])
// Image formats sharp can't read: fail loudly rather than let metadata through unchecked.
const unsupported = new Set(['.heic', '.heif', '.bmp', '.jxl', '.jp2', '.psd', '.cr2', '.nef', '.dng', '.arw'])
const MAX = 2560

async function meta(path) {
  const m = await sharp(path).metadata()
  return { dirty: Boolean(m.exif || m.xmp || m.iptc), big: Math.max(m.width, m.height) > MAX }
}

export async function hasExif(path) {
  return (await meta(path)).dirty
}

export async function stripFile(path) {
  // sharp drops metadata by default; rotate() bakes orientation in before it is lost.
  const tmp = join(dirname(path), `.${basename(path)}.tmp${extname(path)}`)
  await sharp(path, { animated: true })
    .rotate()
    .resize(MAX, MAX, { fit: 'inside', withoutEnlargement: true })
    .toFile(tmp)
  await rename(tmp, path)
}

export async function stripIfNeeded(path) {
  const m = await meta(path)
  if (!m.dirty && !m.big) return false
  await stripFile(path)
  return true
}

async function walk(dir) {
  const out = []
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) out.push(...(await walk(p)))
    else if (!e.name.startsWith('.')) out.push(p)
  }
  return out
}

export async function scan(dirs = roots) {
  const files = []
  for (const d of dirs) files.push(...(await walk(d).catch(() => [])))
  const ok = []
  const bad = []
  for (const f of files) {
    const ext = extname(f).toLowerCase()
    if (unsupported.has(ext)) bad.push({ file: f, why: 'unsupported image format, cannot verify metadata' })
    else if (handled.has(ext)) ok.push(f)
  }
  return { ok, bad }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { ok, bad } = await scan()
  const check = process.argv.includes('--check')
  for (const f of ok) {
    const m = await meta(f)
    if (check) {
      if (m.dirty) bad.push({ file: f, why: 'has EXIF/XMP/IPTC' })
    } else if (await stripIfNeeded(f)) {
      console.log(`stripped ${f}`)
    }
  }
  if (bad.length) {
    console.error(`${check ? 'Metadata check failed' : 'Cannot process'} (run npm run strip-exif):`)
    for (const b of bad) console.error(`${b.file}: ${b.why}`)
    process.exit(1)
  }
}
