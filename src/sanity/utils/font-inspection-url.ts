import type { FontInspectionDescriptor } from '@/types'
import { stegaClean } from 'next-sanity'

// This resolves a descriptor only; fetching/validating JSON belongs to its consumer.
export function fontInspectionUrl(
  input: FontInspectionDescriptor | null | undefined,
  configuredOrigin = process.env.NEXT_PUBLIC_API_URL
): string | null {
  const descriptor = stegaClean(input)
  if (
    !descriptor ||
    !configuredOrigin ||
    descriptor.schemaVersion !== 1 ||
    !descriptor.sha256 ||
    !Number.isInteger(descriptor.byteLength) ||
    !descriptor.byteLength ||
    descriptor.byteLength < 1 ||
    descriptor.byteLength > 10_000_000
  )
    return null
  const match =
    /^\/font-data\/source-[a-f0-9]{24}\/(?:glyphs|inputs)-([a-f0-9]{64})\.json$/.exec(
      descriptor.path ?? ''
    )
  if (!match || match[1] !== descriptor.sha256) return null
  try {
    const origin = new URL(configuredOrigin)
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(
      origin.hostname
    )
    if (
      (origin.protocol !== 'https:' &&
        !(local && origin.protocol === 'http:')) ||
      origin.username ||
      origin.password ||
      origin.search ||
      origin.hash ||
      origin.pathname !== '/'
    )
      return null
    return new URL(descriptor.path!, origin.origin).href
  } catch {
    return null
  }
}
