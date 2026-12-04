import { isUnicodeScalar, requireFontData } from './font-data-contract.js'

// Format-14 evidence stays separate from scalar cmap entries and their counts.
export function glyphVariationSequences(payload) {
  if (payload.variationSelectors === null)
    return { status: 'absent', sequences: [], diagnostics: [] }
  const scalars = new Map(
    payload.glyphs.flatMap((glyph) =>
      glyph.codePoints.map((cp) => [cp, glyph.id]),
    ),
  )
  const sequences = []
  const diagnostics = []
  const seen = new Set()
  const validSelector = (cp) =>
    (cp >= 0xfe00 && cp <= 0xfe0f) || (cp >= 0xe0100 && cp <= 0xe01ef)
  function add(cp, selector, glyphId, kind) {
    requireFontData(
      isUnicodeScalar(cp) &&
        Number.isInteger(glyphId) &&
        glyphId >= 0 &&
        glyphId < payload.glyphs.length &&
        !seen.has(`${cp}:${selector}`),
      'Invalid or duplicate variation-selector mapping',
    )
    seen.add(`${cp}:${selector}`)
    sequences.push({
      codePoint: cp,
      variationSelector: selector,
      glyphId,
      kind,
      text: String.fromCodePoint(cp, selector),
    })
  }
  for (const [key, record] of Object.entries(payload.variationSelectors)) {
    const selector = Number(key)
    requireFontData(
      validSelector(selector) &&
        Number.isInteger(selector) &&
        record &&
        (record.defaultUVS || record.nonDefaultUVS),
      'Unsupported variation-selector record',
    )
    if (record.defaultUVS) {
      requireFontData(
        Array.isArray(record.defaultUVS.ranges),
        'Invalid default UVS ranges',
      )
      for (const range of record.defaultUVS.ranges) {
        requireFontData(
          isUnicodeScalar(range.startUnicodeValue) &&
            Number.isInteger(range.additionalCount) &&
            range.additionalCount >= 0 &&
            range.additionalCount <= 255 &&
            isUnicodeScalar(range.startUnicodeValue + range.additionalCount),
          'Invalid default UVS range',
        )
        for (
          let cp = range.startUnicodeValue;
          cp <= range.startUnicodeValue + range.additionalCount;
          cp++
        ) {
          if (scalars.has(cp)) add(cp, selector, scalars.get(cp), 'default')
          else
            diagnostics.push({
              component: 'variation-selectors',
              reason: 'base-unavailable-in-selected-cmap',
              codePoint: cp,
              variationSelector: selector,
            })
        }
      }
    }
    if (record.nonDefaultUVS) {
      const mappings = record.nonDefaultUVS.uvsMappings
      requireFontData(
        mappings && typeof mappings === 'object',
        'Invalid non-default UVS mappings',
      )
      for (const [cp, mapping] of Object.entries(mappings))
        add(Number(cp), selector, mapping?.glyphID, 'non-default')
    }
  }
  sequences.sort(
    (a, b) =>
      a.codePoint - b.codePoint || a.variationSelector - b.variationSelector,
  )
  return {
    status: diagnostics.length ? 'partial' : 'parsed',
    sequences,
    diagnostics,
  }
}
