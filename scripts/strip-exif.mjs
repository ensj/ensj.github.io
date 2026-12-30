import { readdir, rename } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const albumDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'album')
const images = /\.(jpe?g|png|webp|avif|tiff?)$/i

export async function hasExif(path) {
  return Boolean((await sharp(path).metadata()).exif)
}

export async function stripFile(path) {
  // sharp drops metadata by default; rotate() bakes orientation in before it is lost.
  const tmp = join(dirname(path), `.${basename(path)}.tmp${extname(path)}`)
  await sharp(path)
    .rotate()
    .resize(2560, 2560, { fit: 'inside', withoutEnlargement: true })
    .toFile(tmp)
  await rename(tmp, path)
}

async function listAlbum() {
  return (await readdir(albumDir)).filter((f) => images.test(f)).map((f) => join(albumDir, f))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = await listAlbum()
  if (process.argv.includes('--check')) {
    const bad = []
    for (const f of files) if (await hasExif(f)) bad.push(f)
    if (bad.length) {
      console.error(`EXIF found (run npm run strip-exif):\n${bad.join('\n')}`)
      process.exit(1)
    }
  } else {
    for (const f of files) {
      await stripFile(f)
      console.log(`stripped ${f}`)
    }
  }
}
