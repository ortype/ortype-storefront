'use client'

import { glyphLayout } from '@/lib/glyph-viewer/glyph-layout.js'
import type { selectGlyph } from '@/lib/glyph-viewer/glyph-selection.js'
import { Box } from '@chakra-ui/react'
import type { CSSProperties } from 'react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import GlyphMetadata from './glyph-metadata'
import type { GlyphViewerFontState } from './use-glyph-viewer-font'

type SelectedGlyph = ReturnType<typeof selectGlyph>

type Props = {
  selected: SelectedGlyph
  previewFont: GlyphViewerFontState
  showMetrics?: boolean
}

export default function GlyphPreview({
  selected,
  previewFont,
  showMetrics = true,
}: Props) {
  const canRender =
    previewFont.status === 'ready' &&
    selected.preview.status === 'encoded-character' &&
    selected.preview.renderText

  return (
    <Box>
      {canRender && previewFont.status === 'ready' ? (
        showMetrics ? (
          <MetricPreview
            selected={selected}
            fontStyle={previewFont.style}
            text={selected.preview.text!}
          />
        ) : (
          <Box>
            <Box
              py={8}
              textAlign='center'
              style={{
                ...previewFont.style,
                fontSize: '10rem',
                lineHeight: 1.2,
                whiteSpace: 'pre',
              }}
            >
              <bdi dir='auto'>{selected.preview.text}</bdi>
            </Box>

            <Box fontSize='xs' role='status'>
              Style preview only. Measurements below describe the inspected
              default coordinates, not this style.
            </Box>
          </Box>
        )
      ) : (
        /* Keep the existing unavailable-preview branch. */
        <Box py={4} fontSize='sm'>
          {previewFont.status !== 'ready'
            ? 'Preview requires the source font.'
            : selected.preview.status !== 'encoded-character'
              ? 'No proven text preview for this glyph.'
              : 'This character is not rendered as visible preview text.'}
        </Box>
      )}

      <GlyphMetadata
        key={JSON.stringify(selected.selection)}
        selected={selected}
      />
    </Box>
  )
}

function MetricPreview({
  selected,
  fontStyle,
  text,
}: {
  selected: SelectedGlyph
  fontStyle: CSSProperties
  text: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const lineRef = useRef<HTMLDivElement>(null)
  const probeRef = useRef<HTMLSpanElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const [width, setWidth] = useState(0)
  const [alignment, setAlignment] = useState<{
    key: string
    top: number
  } | null>(null)

  useEffect(() => {
    const element = containerRef.current
    if (!element) return

    function measure() {
      setWidth(element!.clientWidth)
    }

    measure()

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }

    const observer = new ResizeObserver(measure)
    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  const frameHeight = Math.min(338, width * 0.65)

  const layout = glyphLayout({
    frameHeight,
    guides: selected.guides,
    measurements: selected.glyph.measurements,
  })

  // Property check also narrows the existing JS helper's inferred union.
  const geometry = 'fontSize' in layout ? layout : null

  const alignmentKey = JSON.stringify([
    selected.selection,
    fontStyle,
    width,
    frameHeight,
  ])

  useLayoutEffect(() => {
    const line = lineRef.current
    const probe = probeRef.current
    if (!geometry || !line || !probe) return

    // Both rectangles include any previous translation, which cancels out.
    const browserBaseline =
      probe.getBoundingClientRect().top - line.getBoundingClientRect().top

    const top = geometry.baseline - browserBaseline

    if (Number.isFinite(top)) {
      setAlignment({ key: alignmentKey, top })
    }
  }, [alignmentKey, geometry?.baseline])

  const aligned = alignment?.key === alignmentKey
  // const advance = geometry?.horizontal.advanceWidthPx ?? null
  // const origin = (width - (advance ?? 0)) / 2

  const measurements = selected.glyph.measurements
  const advance = geometry?.horizontal.advanceWidthPx ?? null
  const advanceCenter = (advance ?? 0) / 2

  const inkEdges = geometry
    ? [measurements.inkBounds?.xMin, measurements.inkBounds?.xMax]
        .filter((value): value is number => Number.isFinite(value))
        .map((value) => value * geometry.scale)
        .filter(Number.isFinite)
    : []

  // Center the advance interval, but reserve room for asymmetric ink too.
  const halfExtent = Math.max(
    Math.abs(advanceCenter),
    ...inkEdges.map((edge) => Math.abs(edge - advanceCenter))
  )

  const labelGutter = 88
  const canvasWidth = Math.max(width, 2 * (halfExtent + labelGutter))
  const origin = canvasWidth / 2 - advanceCenter
  const reversedAdvance = advance !== null && advance < 0

  const guides = geometry
    ? [
        { ...selected.guides.ascender, top: 0 },
        { ...selected.guides.capHeight, top: geometry.capHeight },
        { ...selected.guides.xHeight, top: geometry.xHeight },
        { ...selected.guides.baseline, top: geometry.baseline },
        { ...selected.guides.descender, top: frameHeight },
      ]
    : []

  useLayoutEffect(() => {
    const element = scrollRef.current
    if (!element) return

    // Start each selection/size at the center; users can then pan sideways.
    element.scrollLeft = Math.max(
      0,
      (element.scrollWidth - element.clientWidth) / 2
    )
  }, [canvasWidth, alignmentKey])

  return (
    <Box>
      <Box srOnly>
        Character preview with nominal cmap measurements. Measurements are in
        font units at the inspected default coordinates. Browser shaping may
        substitute a different glyph.
      </Box>

      <Box ref={containerRef} width='100%' minW={0}>
        {!geometry ? (
          <Box py={4}>
            {width === 0 ? 'Measuring preview…' : 'Metric frame unavailable.'}
          </Box>
        ) : (
          <Box
            ref={scrollRef}
            width='100%'
            overflowX='auto'
            role='region'
            aria-label='Scrollable glyph measurement preview'
            tabIndex={0}
            _focusVisible={{
              outline: '2px solid currentColor',
              outlineOffset: '2px',
            }}
          >
            <Box width={`${canvasWidth}px`} pt='64px' pb='96px'>
              <Box
                position='relative'
                height={`${frameHeight}px`}
                overflow='visible'
              >
                {aligned && (
                  <Box
                    position='absolute'
                    inset={0}
                    pointerEvents='none'
                    aria-hidden='true'
                    fontSize='10px'
                    lineHeight='14px'
                    color='black'
                    css={{
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {guides.map((guide) =>
                      guide.top == null ? null : (
                        <Box
                          key={guide.label}
                          position='absolute'
                          top={0}
                          left={0}
                          right={0}
                          marginTop={`${guide.top}px`}
                          borderTop='1px solid'
                          borderColor='gray.500'
                          data-title={guide.label}
                          data-value={guide.value}
                        >
                          <Box position='absolute' left={0} top='3px'>
                            {guide.label}
                          </Box>

                          <Box
                            position='absolute'
                            right={0}
                            top='3px'
                            fontFamily='monospace'
                          >
                            {guide.value}
                          </Box>
                        </Box>
                      )
                    )}

                    {advance !== null && (
                      <>
                        <Box
                          position='absolute'
                          top='-60px'
                          bottom='-64px'
                          left={`${origin}px`}
                          borderLeft='1px solid'
                          borderColor='gray.500'
                        />

                        <Box
                          position='absolute'
                          top='-60px'
                          bottom='-64px'
                          left={`${origin + advance}px`}
                          borderLeft='1px solid'
                          borderColor='gray.500'
                        />

                        <Box
                          position='absolute'
                          top='100%'
                          marginTop='54px'
                          left={`${origin + (reversedAdvance ? 8 : -8)}px`}
                          transform={
                            reversedAdvance ? undefined : 'translateX(-100%)'
                          }
                          whiteSpace='nowrap'
                          fontFamily='monospace'
                          title='Metric left side bearing, in font units'
                          data-title='Metric LSB'
                          data-value={
                            measurements.leftSideBearing ?? undefined
                          }
                        >
                          {measurements.leftSideBearing ?? '—'}
                        </Box>

                        <Box
                          position='absolute'
                          top='100%'
                          marginTop='54px'
                          left={`${origin + advance + (reversedAdvance ? -8 : 8)}px`}
                          transform={
                            reversedAdvance ? 'translateX(-100%)' : undefined
                          }
                          whiteSpace='nowrap'
                          fontFamily='monospace'
                          title='Metric right side bearing, in font units'
                          data-title='Metric RSB'
                          data-value={
                            measurements.metricRightSideBearing ?? undefined
                          }
                        >
                          {measurements.metricRightSideBearing ?? '—'}
                        </Box>

                        <Box
                          position='absolute'
                          top='100%'
                          marginTop='54px'
                          left={`${Math.min(origin, origin + advance)}px`}
                          width={`${Math.abs(advance)}px`}
                          display='flex'
                          justifyContent='center'
                          fontFamily='monospace'
                          title='Advance width, in font units'
                          data-title='Advance width'
                          data-value={measurements.advanceWidth ?? undefined}
                        >
                          <Box flexShrink={0} whiteSpace='nowrap'>
                            {measurements.advanceWidth ?? '—'}
                          </Box>
                        </Box>
                      </>
                    )}
                  </Box>
                )}

                <div
                  ref={lineRef}
                  dir='ltr'
                  aria-hidden='true'
                  style={{
                    ...fontStyle,
                    position: 'absolute',
                    left: origin,
                    top: aligned ? alignment.top : 0,
                    width: 'max-content',
                    margin: 0,
                    padding: 0,
                    border: 0,
                    fontSize: geometry.fontSize,
                    lineHeight: `${geometry.lineHeight}px`,
                    whiteSpace: 'pre',
                    textAlign: 'left',
                    visibility: aligned ? 'visible' : 'hidden',
                  }}
                >
                  <bdi dir='auto'>{text}</bdi>
                  <span
                    ref={probeRef}
                    style={{
                      display: 'inline-block',
                      width: 0,
                      height: 0,
                      padding: 0,
                      border: 0,
                      verticalAlign: 'baseline',
                    }}
                  />
                </div>
              </Box>
            </Box>
          </Box>
        )}
      </Box>

      {geometry && !aligned && (
        <Box role='status' fontSize='sm'>
          Aligning preview baseline…
        </Box>
      )}

      <Box as='dl' srOnly>
        {guides.map((guide) => (
          <Box key={guide.label}>
            <Box as='dt'>{guide.label}</Box>
            <Box as='dd'>
              {guide.value ?? 'Unavailable'} font units; {guide.provenance}
            </Box>
          </Box>
        ))}

        <Box as='dt'>Metric left side bearing</Box>
        <Box as='dd'>{measurements.leftSideBearing ?? 'Unavailable'}</Box>

        <Box as='dt'>Advance width</Box>
        <Box as='dd'>{measurements.advanceWidth ?? 'Unavailable'}</Box>

        <Box as='dt'>Metric right side bearing</Box>
        <Box as='dd'>
          {measurements.metricRightSideBearing ?? 'Unavailable'}
        </Box>
      </Box>
    </Box>
  )
}
