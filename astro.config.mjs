import { defineConfig } from 'astro/config'
import preact from '@astrojs/preact'
import mdx from '@astrojs/mdx'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import react from '@astrojs/react'
import keystatic from '@keystatic/astro'
import { unified } from '@astrojs/markdown-remark'

// Editor is dev-only so react and keystatic never reach the static build.
const dev = process.argv.includes('dev')

export default defineConfig({
  site: 'https://ensj.github.io',
  integrations: [
    preact(dev ? { include: ['**/src/components/**/*.tsx'] } : {}),
    mdx(),
    ...(dev ? [react({ include: ['**/node_modules/@keystatic/**'] }), keystatic()] : []),
  ],
  markdown: {
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }),
    shikiConfig: { theme: 'github-light' },
  },
})
