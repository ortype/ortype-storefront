import {
  isAuthorableFeature,
  isValidFeatureValue,
} from '@/lib/font-features/feature-policy'
import FontFeatureTagInput from '@/sanity/components/font-feature-tag-input'
import { defineArrayMember, defineField, defineType } from 'sanity'

/**
 *  Stylistic Sets: sample Juice, jacket & grape; single-select; one recipe per
 *  actual stylistic-set tag, using the source’s labels.
 *  Numerals: sample 01234567890; single-select; recipes for available tabular,
 *  superscript and subscript features. No fabricated Circled/Squared switches.
 *  Ligatures: sample ff ffi fi fj fl; explicit baseline such as liga: 0, dlig: 0;
 *  an On recipe enables whichever of those tags the source actually supports.
 *  Case Sensitive Forms: sample [{(THIS/THAT)}]; baseline case: 0; On recipe case: 1.
 */

const featureSetting = defineArrayMember({
  name: 'fontFeatureSetting',
  title: 'Feature setting',
  type: 'object',
  fields: [
    defineField({
      name: 'tag',
      title: 'Feature',
      type: 'string',
      components: { input: FontFeatureTagInput },
      validation: (rule) =>
        rule.required().custom((value) => {
          if (!value) return true

          return (
            isAuthorableFeature(value) ||
            'Choose a supported feature from the selected source.'
          )
        }),
    }),
    defineField({
      name: 'value',
      title: 'Value',
      type: 'number',
      initialValue: 1,
      description:
        'Use 0 or 1 for binary features. salt/cv parameters are explicit font feature values, never glyph IDs.',
      validation: (rule) =>
        rule
          .required()
          .integer()
          .min(0)
          .max(65535)
          .custom((value, context) => {
            const parent = context.parent
            const tag =
              parent &&
              typeof parent === 'object' &&
              'tag' in parent &&
              typeof parent.tag === 'string'
                ? parent.tag
                : undefined

            if (!tag || value == null) return true

            return (
              isValidFeatureValue(tag, value) ||
              'This feature uses a binary value: 0 or 1.'
            )
          }),
    }),
  ],
  preview: {
    select: {
      tag: 'tag',
      value: 'value',
    },
    prepare({ tag, value }) {
      return {
        title: `${tag || 'Choose feature'}: ${value ?? '—'}`,
      }
    },
  },
})

function uniqueTags(value: unknown) {
  if (!Array.isArray(value)) return true

  const tags = value.flatMap((entry) =>
    entry &&
    typeof entry === 'object' &&
    'tag' in entry &&
    typeof entry.tag === 'string'
      ? [entry.tag]
      : []
  )

  return (
    new Set(tags).size === tags.length ||
    'Each feature tag may appear only once in a configuration.'
  )
}

export default defineType({
  name: 'module.fontFeatures',
  title: 'Font Features',
  type: 'object',
  fields: [
    defineField({
      name: 'title',
      title: 'Panel title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'sampleText',
      title: 'Sample text',
      type: 'text',
      rows: 3,
      description:
        'Exact displayed text. Line breaks are preserved; recipes change font settings, not the text.',
      validation: (rule) =>
        rule
          .required()
          .custom((value) =>
            value && !value.trim() ? 'Enter visible sample text.' : true
          ),
    }),
    defineField({
      name: 'defaultVariant',
      title: 'Font variant',
      type: 'reference',
      weak: true,
      to: [{ type: 'fontVariant' }],
      description:
        'Leave empty to use the font page’s default variant. The variant determines the source catalog and coordinates.',
      options: {
        disableNew: true,
        filter: ({ document }) => ({
          filter: 'parentUid == $parentUid',
          params: { parentUid: document?.uid ?? '' },
        }),
      },
    }),
    /*defineField({
      name: 'language',
      title: 'Sample language',
      type: 'string',
      description: 'Optional BCP 47 language tag, for example en or de.',
    }),*/
    /*defineField({
      name: 'direction',
      title: 'Sample direction',
      type: 'string',
      initialValue: 'auto',
      options: {
        list: [
          { title: 'Automatic', value: 'auto' },
          { title: 'Left to right', value: 'ltr' },
          { title: 'Right to left', value: 'rtl' },
        ],
      },
    }),*/
    defineField({
      name: 'selectionMode',
      title: 'Toolbar selection',
      type: 'string',
      initialValue: 'single',
      options: {
        layout: 'radio',
        list: [
          { title: 'One recipe at a time', value: 'single' },
          { title: 'Combine recipes', value: 'multiple' },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'baselineLabel',
      title: 'Baseline / reset label',
      type: 'string',
      initialValue: 'Off',
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: 'baselineFeatures',
      title: 'Baseline settings',
      type: 'array',
      description:
        'Optional explicit baseline. Use this to distinguish browser defaults from explicitly disabled features.',
      of: [featureSetting],
      validation: (rule) => rule.custom(uniqueTags),
    }),

    defineField({
      name: 'recipes',
      title: 'Toolbar recipes',
      type: 'array',
      description:
        'Ordered toolbar options. In multi-select mode, later active recipes take precedence when settings overlap. Editors should review the rendered combinations.',
      of: [
        defineArrayMember({
          name: 'fontFeatureRecipe',
          title: 'Recipe',
          type: 'object',
          fields: [
            defineField({
              name: 'label',
              title: 'Toolbar label',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'initiallySelected',
              title: 'Initially selected',
              type: 'boolean',
              initialValue: false,
            }),
            defineField({
              name: 'features',
              title: 'Feature settings',
              type: 'array',
              of: [featureSetting],
              validation: (rule) => rule.required().min(1).custom(uniqueTags),
            }),
          ],
          preview: {
            select: {
              title: 'label',
              selected: 'initiallySelected',
            },
            prepare({ title, selected }) {
              return {
                title: title || 'Untitled recipe',
                subtitle: selected ? 'Initially selected' : undefined,
              }
            },
          },
        }),
      ],
      validation: (rule) =>
        rule
          .required()
          .min(1)
          .custom((value, context) => {
            const parent = context.parent
            const multiple =
              parent &&
              typeof parent === 'object' &&
              'selectionMode' in parent &&
              parent.selectionMode === 'multiple'

            if (multiple || !Array.isArray(value)) return true

            const selected = value.filter(
              (recipe) =>
                recipe &&
                typeof recipe === 'object' &&
                'initiallySelected' in recipe &&
                recipe.initiallySelected === true
            )

            return (
              selected.length <= 1 ||
              'Single-select panels can initially select only one recipe.'
            )
          }),
    }),
  ],
  preview: {
    select: {
      title: 'title',
      sampleText: 'sampleText',
      selectionMode: 'selectionMode',
    },
    prepare({ title, sampleText, selectionMode }) {
      return {
        title: title || 'Font Features',
        subtitle: [
          selectionMode === 'multiple' ? 'Multi-select' : 'Single-select',
          sampleText,
        ]
          .filter(Boolean)
          .join(' · '),
      }
    },
  },
})
