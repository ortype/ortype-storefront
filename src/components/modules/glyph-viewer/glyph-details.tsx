import type { selectGlyph } from '@/lib/glyph-viewer/glyph-selection.js'
import { Box, Button } from '@chakra-ui/react'
import { useState } from 'react'

type SelectedGlyph = ReturnType<typeof selectGlyph>

export default function GlyphDetails({
  selected,
}: {
  selected: SelectedGlyph
}) {
  const [copyStatus, setCopyStatus] = useState('')
  const { character, glyph, identity } = selected
  const measurements = glyph.measurements

  const rows = [
    ['Source label', identity.sourceLabel],
    ['Source key', identity.sourceKey],
    ['Glyph ID', glyph.id],
    ['Extracted glyph name', glyph.name],
    ['Unicode name', character?.unicodeName],
    [
      'Unicode aliases',
      character?.aliases
        .map((alias) => `${alias.name} (${alias.type})`)
        .join(', ') || null,
    ],
    ['Unicode block', character?.block],
    ['Code point', character ? `U+${character.hex}` : null],
    ['Decimal', character?.decimal],
    ['HTML decimal reference', character?.htmlDecimal],
    ['HTML hexadecimal reference', character?.htmlHex],
    [
      'Actual scalar encodings',
      glyph.encodings.map((entry) => `U+${entry.hex}`).join(', ') || null,
    ],
    ['Advance width', measurements.advanceWidth],
    ['Metric left side bearing', measurements.leftSideBearing],
    ['Metric right side bearing', measurements.metricRightSideBearing],
    ['Ink width', measurements.inkWidth],
    ['Geometric ink left space', measurements.inkLeftSpace],
    ['Geometric ink right space', measurements.inkRightSpace],
    ['Stored bounds', JSON.stringify(measurements.storedBounds)],
    ['Tight ink bounds', JSON.stringify(measurements.inkBounds)],
  ] as const

  async function copyCharacter() {
    if (selected.copyText === null) return

    try {
      await navigator.clipboard.writeText(selected.copyText)
      setCopyStatus('Character copied.')
    } catch {
      setCopyStatus('Could not copy the character.')
    }
  }

  return (
    <Box as='section' mb={6}>
      <Box as='h3' mb={2}>
        Selected character / glyph
      </Box>

      <Box mb={3}>
        Measurements are in font units at the inspected default coordinates.
        Browser text may shape to a different glyph.
      </Box>

      <Box
        as='dl'
        display='grid'
        gridTemplateColumns={{ base: '1fr', md: 'max-content 1fr' }}
        columnGap={4}
        rowGap={1}
      >
        {rows.map(([label, value]) => (
          <Box key={label} display='contents'>
            <Box as='dt' fontWeight='bold'>
              {label}
            </Box>
            <Box as='dd' m={0} overflowWrap='anywhere'>
              {value == null || value === 'null'
                ? 'Unavailable'
                : String(value)}
            </Box>
          </Box>
        ))}
      </Box>

      {selected.copyText !== null ? (
        <Button mt={3} onClick={copyCharacter}>
          Copy character
        </Button>
      ) : (
        <Box mt={3}>
          No encoded character to copy; no proven text preview.
        </Box>
      )}

      <Box role='status' mt={2}>
        {copyStatus}
      </Box>
    </Box>
  )
}
