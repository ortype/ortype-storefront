import type { createGlyphTable } from './glyph-table.js'

export const glyphGroupingOptions = [
  { value: 'block', label: 'Unicode block' },
  { value: 'category', label: 'Character category' },
  { value: 'presentation', label: 'Presentation kind' },
] as const

export type GlyphGrouping = (typeof glyphGroupingOptions)[number]['value']

type GlyphTable = ReturnType<typeof createGlyphTable>
type CharacterEntry = GlyphTable['groups'][number]['entries'][number]

const categoryLabels: Record<string, string> = {
  Lu: 'Uppercase letters',
  Ll: 'Lowercase letters',
  Lt: 'Titlecase letters',
  Lm: 'Modifier letters',
  Lo: 'Other letters',
  Mn: 'Nonspacing marks',
  Mc: 'Spacing combining marks',
  Me: 'Enclosing marks',
  Nd: 'Decimal digits',
  Nl: 'Letter numbers',
  No: 'Other numbers',
  Pc: 'Connector punctuation',
  Pd: 'Dash punctuation',
  Ps: 'Opening punctuation',
  Pe: 'Closing punctuation',
  Pi: 'Initial quotation punctuation',
  Pf: 'Final quotation punctuation',
  Po: 'Other punctuation',
  Sm: 'Mathematical symbols',
  Sc: 'Currency symbols',
  Sk: 'Modifier symbols',
  So: 'Other symbols',
  Zs: 'Space separators',
  Zl: 'Line separators',
  Zp: 'Paragraph separators',
  Cc: 'Controls',
  Cf: 'Format characters',
  Cs: 'Surrogates',
  Co: 'Private-use characters',
  Cn: 'Unassigned characters',
}

const presentationLabels: Record<string, string> = {
  text: 'Text',
  mark: 'Marks',
  space: 'Spaces',
  'control-or-format': 'Controls and formatting',
  'private-use': 'Private use',
  unassigned: 'Unassigned',
}

export function groupGlyphEntries(table: GlyphTable, mode: GlyphGrouping) {
  const entries = table.groups
    .flatMap((group) => group.entries)
    .sort((a, b) => a.codePoint - b.codePoint)

  const labels =
    mode === 'category'
      ? categoryLabels
      : mode === 'presentation'
        ? presentationLabels
        : null

  const grouped = new Map<string, CharacterEntry[]>()

  for (const entry of entries) {
    const key =
      mode === 'category'
        ? entry.generalCategory
        : mode === 'presentation'
          ? entry.presentation.kind
          : entry.block

    const group = grouped.get(key) ?? []
    group.push(entry)
    grouped.set(key, group)
  }

  const groups = [...grouped].map(([key, characters]) => ({
    id: `${mode}:${key}`,
    label: labels?.[key] ?? key,
    characterCount: characters.length,
    distinctGlyphCount: new Set(characters.map((entry) => entry.glyphId))
      .size,
    entries: characters,
  }))

  // Blocks retain Unicode order. Other views use the order declared above.
  if (labels) {
    const order = Object.keys(labels)
    groups.sort(
      (a, b) =>
        order.indexOf(a.id.slice(mode.length + 1)) -
        order.indexOf(b.id.slice(mode.length + 1))
    )
  }

  return groups
}
