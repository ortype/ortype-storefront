import type { Font } from '@/types'
import type { CSSProperties } from 'react'
import { fontClassId, fontFiles } from './font-files'
import { getRawMetaValue } from './get-meta-value'

type Variant = Pick<NonNullable<Font['defaultVariant']>, '_id' | 'metafields'>

// Temporary fallback uses only this variant's files, never parent metafields.
export function legacyVariantFont(variant: Variant, allowVariable = true) {
  const meta = (key: string) => getRawMetaValue(variant.metafields, key)
  const count = Number(meta('axesCount'))
  const variableFiles =
    allowVariable && count > 0
      ? fontFiles(
          meta('familyFileWoff2'),
          meta('familyFileWoff'),
          meta('familyFile')
        )
      : []
  const files = variableFiles.length
    ? variableFiles
    : fontFiles(meta('woff2'), meta('woff'), meta('otf'))
  const settings: string[] = []
  if (variableFiles.length && Number.isInteger(count) && count <= 64) {
    for (let index = 1; index <= count; index += 1) {
      const tag = meta(`axes${index}`)
      if (!tag || !/^[\x20-\x7e]{4}$/.test(tag)) continue
      const text = meta(tag)
      const value = text == null || text.trim() === '' ? NaN : Number(text)
      if (Number.isFinite(value))
        settings.push(
          `${JSON.stringify(tag).replace(/</g, '\\3c ')} ${value}`
        )
    }
  }
  const style: CSSProperties = {
    fontWeight: 'normal',
    fontStretch: 'normal',
    fontStyle: 'normal',
    fontVariationSettings: settings.join(', ') || 'normal',
    fontSynthesis: 'none',
  }
  return {
    family: `legacy-${fontClassId(variant._id)}`,
    files,
    style,
  }
}
