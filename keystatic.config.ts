import { config, collection, fields } from '@keystatic/core'
import { block, inline } from '@keystatic/core/content-components'

// Components match the `components` map in src/pages/blog/[slug].astro; keep both in sync.
export default config({
  storage: { kind: 'local' },
  collections: {
    posts: collection({
      label: 'Posts',
      path: 'src/content/posts/*',
      slugField: 'title',
      format: { contentField: 'content' },
      entryLayout: 'content',
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        date: fields.date({ label: 'Date', validation: { isRequired: true } }),
        summary: fields.text({ label: 'Summary', multiline: true, validation: { isRequired: true } }),
        categories: fields.array(fields.text({ label: 'Category' }), { label: 'Categories', validation: { length: { min: 1 } } }),
        tags: fields.array(fields.text({ label: 'Tag' }), { label: 'Tags' }),
        pdf: fields.text({ label: 'PDF path' }),
        draft: fields.checkbox({ label: 'Draft', defaultValue: false }),
        content: fields.mdx({
          label: 'Content',
          components: {
            TransposeDemo: block({
              label: 'Transpose demo',
              schema: { size: fields.integer({ label: 'Size', defaultValue: 4 }) },
            }),
            VoronoiStippling: block({ label: 'Voronoi stippling', schema: {} }),
            MathBlock: block({ label: 'Math (display)', schema: { tex: fields.text({ label: 'TeX', validation: { isRequired: true } }) } }),
            Figure: block({
              label: 'Figure',
              schema: {
                src: fields.text({ label: 'Image path' }),
                alt: fields.text({ label: 'Alt text' }),
                width: fields.text({ label: 'Width in px (optional)' }),
              },
            }),
            Math: inline({ label: 'Math (inline)', schema: { tex: fields.text({ label: 'TeX', validation: { isRequired: true } }) } }),
          },
        }),
      },
    }),
    album: collection({
      label: 'Album',
      path: 'src/content/album/*',
      slugField: 'caption',
      format: 'yaml',
      schema: {
        image: fields.image({ label: 'Image', directory: 'src/assets/album', publicPath: '../../assets/album/', validation: { isRequired: true } }),
        caption: fields.slug({ name: { label: 'Caption' } }),
        date: fields.date({ label: 'Date', validation: { isRequired: true } }),
      },
    }),
  },
})
