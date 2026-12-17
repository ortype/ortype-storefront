import type { selectGlyph } from '@/lib/glyph-viewer/glyph-selection.js'
import { Box, Button } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import type { ReadyGlyphData } from './use-glyph-viewer-data'
import type { GlyphViewerFontState } from './use-glyph-viewer-font'

import type { groupGlyphEntries } from '@/lib/glyph-viewer/glyph-grouping'

type Props = {
  table: ReadyGlyphData['table']
  groups: ReturnType<typeof groupGlyphEntries>
  selection: Selection
  onSelect: (selection: Selection) => void
  onHover: (selection: Selection | null) => void
  previewFont: GlyphViewerFontState
}

type Selection = ReturnType<typeof selectGlyph>['selection']

const hex = (value: number) =>
  value.toString(16).toUpperCase().padStart(4, '0')

export default function GlyphGrid({
  table,
  groups,
  selection,
  onSelect,
  onHover,
  previewFont,
}: Props) {
  function cell(
    glyphId: number,
    codePoint: number | null,
    variationSelector: number | null,
    label: string,
    description: string,
    content?: ReactNode
  ) {
    const active =
      selection.glyphId === glyphId &&
      selection.codePoint === codePoint &&
      selection.variationSelector === variationSelector

    const nextSelection: Selection = {
      sourceFingerprint: table.identity.sourceFingerprint,
      glyphId,
      codePoint,
      variationSelector,
    }

    return (
      <Button
        key={`${glyphId}:${codePoint}:${variationSelector}`}
        type='button'
        variant='plain'
        width='100%'
        height='calc(var(--glyph-row-height) - 1px)'
        minW={0}
        minH={0}
        p={0}
        border={0}
        borderRadius={0}
        alignSelf='start'
        display='flex'
        alignItems='center'
        justifyContent='center'
        whiteSpace='normal'
        overflowWrap='anywhere'
        fontSize={'xs'}
        aria-label={description}
        aria-pressed={active}
        title={description}
        bg={active ? 'black' : 'transparent'}
        color={active ? 'white' : 'black'}
        _hover={{
          bg: active ? 'black' : 'gray.100',
        }}
        _focusVisible={{
          outline: '2px solid currentColor',
          outlineOffset: '-3px',
        }}
        onPointerEnter={(event) => {
          // Touch should select on tap, not create a sticky hover.
          if (event.pointerType !== 'touch') {
            onHover(nextSelection)
          }
        }}
        onPointerLeave={() => onHover(null)}
        onPointerCancel={() => onHover(null)}
        onClick={() => onSelect(nextSelection)}
      >
        {content ?? label}
      </Button>
    )
  }

  return (
    <Box
      css={{
        '--glyph-row-height': '3.25rem',
        '--glyph-rule-color': '#a3a3a3',

        '& [data-glyph-grid]': {
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(3rem, 1fr))',
          gridAutoRows: 'var(--glyph-row-height)',
          gap: 0,
          borderTop: '1px solid var(--glyph-rule-color)',
          backgroundImage:
            'linear-gradient(to bottom, transparent calc(var(--glyph-row-height) - 1px), var(--glyph-rule-color) 0)',
          backgroundSize: '100% var(--glyph-row-height)',
          backgroundRepeat: 'repeat-y',
        },
      }}
    >
      {groups.map((group) => (
        <Box key={group.id} as='section' mb={12}>
          <Box as='h3' mb={5} fontSize='2xs' fontWeight='normal'>
            {group.label}
          </Box>

          <Box data-glyph-grid=''>
            {group.entries.map((entry) => {
              const canRender =
                previewFont.status === 'ready' &&
                entry.presentation.renderText &&
                !entry.presentation.isWhitespace

              const content =
                canRender && previewFont.status === 'ready' ? (
                  <span
                    aria-hidden='true'
                    dir='auto'
                    style={{
                      ...previewFont.style,
                      fontSize: '2rem',
                      lineHeight: 1.2,
                      unicodeBidi: 'isolate',
                    }}
                  >
                    {entry.presentation.decorativePrefix}
                    {entry.character}
                  </span>
                ) : undefined

              return cell(
                entry.glyphId,
                entry.codePoint,
                null,
                entry.presentation.isWhitespace ? '' : `U+${entry.hex}`,
                `${entry.displayName}, U+${entry.hex}, glyph ${entry.glyphId}`,
                content
              )
            })}
          </Box>
        </Box>
      ))}

      {table.variationSequences.sequences.length > 0 && (
        <Box as='section' mb={12}>
          <Box as='h3' mb={5} fontSize='xs' fontWeight='normal'>
            Variation sequences
          </Box>
          <Box mb={2}>
            Browser shaping for these sequences has not been verified.
          </Box>
          <Box data-glyph-grid=''>
            {table.variationSequences.sequences.map((entry) => {
              const label =
                `U+${hex(entry.codePoint)} + ` +
                `U+${hex(entry.variationSelector)}`

              return cell(
                entry.glyphId,
                entry.codePoint,
                entry.variationSelector,
                label,
                `${label}, glyph ${entry.glyphId}`
              )
            })}
          </Box>
        </Box>
      )}

      {table.unencoded.length > 0 && (
        <Box as='section' mb={12}>
          <Box as='h3' mb={5} fontSize='xs' fontWeight='normal'>
            Unencoded glyphs — {table.unencoded.length}
          </Box>
          <Box data-glyph-grid=''>
            {table.unencoded.map((entry) =>
              cell(
                entry.glyphId,
                null,
                null,
                `gid ${entry.glyphId}`,
                [
                  entry.glyphName ?? 'Unnamed glyph',
                  `glyph ${entry.glyphId}`,
                  entry.isNotdef ? '.notdef' : '',
                  entry.isInternal ? 'internal' : '',
                  'no proven text preview',
                ]
                  .filter(Boolean)
                  .join(', ')
              )
            )}
          </Box>
        </Box>
      )}
    </Box>
  )
}
