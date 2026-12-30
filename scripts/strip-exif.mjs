import { readdir, rename } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const albumTypes = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif'])
const publicTypes = new Set([...albumTypes, '.gif', '.tif', '.tiff'])
// Allowlist: an unknown extension might be an image whose metadata we can't read.
const safeTypes = new Set(['.pdf', '.ico', '.svg', '.woff2', '.woff', '.otf', '.ttf', '.txt', '.xml', '.json', '.webmanifest'])
export const albumRule = (dir) => ({ dir, images: albumTypes, safe: new Set() })
export const publicRule = (dir) => ({ dir, images: publicTypes, safe: safeTypes })
const rules = [albumRule(join(root, 'src', 'assets', 'album')), publicRule(join(root, 'public'))]
const MAX = 2560

async function meta(path) {
  const m = await sharp(path).metadata()
  return { dirty: Boolean(m.exif || m.xmp || m.iptc), big: Math.max(m.width, m.height) > MAX }
}

export async function hasExif(path) {
  return (await meta(path)).dirty
}

export async function stripFile(path) {
  // sharp drops metadata by default; keepIccProfile preserves colour; rotate() bakes orientation in before it is lost.
  if ((await sharp(path).metadata()).pages > 1) throw new Error(`${path}: animated image, refusing to strip (would drop frames)`)
  const tmp = join(dirname(path), `.${basename(path)}.tmp${extname(path)}`)
  await sharp(path)
    .keepIccProfile()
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

const ignored = new Set(['.gitkeep', '.DS_Store'])

async function walk(dir) {
  const out = []
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) out.push(...(await walk(p)))
    else if (!ignored.has(e.name)) out.push(p)
  }
  return out
}

export async function scan(specs = rules) {
  const ok = []
  const bad = []
  for (const { dir, images, safe } of specs) {
    let files
    try {
      files = await walk(dir)
    } catch (e) {
      if (e.code === 'ENOENT') continue
      throw e
    }
    for (const f of files) {
      const ext = extname(f).toLowerCase()
      if (images.has(ext)) ok.push(f)
      else if (!safe.has(ext)) bad.push({ file: f, why: `unrecognised file type "${ext}", cannot verify metadata` })
    }
  }
  return { ok, bad }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { ok, bad } = await scan()
  const check = process.argv.includes('--check')
  for (const f of ok) {
    if (check) {
      if (await hasExif(f)) bad.push({ file: f, why: 'has EXIF/XMP/IPTC' })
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
