# ensj.github.io redo — design

## Intent

Rebuild ensj.github.io so that writing a post feels like editing a formatted
document, posts can contain live animations and interactive components between
paragraphs, and the site has a photo album. Fold the useful work from the
semi-abandoned `ensj/ensj-home` (Deno Fresh) project into it.

Why: the author finds Markdown annoying for two reasons, both of which must be
fixed:

1. Writing markup instead of seeing the formatted result.
2. Not being able to put an animation or custom layout inside a post.

## Current state

- `ensj/ensj.github.io`
  - `master`: compiled Create React App output, served by GitHub Pages (branch
    deploy).
  - `codeBase`: CRA source (React 18, d3, react-markdown, KaTeX, react-pdf).
    It uses a `HashRouter`, so old URLs look like `/#/blog/<slug>`.
  - Posts: Markdown in `BlogPosts/`, indexed by hand in `blogs.json`. The
    `2022-05-14-BlogInReview.md` post exists only on `master`, not on
    `codeBase`. Use `master`'s `BlogPosts/` as the source of truth.
  - Assets: `images/junhyun.jpeg`, `JHL_Resume___April_2022.pdf`,
    `Colloquium.pdf` (embedded in the FibPseudoprime post), favicon/logos.
  - Animations: Voronoi and Voronoi stippling (d3-delaunay, web worker) in
    `codeBase:src/components/`.
- `ensj/ensj-home` (private): Fresh 1.0 + Preact + twind.
  - Islands: `SudokuGame`, `HangmanGame`, `WordJumbleGame`, `ProfileAnimated`,
    `TitleAnim`, `PriceLineChartDisplay` (d3, client-only), `MarkdownMath`.
  - API routes: `/api/sudoku` (calls `generate()` from `jsr:@ensj/sudoku`),
    `/api/joke`, `/api/uuid`.
  - Hangman/word jumble read `data/words_alpha.txt`.

## Goals

- A local editor in which the author writes posts formatted as they will
  appear, and inserts custom components (animations, charts, games) from a
  menu.
- A dev server that shows a post's changes on save. A full page reload when a
  post file changes is acceptable (Astro's default); edits to component code
  hot-update in place. (Builder's call: custom state-preserving reload is not
  worth the risk.)
- Posts and album entries stored as files in the repo, in git.
- A photo album section: a few dozen phone photos, added through the editor.
- A section for standalone visualizations and games, carrying over the
  ensj-home islands and the CRA Voronoi animations.
- Automatic publish to GitHub Pages on push to `master`.
- All five existing posts migrated, rendering math identically, plus the
  FibPseudoprime PDF embed.

## Non-goals

- Editing from a phone or from the live site. The editor runs only locally.
- Comments, analytics, search, RSS.
- Hosting photos anywhere but the repo (fine at a few dozen; revisit if it
  grows into hundreds).

## Anti-goals

- Anything that needs a server at runtime. The deployed site is static files.
- An editor that stores content in a database or a hosted service instead of
  files in the repo.
- Publishing phone photos with their EXIF metadata (GPS location, device).
  The repo is public, so originals committed to git are public too.
- Broken math in migrated posts.

## Constraints

- Hosting: GitHub Pages, user site, `https://ensj.github.io/` (root path,
  no `base`).
- Static output only.
- Old hash URLs (`/#/blog/<slug>`, `/#/about`) should keep working. Pages
  cannot redirect on the server, so a small script on the root page maps the
  hash to the new path.

## Approaches considered

1. **Astro + MDX, edited in VS Code.** Simplest. Fixes the components
   problem, not the markup problem.
2. **Astro + MDX + Keystatic (chosen).** Keystatic is a local, git-backed
   visual editor that writes MDX files and lets the author insert registered
   components as blocks. Fixes both problems; costs one dependency, and
   complex component props may still be easier to tune in code. Option 1
   remains available because the files are plain MDX.
3. **Each post as a hand-written page component.** Maximum control, most
   markup. Makes problem 1 worse.

The author picked option 2.

## Decisions

- **Framework:** Astro, latest stable, `output: 'static'`.
- **UI components:** Preact via `@astrojs/preact`, so ensj-home islands port
  with minimal change (drop `/** @jsx h */` pragmas, replace twind with plain
  CSS or the site's styles). The CRA Voronoi components are React; port them
  to Preact (they're small) rather than adding `@astrojs/react`.
- **Content:** Astro content collections.
  - `posts`: MDX. Frontmatter: `title`, `date`, `summary`, `categories[]`,
    `tags[]`, optional `pdf`. Slugs keep the existing `path` values
    (`renewal`, `first-post`, `matrix-transpose`, `git-blame`,
    `fibpseudoprime`).
  - `album`: one entry per photo: `image`, optional `caption`, `date`.
- **Editor:** Keystatic in local storage mode, enabled only for
  `astro dev`. Its admin routes need on-demand rendering, which static builds
  don't have, so the integration must not be part of the production build.
  Each component usable in posts is registered as a Keystatic content
  component. Keystatic's admin UI needs `@astrojs/react`; React is allowed
  as a dev-only dependency, added to the Astro config only alongside
  Keystatic, and must not appear in the production bundle. Site components
  stay Preact without `compat`. In the editor, inserted components appear as
  labeled blocks showing their props, not live previews; the real rendering
  is on the page in the dev server. (Claude's call, to avoid mixing Preact
  components into React's editor.)
- **Math:** posts must render LaTeX via KaTeX. The existing posts use `$$…$$`
  inline. The builder must verify that Keystatic's MDX editor round-trips
  math without escaping it. If it doesn't, use explicit `<Math>` (inline) and
  `<MathBlock>` components registered in Keystatic, and convert the existing
  posts to them.
- **PDF embed:** a `<Pdf src=…>` component. A plain `<object>`/`<iframe>`
  with a download link is enough; react-pdf is not needed.
- **Sudoku:** generate puzzles in the browser by importing `@ensj/sudoku`
  from JSR (`npx jsr add @ensj/sudoku`). The library is pure TypeScript;
  `Deno.*` appears only in its `build_npm.ts`. `/api/joke` and `/api/uuid`
  are dropped.
- **ensj-home access:** the private repo is readable with the author's `gh`
  login (`gh repo clone ensj/ensj-home`). `PriceLineChartDisplay` is a
  client-only calculator over user-entered products; it fetches nothing.
- **Old asset paths:** keep `/Colloquium.pdf`, `/JHL_Resume___April_2022.pdf`
  and `/images/junhyun.jpeg` at the same URLs (in `public/`). The
  `gh-pages` branch is unused and left alone.
- **Album images:** Astro's image pipeline generates resized WebP/AVIF for the
  grid and the full view. Originals in the repo must have EXIF stripped before
  commit; a script (e.g. `npm run strip-exif` using sharp, or a pre-commit
  check) enforces it. Originals are also downscaled to ≤ 2560px long edge to
  keep the repo small.
- **Deploy:** GitHub Actions with `withastro/action` + `actions/deploy-pages`
  on push to `master`. The author switches Pages source to "GitHub Actions"
  in repo settings (manual step). The source tree replaces the build output
  on `master`; `codeBase` is left as is for history.
  The build ends at a pull request from `redo`; the builder does not push to
  `master`. The workflow builds on pull requests and deploys only on pushes to
  `master`. The author flips the Pages setting, then merges. (Claude's call:
  merging first would leave the live site serving raw source.)
- **Reference mockup:** `docs/superpowers/specs/2026-12-29-blog-redo-mockup.html`
  (with `fonts/` beside it) is the approved look for the landing page, a post
  page and the rail map. Open it in a browser. Its inline script is the
  reference implementation of the rail map; port it rather than rewrite it.
- **Theme:** light only, warm off-white paper with coral throughout, after the
  "Coral Panda" accent `#FA878D` from agent-harness. Use the mockup's `:root`
  tokens as written (`--paper #FCF8F7`, `--ink #33282A`, `--muted #7A6567`,
  `--rule #EED9D8`, `--coral #FA878D`, `--coral-deep #B8434D`,
  `--coral-soft #FDE2E2`, `--coral-wash #FEF0EF`). No dark mode. Code-block
  syntax colours and KaTeX must stay legible on the paper background.
- **Fonts:** the original site's fonts, preserved by request.
  - Text: Computer Modern, using CM Unicode Serif (`cmunrm`, `cmunrb`, `cmunti`,
    `cmunbi` OTFs from CTAN `fonts/cm-unicode`, SIL OFL), self-hosted in
    `public/fonts/` with `format('opentype')`. The old site's `@font-face` was
    broken (`format('otf')` and an `http://` CTAN URL), so the live site really
    shows the browser's default serif. The new site makes the intended font
    actually load.
  - Site title and nav menu (author's request, 2026-12-29): Interborough Sign,
    the author's own font (`InterboroughSign-Regular.woff2`, single weight,
    caps-only with small-cap lowercase), self-hosted in `public/fonts/`.
    Intro heading and post titles stay Computer Modern.
  - Monospace (dates, code, map labels): the old code stack
    `source-code-pro, Menlo, Monaco, Consolas, 'Courier New', monospace`.
- **Text:** the original wording, preserved by request. Site title
  "Junhyun's Scribbles". Landing intro "Junhyun Lim's" with "small blog for
  personal scribbles" under it. Post previews come verbatim from the old
  `blogs.json` `preview` field (Markdown rendered), post bodies verbatim from
  the old Markdown. Nav: Blogs, Album, Play, About.
- **Landing page:** a top bar (site title, nav), then one card holding the
  intro and the post list (date, linked title, preview, category tag), newest
  first. Nothing else: no album, games or about sections, no footer. The card
  stretches to at least the bottom of the viewport, because trains finish
  their runs hidden behind the reading column (see rail map). "Blogs" in the
  nav links to the landing page. The old Home page's Voronoi stippling moves
  to Play.
- **Transpose demo:** a `<TransposeDemo size={4} />` Preact component (the
  4×4 grid with a Transpose button, as in the mockup), registered as a
  Keystatic block. The matrix-transpose post keeps its Wikipedia GIF and gets
  the demo inserted right after it; the post text is otherwise unchanged.
  (Claude's call, delegated by the author.)
- **Album at launch:** empty. The author adds photos through the editor
  later. The builder tests the album and the EXIF stripping with throwaway
  images, including one carrying GPS data, that are never committed.
- **Rail map background:** on every page, a fixed full-viewport canvas behind
  the reading column (`pointer-events: none`, `aria-hidden`). It draws a
  stylized rail map, Korea across the top and a connected US network below,
  with old trains running on it. Port the mockup's script as a client-only
  component. Behaviour the port must keep:
  - Data as in the mockup: `NODES` (viewport fractions), `LINES`,
    `SPUR_NODES`, `LIVED` (Seoul, Santa Clara, Stamford, Boston: coral dot,
    glow, label and slow ripples), `TRAINS` (route, locomotive art, top speed
    in km/h, livery, three cars).
  - Speed on screen is top speed × 0.42 px per km/h, so trains keep their
    real speed ratios. Each leg between stops eases in and out (smoothstep
    speed ramps). Trains dwell 2.4 s and stop centred on the station.
  - At most three trains run at once. When one leaves, a different idle one
    replaces it after 1–4 s.
  - A train appears and disappears only off-screen, via a spur, or behind the
    reading column, so none pops in or out in view. The column bounds come
    from the `.page` element; the network rebuilds on resize.
  - Stations closer than half a train plus 40 px are dropped (lived stations,
    termini and junctions are always kept).
  - `prefers-reduced-motion`: trains are drawn parked, nothing moves.
  - Locomotive art: the nine line-art locomotives from
    `agent-harness/mods/control-center/` plus a hand-drawn Saemaul, inlined in
    the mockup as `LOCO_ART`; car art as `CAR_ART`. Copy from the mockup.
  - Known and accepted: trains running opposite ways on shared track pass
    through each other.
- **Site sections:** Home (= the blog list), post pages, Album, Play
  (visualizations and games index), About (with resume PDF link).

## Left to the builder

- CSS approach (Astro scoped styles are fine; no twind). Pages the mockup
  doesn't show (Album, Play, About) follow its look.
- Album layout and lightbox implementation (keep it small; no heavy library).
- Which ensj-home islands are worth registering as post components vs only
  living on the Play page. At minimum, the Voronoi stippling animation should
  be insertable in a post, to prove the pipeline.
- Exact Keystatic schema field names.

## Done when

- `npm run dev` serves the site; `/keystatic` opens the editor; editing a post
  there updates the file and the open page.
- A post containing the stippling component renders and animates.
- All five migrated posts render, with math matching the old site.
- The album page renders empty, and with uncommitted test photos it shows
  them, with the stripping script removing GPS data from a test image.
- `npm run build` produces a static site with no Keystatic routes in it.
- The workflow builds the pull request cleanly; after the author's merge, a
  push to `master` deploys via Actions.
- The landing page matches the mockup, Computer Modern loads (`document.fonts`
  reports it loaded), and the rail map runs at most three trains with none
  appearing or vanishing in view at 1440×900 and 390×844.
