import { validateFontPayload } from './font-data-contract.js'
import { createFontGuides } from './font-guides.js'
import { glyphVariationSequences } from './glyph-variation-sequences.js'
import { unicodeMetadata, unicodeProvenance } from './unicode-metadata.js'

export function fontViewIdentity(source, payload) {
  const inspection = source.inspection
  return {
    sourceKey: source._key,
    sourceFingerprint: inspection.sourceFingerprint,
    sourceLabel: source.label ?? null,
    sourcePath: source.sourcePath ?? null,
    fontFullName: null,
    fontFullNameStatus: 'not-in-compact-contract',
    schemaVersion: payload.schemaVersion,
    extractorSchemaVersion: inspection.extractorSchemaVersion,
    extractorSerializerVersion: inspection.extractorSerializerVersion,
    parserVersion: inspection.parserVersion,
    projectionVersion: inspection.projectionVersion,
    profile: inspection.profile,
    coordinateSystem: payload.coordinateSystem,
    measurementScope: payload.measurementScope,
    measurementCoordinates: { ...payload.measurementCoordinates },
    measurementSemantics: { ...payload.measurementSemantics },
    capabilities: inspection.capabilities,
    diagnostics: inspection.diagnostics ?? null,
  }
}

export function glyphFlags(glyph) {
  return {
    isNotdef: glyph.id === 0 || glyph.name === '.notdef',
    isInternal: ['.notdef', '.null', 'nonmarkingreturn'].includes(glyph.name),
    hasOutline: glyph.hasOutline,
  }
}

export function createGlyphTable({ source, glyphPayload }) {
  validateFontPayload(glyphPayload, source)
  const entries = glyphPayload.glyphs
    .flatMap((glyph) =>
      glyph.codePoints.map((cp) => ({
        ...unicodeMetadata(cp),
        glyphId: glyph.id,
        glyphName: glyph.name,
      }))
    )
    .sort((a, b) => a.codePoint - b.codePoint)
  const grouped = new Map()
  for (const entry of entries) {
    if (!grouped.has(entry.block)) grouped.set(entry.block, [])
    grouped.get(entry.block).push(entry)
  }
  const groups = [...grouped]
    .map(([block, characters]) => ({
      block,
      range: characters[0].blockRange,
      characterCount: characters.length,
      distinctGlyphCount: new Set(characters.map((entry) => entry.glyphId))
        .size,
      entries: characters,
    }))
    .sort((a, b) => a.entries[0].codePoint - b.entries[0].codePoint)
  const unencoded = glyphPayload.glyphs
    .filter((glyph) => !glyph.codePoints.length)
    .map((glyph) => ({
      glyphId: glyph.id,
      glyphName: glyph.name,
      ...glyphFlags(glyph),
      copyText: null,
      preview: { status: 'unavailable', reason: 'no-proven-text-route' },
    }))
  return {
    identity: fontViewIdentity(source, glyphPayload),
    unicode: unicodeProvenance,
    guides: createFontGuides(source.inspection.metrics),
    counts: {
      glyphCount: glyphPayload.glyphs.length,
      characterCount: entries.length,
      distinctEncodedGlyphCount: new Set(
        entries.map((entry) => entry.glyphId)
      ).size,
      unencodedGlyphCount: unencoded.length,
    },
    groups,
    unencoded,
    variationSequences: glyphVariationSequences(glyphPayload),
  }
}
