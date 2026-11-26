import getMetrics from '@/components/utils/metrics'
import type { Font } from '@/types'
import { stegaClean } from 'next-sanity'
import { describeFontAxes } from './font-axes'
import { fontClassId, fontFiles, sourceFontFamily } from './font-files'
import { legacyVariantFont } from './legacy-variant-font'

export function resolveVariantSource(
  font: Font,
  input: Font['defaultVariant'] = font.defaultVariant
) {
  // Technical IDs/axis strings must be clean even in Sanity Presentation mode.
  const variant = stegaClean(input)
  const matches =
    font.sources?.filter(
      (candidate) => candidate._key === variant?.sourceKey
    ) ?? []
  const source = matches.length === 1 ? stegaClean(matches[0]) : undefined
  const diagnostics: string[] = []
  const parentUid = stegaClean(font.uid)
  const parentMatches = !variant?.parentUid || variant.parentUid === parentUid
  const resolved = Boolean(
    variant &&
    parentMatches &&
    source &&
    !source.missing &&
    source.files?.original &&
    typeof source.isVariable === 'boolean' &&
    parentUid
  )
  const description = describeFontAxes(
    resolved && source?.isVariable ? source.variationAxes : [],
    variant?.metafields
  )
  diagnostics.push(...description.diagnostics)
  if (variant && !resolved)
    diagnostics.push(
      !parentMatches
        ? 'Variant belongs to another family'
        : source?.missing
          ? 'Variant source is marked missing; only static fallback is allowed'
          : 'Unresolved variant source; controls are unavailable'
    )
  const legacy =
    variant && parentMatches
      ? legacyVariantFont(variant, !source?.missing)
      : null
  const files =
    resolved && source
      ? source.isVariable
        ? fontFiles(
            source.files?.woff2,
            source.files?.woff,
            source.files?.original
          )
        : fontFiles(
            ...legacyVariantFont(variant!, false).files.map(
              (file) => file.url
            ),
            source.files?.original
          )
      : (legacy?.files ?? [])
  const family =
    resolved && source && parentUid
      ? sourceFontFamily(parentUid, source._key)
      : legacy?.family
  const sourceMetrics =
    resolved && source ? getMetrics(source.metafields ?? []) : undefined
  const metrics =
    sourceMetrics && Object.values(sourceMetrics).every(Number.isFinite)
      ? sourceMetrics
      : undefined
  return {
    kind:
      !files.length || !variant
        ? ('unavailable' as const)
        : !resolved
          ? ('legacy' as const)
          : source?.isVariable
            ? ('variable' as const)
            : ('static' as const),
    variantId: variant?._id ?? '',
    classId: fontClassId(variant?._id ?? ''),
    family,
    files,
    axes: description.axes,
    fallbackStyle: legacy?.style,
    metrics,
    diagnostics,
    identity: JSON.stringify([
      variant?._id,
      source?._key,
      source?.sync?.fingerprint,
      family,
      description.axes.map(({ tag, min, max, defaultValue, presetValue }) => [
        tag,
        min,
        max,
        defaultValue,
        presetValue,
      ]),
    ]),
  }
}

export type VariantDisplay = ReturnType<typeof resolveVariantSource>
