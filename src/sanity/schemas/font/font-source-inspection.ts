import { defineArrayMember, defineField } from 'sanity'

const numericFields = (names: string[]) =>
  names.map((name) => defineField({ name, type: 'number' }))
const stringFields = (names: string[]) =>
  names.map((name) => defineField({ name, type: 'string' }))

const descriptor = (name: string) =>
  defineField({
    name,
    type: 'object',
    fields: [
      defineField({
        name: 'path',
        type: 'string',
        description:
          'API public path, resolved against the configured public API origin.',
        validation: (rule) =>
          rule.regex(
            /^\/font-data\/source-[a-f0-9]{24}\/(?:glyphs|inputs)-[a-f0-9]{64}\.json$/
          ),
      }),
      defineField({
        name: 'sha256',
        type: 'string',
        validation: (rule) => rule.regex(/^[a-f0-9]{64}$/),
      }),
      ...numericFields(['schemaVersion', 'byteLength']),
    ],
  })

export default defineField({
  name: 'inspection',
  title: 'Extracted font inspection',
  description:
    'Sync-owned metadata. JSON files are served by the API; recipes and display labels are managed separately.',
  type: 'object',
  readOnly: true,
  options: { collapsible: true, collapsed: true },
  fields: [
    ...stringFields([
      'sourceFingerprint',
      'parserVersion',
      'profile',
      'measurementScope',
    ]),
    ...numericFields([
      'extractorSchemaVersion',
      'extractorSerializerVersion',
      'projectionVersion',
    ]),
    defineField({
      name: 'inventory',
      type: 'object',
      fields: numericFields([
        'glyphCount',
        'encodedGlyphCount',
        'unencodedGlyphCount',
        'multiUnicodeGlyphCount',
        'unnamedGlyphCount',
      ]),
    }),
    defineField({
      name: 'metrics',
      type: 'object',
      fields: numericFields([
        'unitsPerEm',
        'ascender',
        'descender',
        'typoAscender',
        'typoDescender',
        'typoLineGap',
        'capHeight',
        'xHeight',
        'hheaLineGap',
      ]),
    }),
    defineField({
      name: 'defaultCoordinates',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'inspectionCoordinate',
          fields: [
            defineField({ name: 'tag', type: 'string' }),
            defineField({ name: 'value', type: 'number' }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'measurementSemantics',
      type: 'object',
      fields: stringFields([
        'boundingBox',
        'storedBounds',
        'leftSideBearing',
        'rightSideBearing',
        'inkRightSpace',
        'leftBearingMinusInkXMin',
        'metricRightSideBearing',
      ]),
    }),
    defineField({
      name: 'capabilities',
      type: 'object',
      fields: [
        ...stringFields([
          'inventory',
          'cmapCoverage',
          'storedGlyphBounds',
          'arbitraryInstanceMetrics',
          'inputHints',
        ]),
        defineField({ name: 'cmapFormat', type: 'number' }),
        defineField({
          name: 'featureVariations',
          type: 'object',
          fields: stringFields(['gsub', 'gpos']),
        }),
      ],
    }),
    defineField({
      name: 'features',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'inspectionFeature',
          type: 'object',
          fields: [
            ...stringFields(['tag', 'fontLabel', 'labelStatus']),
            defineField({
              name: 'tables',
              type: 'array',
              of: [{ type: 'string' }],
            }),
          ],
          preview: { select: { title: 'tag', subtitle: 'fontLabel' } },
        }),
      ],
    }),
    descriptor('glyphData'),
    descriptor('inputHints'),
  ],
})
