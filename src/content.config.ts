import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const posts = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.date(),
    summary: z.string(),
    categories: z.array(z.string()),
    tags: z.array(z.string()),
    pdf: z.string().optional(),
    draft: z.boolean().default(false),
  }),
})

const album = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/album' }),
  schema: ({ image }) =>
    z.object({
      image: image(),
      caption: z.string().optional(),
      date: z.date(),
    }),
})

export const collections = { posts, album }
