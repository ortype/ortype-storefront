import type { WebfontsQueryResult } from '@/types'
import {
  describeFontAxes,
  fontAxisStyle,
  fontFaceRanges,
  initialAxisValues,
} from '../utils/font-axes'
import { fontClassId, fontFiles, sourceFontFamily } from '../utils/font-files'
import { legacyVariantFont } from '../utils/legacy-variant-font'

type Query = NonNullable<WebfontsQueryResult>
type Source = NonNullable<
  NonNullable<Query['fonts']>[number]['sources']
>[number]
type SourceOwner = { parentUid: string; source: Source }

export function toWebfonts(data: WebfontsQueryResult | null | undefined) {
  const sources = new Map<string, SourceOwner | null>()
  const sourceOwners = new Map<string, SourceOwner | null>()
  for (const font of data?.fonts ?? []) {
    if (!font.uid) continue
    for (const source of font.sources ?? []) {
      const key = JSON.stringify([font.uid, source._key])
      // Ambiguous ownership is not resolved by whichever record was iterated last.
      const owner = { parentUid: font.uid, source }
      sources.set(key, sources.has(key) ? null : owner)
      sourceOwners.set(
        source._key,
        sourceOwners.has(source._key) ? null : owner
      )
    }
  }
  return (data?.variants ?? []).map((variant) => {
    const owner = variant.parentUid
      ? sources.get(JSON.stringify([variant.parentUid, variant.sourceKey]))
      : variant.sourceKey
        ? sourceOwners.get(variant.sourceKey)
        : undefined
    const source = owner?.source
    const resolved =
      source &&
      !source.missing &&
      source.files?.original &&
      typeof source.isVariable === 'boolean' &&
      owner
    const legacy = legacyVariantFont(variant, !source?.missing)
    const { axes, diagnostics } = describeFontAxes(
      resolved && source?.isVariable ? source.variationAxes : [],
      variant.metafields
    )
    const files =
      resolved && source
        ? source.isVariable
          ? fontFiles(
              source.files?.woff2,
              source.files?.woff,
              source.files?.original
            )
          : fontFiles(
              ...legacyVariantFont(variant, false).files.map(
                (file) => file.url
              ),
              source.files?.original
            )
        : legacy.files
    return {
      classId: fontClassId(variant._id),
      family:
        resolved && source
          ? sourceFontFamily(owner!.parentUid, source._key)
          : legacy.family,
      files,
      ranges: fontFaceRanges(axes),
      style: resolved
        ? fontAxisStyle(axes, initialAxisValues(axes, 'variant'))
        : legacy.style,
      diagnostics: resolved
        ? diagnostics
        : [
            'Unresolved or missing source; using variant-local fallback',
            ...diagnostics,
          ],
    }
  })
}

export type Webfont = ReturnType<typeof toWebfonts>[number]
