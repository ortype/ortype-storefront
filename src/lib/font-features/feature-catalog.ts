import type { FontSource } from '@/types'

const featureLabels: Record<string, string> = {
  aalt: 'Access All Alternates',
  salt: 'Stylistic Alternates',
  case: 'Case-Sensitive Forms',
  pnum: 'Proportional Figures',
  tnum: 'Tabular Figures',
  lnum: 'Lining Figures',
  onum: 'Oldstyle Figures',
  sups: 'Superscript',
  subs: 'Subscript',
  liga: 'Standard Ligatures',
  clig: 'Contextual Ligatures',
  dlig: 'Discretionary Ligatures',
  hlig: 'Historical Ligatures',
}

// add display labels without modifying extracted metadata
export function createFeatureCatalog(source: FontSource) {
  const inspection = source.inspection
  if (
    source.missing ||
    !inspection ||
    inspection.sourceFingerprint !== source.sync?.fingerprint
  ) {
    throw new Error('Feature catalog is unavailable or stale')
  }

  if (
    !/^source-[a-f0-9]{24}$/.test(source._key) ||
    !/^[a-f0-9]{64}$/.test(inspection.sourceFingerprint ?? '') ||
    inspection.extractorSchemaVersion !== 3 ||
    inspection.extractorSerializerVersion !== 1 ||
    inspection.parserVersion !== '2.0.0' ||
    inspection.projectionVersion !== 1 ||
    inspection.profile !== 'glyphs-and-direct-input-hints-v1' ||
    !Array.isArray(inspection.features)
  ) {
    throw new Error('Unsupported or incomplete feature catalog')
  }

  // Uses the expanded, regenerated font-page query type.
  const options = (inspection.features ?? []).flatMap((feature) => {
    if (!feature) return []

    const { tag } = feature
    if (typeof tag !== 'string') {
      throw new Error('Invalid catalog feature tag')
    }

    const fallback = /^ss(0[1-9]|1[0-9]|20)$/.test(tag)
      ? `Stylistic Set ${tag.slice(2)} (${tag})`
      : featureLabels[tag] || tag

    return [
      {
        tag,
        label: feature.fontLabel || fallback,
        labelOrigin: feature.fontLabel ? 'font' : 'fallback',
        labelStatus: feature.labelStatus,
      },
    ]
  })

  if (
    options.some(({ tag }) => !/^[\x20-\x7e]{4}$/.test(tag)) ||
    new Set(options.map(({ tag }) => tag)).size !== options.length
  ) {
    throw new Error('Invalid or duplicate catalog feature tags')
  }

  return {
    sourceKey: source._key,
    sourceFingerprint: inspection.sourceFingerprint,
    options,
  }
}
