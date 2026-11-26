import type { WebfontsQueryResult } from '@/types'
import { compactArray } from '../lib/normalize'
import { publicFontUrl } from './font-files'

type RawVariant = NonNullable<
  NonNullable<WebfontsQueryResult>['variants']
>[number]
type RawMetafield = NonNullable<RawVariant['metafields']>[number]

export function getMetaValue(
  metafields: RawVariant['metafields'] | undefined,
  key: string
): string | undefined {
  const value = getRawMetaValue(metafields, key)
  if (!value) return undefined
  return publicFontUrl(value)
}

// Coordinates must not pass through URL rewriting or truthy-number checks.
export function getRawMetaValue(
  metafields: RawVariant['metafields'] | undefined,
  key: string
): string | undefined {
  return (
    compactArray<RawMetafield>(metafields).find((meta) => meta?.key === key)
      ?.value ?? undefined
  )
}
