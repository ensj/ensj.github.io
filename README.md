# ensj.github.io

Astro static site, deployed to https://ensj.github.io.

## Write

    npm install
    npm run dev

Open http://localhost:4321.

Edit visually at http://localhost:4321/keystatic. Posts can use the `Math`, `MathBlock` and `Figure` blocks, and the `TransposeDemo` and `VoronoiStippling` blocks. Saving reformats the front matter.

## Album

Put photos in `src/assets/album` and add entries in the editor. Run `npm run strip-exif` before committing; the pre-commit hook blocks photos that still carry metadata (`npm run check-exif` checks without changing anything). HEIC is rejected, so export JPEG.

## Test

    npm run build
    npm test

`npm test` reads `dist/`, so build first.

## Deploy

Pushing to `master` builds, tests and deploys through GitHub Actions.
