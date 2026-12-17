'use client'
import { useFont } from '@/components/pages/fonts/FontContainer'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import {
  glyphGroupingOptions,
  groupGlyphEntries,
  type GlyphGrouping,
} from '@/lib/glyph-viewer/glyph-grouping'
import { selectGlyph } from '@/lib/glyph-viewer/glyph-selection.js'
// Restore only when selected-instance measurements are available:
// import { sourceCoordinates } from '@/lib/glyph-viewer/font-data-contract.js'
// import type { GlyphViewerFontState } from './use-glyph-viewer-font'
// import TesterStyleSelect from '@/components/modules/tester/tester-style-select'
// import {
//   describeFontAxes,
//   fontAxisStyle,
//   initialAxisValues,
// } from '@/sanity/utils/font-axes'
import { FontVariant } from '@/types'
import { Box, Button } from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import GlyphGrid from './glyph-grid'
import GlyphPreview from './glyph-preview'
import type { ReadyGlyphData } from './use-glyph-viewer-data'
import { useGlyphViewerData } from './use-glyph-viewer-data'
import { useGlyphViewerFont } from './use-glyph-viewer-font'
type Selection = ReturnType<typeof selectGlyph>['selection']
/**
 * Important: put future runtime imports from @/lib/glyph-viewer/
 * inside this session or its descendants—not in index.tsx. That
 * keeps the Unicode data behind the lazy boundary.
 */

export default function GlyphViewerSession() {
  const font = useFont()!

  /*
  // Restore only when selected-instance measurements are available:
  const [requestedVariantId, setRequestedVariantId] = useState(
    font.defaultVariant?._id ?? ''
  )

  const selectedVariant =
    font.variants.find((variant) => variant._id === requestedVariantId) ??
    font.variants.find(
      (variant) => variant._id === font.defaultVariant?._id
    ) ??
    font.variants[0] ??
    null

  const sourceMatches = selectedVariant?.sourceKey
    ? (font.sources ?? []).filter(
        (source) => source._key === selectedVariant.sourceKey
      )
    : []

  const selectedSource =
    selectedVariant &&
    selectedVariant.parentUid === font.uid &&
    sourceMatches.length === 1
      ? sourceMatches[0]
      : null
*/

  // The default variant identifies the source only.
  // Its preset coordinates must not override the inspected default instance.
  const sourceKey = font.defaultVariant?.sourceKey

  const sourceMatches = sourceKey
    ? (font.sources ?? []).filter((source) => source._key === sourceKey)
    : []

  const selectedSource = sourceMatches.length === 1 ? sourceMatches[0] : null

  const { state, retry } = useGlyphViewerData(selectedSource)

  if (state.status === 'idle') {
    return <Box p={4}>Choose a font source.</Box>
  }

  if (state.status === 'loading') {
    return (
      <Box p={4} role='status'>
        Loading glyph data…
      </Box>
    )
  }

  if (state.status === 'error') {
    return (
      <Box p={4}>
        <Box role='alert'>
          {state.message} ({state.code})
        </Box>
        <Button mt={3} onClick={retry}>
          Retry
        </Button>
      </Box>
    )
  }

  return (
    <GlyphBrowser
      key={JSON.stringify([
        state.table.identity.sourceKey,
        state.table.identity.sourceFingerprint,
        state.source.inspection?.glyphData?.sha256,
      ])}
      data={state}
      // Restore only when selected-instance measurements are available:
      // variant={selectedVariant!}
      // onVariantChange={setRequestedVariantId}
    />
  )
}

function GlyphBrowser({
  data,
  // Restore only when selected-instance measurements are available:
  // variant,
  // onVariantChange,
}: {
  data: ReadyGlyphData
  // Restore only when selected-instance measurements are available:
  // variant: FontVariant
  // onVariantChange: (id: string) => void
}) {
  const font = useFont()!
  const { source, glyphPayload, table } = data
  const previewFont = useGlyphViewerFont(source, font.uid)

  const [grouping, setGrouping] = useState<GlyphGrouping>('block')

  const groups = useMemo(
    () => groupGlyphEntries(table, grouping),
    [table, grouping]
  )

  const [selection, setSelection] = useState(() => {
    const entries = table.groups.flatMap((group) => group.entries)
    const first =
      entries.find((entry) => entry.codePoint === 0x0041) ?? entries[0]

    const glyphId = first?.glyphId ?? table.unencoded[0]?.glyphId
    if (glyphId == null) return null

    return {
      sourceFingerprint: table.identity.sourceFingerprint,
      glyphId,
      codePoint: first?.codePoint ?? null,
      variationSelector: null as number | null,
    }
  })

  const [hoverSelection, setHoverSelection] = useState<Selection | null>(null)
  const previewSelection = hoverSelection ?? selection

  const selected = useMemo(
    () =>
      previewSelection
        ? selectGlyph({
            source,
            glyphPayload,
            selection: previewSelection,
          })
        : null,
    [source, glyphPayload, previewSelection]
  )

  /*
  // Restore only when selected-instance measurements are available:

  const { axes, diagnostics } = describeFontAxes(
    source.variationAxes,
    variant.metafields
  )

  const values = initialAxisValues(axes, 'variant')
  const defaults = new Map(Object.entries(sourceCoordinates(source)))

  const showMetrics =
    diagnostics.length === 0 &&
    axes.length === defaults.size &&
    axes.every((axis) => values[axis.tag] === defaults.get(axis.tag))

  const styledPreviewFont: GlyphViewerFontState =
    previewFont.state.status === 'ready'
      ? {
          ...previewFont.state,
          style: {
            ...previewFont.state.style,
            ...fontAxisStyle(axes, values),
            fontOpticalSizing: 'none',
          },
        }
      : previewFont.state
  */

  if (!selection || !selected) {
    return <Box p={4}>This source contains no selectable glyphs.</Box>
  }

  return (
    <Box
      display='grid'
      gridTemplateColumns={{
        base: 'minmax(0, 1fr)',
        md: 'minmax(0, 3fr) minmax(0, 3fr)',
      }}
      columnGap={{ base: 0, md: '2rem', xl: '5rem' }}
      rowGap={8}
      alignItems='start'
      p={{ base: 4, md: 6 }}
      css={{
        '--glyph-sticky-top': '8rem',
      }}
    >
      <Box
        minW={0}
        alignSelf='start'
        position={{ base: 'static', md: 'sticky' }}
        top='var(--glyph-sticky-top)'
        css={{
          // Keep the whole preview accessible on shorter screens.
          '@media (max-height: 48rem)': {
            position: 'static',
          },
        }}
      >
        {/*
        // @NOTE: disabled until "source-and-coordinate-based approach" is activated
        <Box mb={6}>
          <TesterStyleSelect
            font={font}
            variantId={variant._id}
            onChange={(id) => {
              setHoverSelection(null)
              onVariantChange(id)
            }}
          />
        </Box>*/}

        {previewFont.state.status === 'loading' && (
          <Box mb={3} role='status'>
            Loading source preview font…
          </Box>
        )}

        {(previewFont.state.status === 'error' ||
          previewFont.state.status === 'unavailable') && (
          <Box mb={3}>
            <Box role='status'>
              {previewFont.state.message} Metadata remains available.
            </Box>

            {previewFont.state.status === 'error' && (
              <Button mt={2} onClick={previewFont.retry}>
                Retry preview font
              </Button>
            )}
          </Box>
        )}

        <GlyphPreview
          selected={selected}
          // @NOTE: disabled until "source-and-coordinate-based approach" is activated
          // previewFont={styledPreviewFont}
          previewFont={previewFont.state}
          // Restore only when selected-instance measurements are available:
          // showMetrics={showMetrics}
        />

        {/* Add compact character details here when ready. */}
      </Box>

      <Box minW={0}>
        {/*<Box mb={6} fontSize='xs'>
          {table.counts.characterCount} characters ·{' '}
          {table.counts.distinctEncodedGlyphCount} encoded glyphs ·{' '}
          {table.counts.unencodedGlyphCount} unencoded glyphs
        </Box>*/}
        <Box mb={6}>
          <NativeSelectRoot
            variant='plain'
            size='sm'
            icon='▾'
            fitToContent
            width='fit-content'
            maxW='100%'
            minW={0}
          >
            <NativeSelectField
              aria-label='Group glyphs by'
              value={grouping}
              fitToContent
              onChange={(event) => {
                const option = glyphGroupingOptions.find(
                  (item) => item.value === event.currentTarget.value
                )
                if (option) {
                  setHoverSelection(null)
                  setGrouping(option.value)
                }
              }}
            >
              {glyphGroupingOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </NativeSelectField>
          </NativeSelectRoot>
        </Box>

        <GlyphGrid
          table={table}
          groups={groups}
          selection={selection}
          onSelect={setSelection}
          onHover={setHoverSelection}
          previewFont={previewFont.state}
          // @NOTE: disabled until "source-and-coordinate-based approach" is activated
          // previewFont={styledPreviewFont}
        />
      </Box>
    </Box>
  )
}
