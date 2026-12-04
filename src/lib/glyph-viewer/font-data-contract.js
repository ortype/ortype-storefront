export class FontDataError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'FontDataError'
    this.code = code
  }
}

export function requireFontData(condition, message, code = 'invalid-data') {
  if (!condition) throw new FontDataError(code, message)
}

const versions = {
  extractorSchemaVersion: 3,
  extractorSerializerVersion: 1,
  parserVersion: '2.0.0',
  projectionVersion: 1,
  profile: 'glyphs-and-direct-input-hints-v1',
}
const fingerprintPattern = /^[a-f0-9]{64}$/
const sourceKeyPattern = /^source-[a-f0-9]{24}$/
const finiteOrNull = (value) => value === null || Number.isFinite(value)
const tag = (value) =>
  typeof value === 'string' && /^[\x20-\x7e]{4}$/.test(value)
const index = (value) => Number.isInteger(value) && value >= 0
const table = (value) => ['gsub', 'gpos'].includes(value)

export function isUnicodeScalar(value) {
  return (
    index(value) && value <= 0x10ffff && !(value >= 0xd800 && value <= 0xdfff)
  )
}

function validateVersions(value) {
  for (const [key, expected] of Object.entries(versions))
    requireFontData(
      value?.[key] === expected,
      `Unsupported font-data ${key}`,
      'unsupported-version',
    )
}

export function sourceCoordinates(source) {
  const coordinates = source?.inspection?.defaultCoordinates
  requireFontData(Array.isArray(coordinates), 'Missing default coordinates')
  const result = {}
  for (const coordinate of coordinates) {
    requireFontData(
      tag(coordinate?.tag) &&
        Number.isFinite(coordinate.value) &&
        !Object.hasOwn(result, coordinate.tag),
      'Invalid or duplicate default coordinate',
    )
    Object.defineProperty(result, coordinate.tag, {
      value: coordinate.value,
      enumerable: true,
    })
  }
  return result
}

export function validateSource(source) {
  const inspection = source?.inspection
  requireFontData(
    sourceKeyPattern.test(source?._key) &&
      inspection &&
      source.missing !== true &&
      fingerprintPattern.test(inspection.sourceFingerprint),
    'Missing or invalid source identity',
  )
  requireFontData(
    source.sync?.fingerprint == null ||
      source.sync.fingerprint === inspection.sourceFingerprint,
    'Source inspection fingerprint is stale',
    'stale-source',
  )
  validateVersions(inspection)
  requireFontData(
    inspection.measurementScope === 'default-instance',
    'Unsupported measurement scope',
  )
  const metrics = inspection.metrics
  requireFontData(
    metrics &&
      Number.isFinite(metrics.unitsPerEm) &&
      metrics.unitsPerEm > 0 &&
      [
        'ascender',
        'descender',
        'typoAscender',
        'typoDescender',
        'capHeight',
        'xHeight',
      ].every((key) => finiteOrNull(metrics[key])),
    'Invalid source metrics',
  )
  requireFontData(
    inspection.inventory &&
      [
        'glyphCount',
        'encodedGlyphCount',
        'unencodedGlyphCount',
        'multiUnicodeGlyphCount',
        'unnamedGlyphCount',
      ].every((key) => index(inspection.inventory[key])) &&
      inspection.capabilities &&
      inspection.measurementSemantics,
    'Missing source inventory/capabilities/measurement semantics',
  )
  sourceCoordinates(source)
  return source
}

export function validateDescriptor(source, kind) {
  validateSource(source)
  requireFontData(['glyphs', 'inputs'].includes(kind), 'Invalid artifact kind')
  const descriptor =
    source.inspection[kind === 'glyphs' ? 'glyphData' : 'inputHints']
  requireFontData(
    descriptor?.schemaVersion === 1 &&
      fingerprintPattern.test(descriptor.sha256) &&
      Number.isInteger(descriptor.byteLength) &&
      descriptor.byteLength > 0 &&
      descriptor.byteLength <= 10_000_000 &&
      descriptor.path ===
        `/font-data/${source._key}/${kind}-${descriptor.sha256}.json`,
    'Invalid font-data descriptor',
    'invalid-descriptor',
  )
  return descriptor
}

function bounds(value, keys) {
  return (
    value === null ||
    (value &&
      keys.every((key) => Number.isFinite(value[key])) &&
      value[keys[2]] >= value[keys[0]] &&
      value[keys[3]] >= value[keys[1]])
  )
}

function validateGlyphs(payload, source) {
  requireFontData(
    payload.coordinateSystem === 'font-units-y-up' &&
      payload.measurementScope === source.inspection.measurementScope,
    'Incompatible coordinate system or measurement scope',
  )
  const coordinates = sourceCoordinates(source)
  requireFontData(
    payload.measurementCoordinates &&
      Object.keys(coordinates).length ===
        Object.keys(payload.measurementCoordinates).length &&
      Object.entries(coordinates).every(
        ([key, value]) => payload.measurementCoordinates[key] === value,
      ),
    'Measurement coordinates do not match the source',
    'stale-source',
  )
  const semantics = source.inspection.measurementSemantics
  requireFontData(
    payload.measurementSemantics &&
      Object.entries(semantics).every(
        ([key, value]) => payload.measurementSemantics[key] === value,
      ) &&
      semantics.leftSideBearing === 'hmtx' &&
      semantics.boundingBox ===
        'tight-ink-bounds-null-for-empty-or-unavailable' &&
      semantics.metricRightSideBearing ===
        'advanceWidth-minus-hmtx-lsb-minus-stored-width',
    'Unsupported or mismatched measurement semantics',
  )
  requireFontData(
    Array.isArray(payload.glyphs) &&
      payload.glyphs.length === source.inspection.inventory.glyphCount,
    'Glyph inventory mismatch',
  )
  const codePoints = new Set()
  let encoded = 0
  let multi = 0
  let unnamed = 0
  for (const [id, glyph] of payload.glyphs.entries()) {
    requireFontData(
      glyph?.id === id &&
        (glyph.name === null || typeof glyph.name === 'string') &&
        typeof glyph.hasOutline === 'boolean' &&
        Array.isArray(glyph.codePoints) &&
        bounds(glyph.boundingBox, ['x1', 'y1', 'x2', 'y2']) &&
        bounds(glyph.storedBounds, ['xMin', 'yMin', 'xMax', 'yMax']) &&
        [
          'advanceWidth',
          'leftSideBearing',
          'inkWidth',
          'inkLeftSpace',
          'inkRightSpace',
          'leftBearingMinusInkXMin',
          'rightSideBearing',
          'metricRightSideBearing',
        ].every((key) => finiteOrNull(glyph[key])),
      `Invalid glyph record ${id}`,
    )
    requireFontData(
      glyph.hasOutline ||
        [
          glyph.boundingBox,
          glyph.storedBounds,
          glyph.inkWidth,
          glyph.inkLeftSpace,
          glyph.inkRightSpace,
          glyph.metricRightSideBearing,
        ].every((value) => value === null),
      `Empty glyph has outline geometry: ${id}`,
    )
    for (const cp of glyph.codePoints) {
      requireFontData(
        isUnicodeScalar(cp) && !codePoints.has(cp),
        'Invalid or duplicate cmap mapping',
      )
      codePoints.add(cp)
    }
    if (glyph.codePoints.length) encoded++
    if (glyph.codePoints.length > 1) multi++
    if (!glyph.name) unnamed++
  }
  const inventory = source.inspection.inventory
  requireFontData(
    encoded === inventory.encodedGlyphCount &&
      payload.glyphs.length - encoded === inventory.unencodedGlyphCount &&
      multi === inventory.multiUnicodeGlyphCount &&
      unnamed === inventory.unnamedGlyphCount,
    'Glyph inventory counts do not match source',
  )
  requireFontData(
    payload.variationSelectors === null ||
      (typeof payload.variationSelectors === 'object' &&
        payload.variationSelectors),
    'Missing or invalid variation-selector evidence',
  )
}

function validateInputs(payload) {
  requireFontData(
    Array.isArray(payload.records) &&
      Array.isArray(payload.contexts) &&
      Array.isArray(payload.inputHints),
    'Invalid input-hints payload',
  )
  const records = new Map()
  for (const record of payload.records) {
    const key = `${record?.table}:${record?.index}`
    requireFontData(
      table(record?.table) &&
        index(record.index) &&
        tag(record.tag) &&
        !records.has(key),
      'Invalid feature record',
    )
    records.set(key, record.tag)
  }
  for (const context of payload.contexts) {
    requireFontData(
      table(context?.table) &&
        tag(context.scriptTag) &&
        (context.languageSystemTag === null ||
          tag(context.languageSystemTag)) &&
        typeof context.isDefaultLanguageSystem === 'boolean' &&
        Array.isArray(context.featureIndexes) &&
        context.featureIndexes.every((i) =>
          records.has(`${context.table}:${i}`),
        ) &&
        (context.requiredFeatureIndex === null ||
          records.has(`${context.table}:${context.requiredFeatureIndex}`)),
      'Invalid feature context',
    )
  }
  for (const hint of payload.inputHints) {
    requireFontData(
      hint &&
        records.get(`${hint.table}:${hint.featureIndex}`) === hint.tag &&
        hint.scope === 'direct-encoded-inputs' &&
        hint.status === 'partial' &&
        Array.isArray(hint.inputCodePoints) &&
        hint.inputCodePoints.every(isUnicodeScalar) &&
        Array.isArray(hint.inputSequences) &&
        hint.inputSequences.every(
          (text) =>
            typeof text === 'string' &&
            text.length > 0 &&
            [...text].every((cp) => isUnicodeScalar(cp.codePointAt(0))),
        ) &&
        Array.isArray(hint.reasons) &&
        hint.reasons.every((reason) => typeof reason === 'string'),
      'Invalid direct-input hint',
    )
  }
}

export function validateFontPayload(payload, source, kind = 'glyphs') {
  validateDescriptor(source, kind)
  requireFontData(
    payload?.schemaVersion === 1,
    'Unsupported payload schema',
    'unsupported-version',
  )
  validateVersions(payload)
  requireFontData(
    payload.sourceKey === source._key &&
      payload.sourceFingerprint === source.inspection.sourceFingerprint,
    'Payload source identity does not match',
    'stale-source',
  )
  if (kind === 'glyphs') validateGlyphs(payload, source)
  else validateInputs(payload)
  return payload
}
