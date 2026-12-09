import { defineField } from 'sanity'

export default {
  name: 'module.glyphViewer',
  title: 'Glyph Viewer',
  type: 'object',
  fields: [
    defineField({
      name: 'title',
      type: 'string',
    }),
    // additional fields to configure the module TBD
  ],
  preview: {
    select: {
      moduleTitle: 'title',
    },
    prepare(selection) {
      const { moduleTitle } = selection
      return {
        title: moduleTitle || '',
      }
    },
  },
}
