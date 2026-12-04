import { defineArrayMember, defineField } from 'sanity'
import fontSourceInspection from './font-source-inspection'

export default defineArrayMember({
  name: 'fontSource',
  title: 'Font source',
  type: 'object',
  fields: [
    fontSourceInspection,
    defineField({
      name: 'sourcePath',
      title: 'Source identity path',
      type: 'string',
    }),
    defineField({ name: 'label', type: 'string' }),
    defineField({ name: 'isVariable', type: 'boolean' }),
    defineField({
      name: 'missing',
      type: 'boolean',
      description:
        'The authoritative file is missing; metadata and variant references are retained.',
    }),
    defineField({ name: 'version', type: 'string' }),
    defineField({
      name: 'files',
      type: 'object',
      fields: [
        defineField({ name: 'original', type: 'string' }),
        defineField({ name: 'woff', title: 'Variable WOFF', type: 'string' }),
        defineField({
          name: 'woff2',
          title: 'Variable WOFF2',
          type: 'string',
        }),
      ],
    }),
    defineField({
      name: 'variationAxes',
      title: 'Variation axes',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'variationAxis',
          type: 'object',
          fields: [
            defineField({
              name: 'tag',
              type: 'string',
              validation: (rule) => rule.required().length(4),
            }),
            defineField({
              name: 'name',
              title: 'Display name',
              type: 'string',
            }),
            defineField({
              name: 'min',
              type: 'number',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'default',
              type: 'number',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'max',
              type: 'number',
              validation: (rule) => rule.required(),
            }),
          ],
          preview: { select: { title: 'name', subtitle: 'tag' } },
        }),
      ],
    }),
    defineField({
      name: 'metafields',
      title: 'Source metrics and legacy metadata',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'metafield',
          type: 'object',
          fields: [
            defineField({ name: 'key', type: 'string' }),
            defineField({ name: 'value', type: 'string' }),
          ],
          preview: { select: { title: 'key', subtitle: 'value' } },
        }),
      ],
    }),
    defineField({
      name: 'features',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'feature',
          type: 'object',
          fields: [
            defineField({ name: 'tag', type: 'string' }),
            defineField({ name: 'name', type: 'string' }),
            defineField({ name: 'css', type: 'string' }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'languages',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'language',
          type: 'object',
          fields: [
            defineField({ name: 'html', type: 'string' }),
            defineField({ name: 'name', type: 'string' }),
            defineField({ name: 'ot', type: 'string' }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'sync',
      title: 'Source synchronization',
      type: 'object',
      fields: [
        defineField({
          name: 'fingerprint',
          title: 'Source SHA-256',
          type: 'string',
        }),
        defineField({ name: 'serializerVersion', type: 'number' }),
        defineField({ name: 'fileModifiedAt', type: 'datetime' }),
        defineField({ name: 'syncedAt', type: 'datetime' }),
      ],
    }),
  ],
  preview: { select: { title: 'label', subtitle: 'sourcePath' } },
})
