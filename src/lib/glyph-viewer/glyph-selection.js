import {
  isUnicodeScalar,
  requireFontData,
  validateFontPayload,
} from './font-data-contract.js'
import { createFontGuides } from './font-guides.js'
import { fontViewIdentity, glyphFlags } from './glyph-table.js'
import { glyphVariationSequences } from './glyph-variation-sequences.js'
import { unicodeMetadata } from './unicode-metadata.js'

export function glyphMeasurements(glyph) {
  const finite = (value) => (Number.isFinite(value) ? value : null)
  const ink = glyph.hasOutline ? glyph.boundingBox : null
  const stored = glyph.hasOutline ? glyph.storedBounds : null
  const advance = finite(glyph.advanceWidth)
  const lsb = finite(glyph.leftSideBearing)
  return {
    hasOutline: glyph.hasOutline,
    advanceWidth: advance,
    leftSideBearing: lsb,
    storedBounds: stored ? { ...stored } : null,
    inkBounds: ink
      ? { xMin: ink.x1, yMin: ink.y1, xMax: ink.x2, yMax: ink.y2 }
      : null,
    inkWidth: ink ? finite(ink.x2 - ink.x1) : null,
    inkLeftSpace: ink?.x1 ?? null,
    inkRightSpace: ink && advance !== null ? finite(advance - ink.x2) : null,
    metricRightSideBearing:
      stored && advance !== null && lsb !== null
        ? finite(advance - lsb - (stored.xMax - stored.xMin))
        : null,
  }
}

export function selectGlyph({ source, glyphPayload, selection }) {
  validateFontPayload(glyphPayload, source)
  requireFontData(
    selection?.sourceFingerprint === glyphPayload.sourceFingerprint,
    'Glyph selection belongs to a different source snapshot',
    'stale-selection'
  )
  const glyph = glyphPayload.glyphs[selection.glyphId]
  requireFontData(
    Number.isInteger(selection.glyphId) && glyph?.id === selection.glyphId,
    'Glyph selection does not exist',
    'invalid-selection'
  )
  const cp = selection.codePoint ?? null
  const selector = selection.variationSelector ?? null
  const variations = glyphVariationSequences(glyphPayload)
  const sequence =
    selector === null
      ? null
      : variations.sequences.find(
          (entry) =>
            entry.codePoint === cp &&
            entry.variationSelector === selector &&
            entry.glyphId === glyph.id
        )
  requireFontData(
    (selector === null || sequence) &&
      (cp === null ||
        (isUnicodeScalar(cp) && (sequence || glyph.codePoints.includes(cp)))),
    'Selected character is not an actual encoding of this glyph',
    'invalid-selection'
  )
  const metadata = cp === null ? null : unicodeMetadata(cp)
  const copyText = metadata ? (sequence?.text ?? metadata.character) : null
  return {
    identity: fontViewIdentity(source, glyphPayload),
    selection: {
      sourceFingerprint: selection.sourceFingerprint,
      glyphId: glyph.id,
      codePoint: cp,
      variationSelector: selector,
    },
    character: metadata
      ? {
          ...metadata,
          decimal: cp,
          variationSelector: selector,
          copyText,
          htmlDecimal: [...copyText]
            .map((char) => `&#${char.codePointAt(0)};`)
            .join(''),
          htmlHex: [...copyText]
            .map(
              (char) =>
                `&#x${char.codePointAt(0).toString(16).toUpperCase()};`
            )
            .join(''),
        }
      : null,
    glyph: {
      id: glyph.id,
      name: glyph.name,
      ...glyphFlags(glyph),
      encodings: glyph.codePoints.map(unicodeMetadata),
      variationEncodings: variations.sequences.filter(
        (entry) => entry.glyphId === glyph.id
      ),
      measurements: glyphMeasurements(glyph),
    },
    guides: createFontGuides(source.inspection.metrics),
    preview: metadata
      ? {
          status: 'encoded-character',
          text: copyText,
          renderText: metadata.presentation.renderText,
          nominalGlyphOnly: true,
          reason: 'browser-shaping-may-substitute-glyph',
        }
      : {
          status: 'unavailable',
          text: null,
          reason:
            cp === null && glyph.codePoints.length
              ? 'select-an-encoding'
              : 'no-proven-text-route',
        },
    copyText,
    shapingInput: null,
  }
}
