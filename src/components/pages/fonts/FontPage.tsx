import FontWrapper from '@/components/pages/fonts/FontWrapper'
import getMetrics from '@/components/utils/metrics'
import type { FontPagePayload } from '@/types'

export interface FontPageProps {
  data: FontPagePayload | null
  isDraftMode?: boolean
}

export function FontPage({ data, isDraftMode = false }: FontPageProps) {
  // Default to an empty object to allow previews on non-existent documents
  const { font, moreFonts } = data ?? {}

  if (font == null) {
    return null
  }

  // Derive metrics into a new object rather than mutating the `font` prop
  const fontWithMetrics = {
    ...font,
    metrics: getMetrics(font.metafields),
  }

  // @TODO: move filter from FontContainer to this server component
  // continue to use FontContainer as context provider for deeply nested children
  /*
    const validVariants = font?.variants.filter(
    (variant): variant is NonNullable<typeof variant> => variant !== null
  )
  */

  return (
    <FontWrapper
      font={fontWithMetrics}
      moreFonts={moreFonts ?? []}
      isDraftMode={isDraftMode}
    />
  )
}

export default FontPage
