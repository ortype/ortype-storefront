import type { selectGlyph } from '@/lib/glyph-viewer/glyph-selection.js'
import { Box } from '@chakra-ui/react'
import { useState } from 'react'

type SelectedGlyph = ReturnType<typeof selectGlyph>

export default function GlyphMetadata({
  selected,
}: {
  selected: SelectedGlyph
}) {
  const [copyStatus, setCopyStatus] = useState('')
  const { character, glyph } = selected

  const rows = [
    ['Glyph Name', glyph.name],
    ['Unicode Name', character?.unicodeName],
    ['Unicode Decimal', character?.decimal],
    ['Unicode Hex', character?.hex],
    ['HTML Entity', character?.htmlHex],
  ] as const

  async function copyCharacter() {
    if (selected.copyText === null) return

    try {
      await navigator.clipboard.writeText(selected.copyText)
      setCopyStatus('Copied.')
    } catch {
      setCopyStatus('Could not copy.')
    }
  }

  return (
    <Box
      width='fit-content'
      maxW='100%'
      mx='auto'
      mt={8}
      fontFamily='monospace'
      fontSize='11px'
      lineHeight='15px'
      fontWeight='normal'
    >
      <Box
        as='dl'
        display='grid'
        gridTemplateColumns='max-content minmax(0, 1fr)'
        columnGap={5}
        rowGap={0}
        m={0}
      >
        {rows.map(([label, value]) => (
          <Box key={label} display='contents'>
            <Box as='dt'>{label}</Box>
            <Box as='dd' m={0} overflowWrap='anywhere'>
              {value == null ? 'Unavailable' : String(value)}
            </Box>
          </Box>
        ))}

        <Box as='dt'>Copy to Clipboard</Box>
        <Box as='dd' m={0}>
          {selected.copyText !== null ? (
            <button
              type='button'
              onClick={copyCharacter}
              aria-label={`Copy ${character?.displayName ?? 'character'}`}
              style={{
                display: 'block',
                padding: 0,
                border: 0,
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
                textAlign: 'left',
                cursor: 'pointer',
                textDecoration: 'underline',
                textUnderlineOffset: '2px',
              }}
            >
              {character?.presentation.kind === 'text'
                ? selected.copyText
                : 'Copy character'}
            </button>
          ) : (
            'Unavailable'
          )}
        </Box>
      </Box>

      <Box role='status'>{copyStatus}</Box>
    </Box>
  )
}
