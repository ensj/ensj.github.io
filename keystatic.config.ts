import { config, collection, fields } from '@keystatic/core'

// matrix-transpose and stippling-demo (imports, components, math) fail to load here by design; edit those in a text editor.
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
        summary: fields.text({ label: 'Summary', multiline: true }),
        categories: fields.array(fields.text({ label: 'Category' }), { label: 'Categories' }),
        tags: fields.array(fields.text({ label: 'Tag' }), { label: 'Tags' }),
        pdf: fields.text({ label: 'PDF path' }),
        draft: fields.checkbox({ label: 'Draft', defaultValue: false }),
        content: fields.mdx({ label: 'Content' }),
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
