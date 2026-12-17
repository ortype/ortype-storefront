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
import { Box, Button } from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import GlyphGrid from './glyph-grid'
import GlyphPreview from './glyph-preview'
import type { ReadyGlyphData } from './use-glyph-viewer-data'
import { useGlyphViewerData } from './use-glyph-viewer-data'
import { useGlyphViewerFont } from './use-glyph-viewer-font'

/**
 * Important: put future runtime imports from @/lib/glyph-viewer/
 * inside this session or its descendants—not in index.tsx. That
 * keeps the Unicode data behind the lazy boundary.
 */

export default function GlyphViewerSession() {
  const font = useFont()!

  const sourceKey = font.defaultVariant?.sourceKey ?? ''
  const selectedSource =
    font.sources?.filter((source) => source._key === sourceKey)[0] ?? null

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
    />
  )
}

function GlyphBrowser({ data }: { data: ReadyGlyphData }) {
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

  const selected = useMemo(
    () =>
      selection ? selectGlyph({ source, glyphPayload, selection }) : null,
    [source, glyphPayload, selection]
  )

  if (!selected) {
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

        <GlyphPreview selected={selected} previewFont={previewFont.state} />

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
                if (option) setGrouping(option.value)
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
          selection={selected.selection}
          onSelect={setSelection}
          previewFont={previewFont.state}
        />
      </Box>
    </Box>
  )
}
