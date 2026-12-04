import Video from '@/components/modules/Video'
import {
  fontAxisStyle,
  type AxisInitialization,
} from '@/sanity/utils/font-axes'
import { cssString } from '@/sanity/utils/font-files'
import type { VariantDisplay } from '@/sanity/utils/resolve-variant-source'
import type { Font } from '@/types'
import { Box, Flex, Heading } from '@chakra-ui/react'
import { useCallback, useLayoutEffect, useRef } from 'react'
import { useDimensions } from './contexts/dimensionsContext'
import { useFontToolbarOwner } from './font-toolbar-context'
import AxisSliderToolbar from './header/axis-slider-toolbar'
import { useFontAxisState } from './use-font-axis-state'

export interface FontHeaderProps {
  video: Font['headerVideo']
  display: VariantDisplay
  title: string
  axisInitialization?: AxisInitialization
}

const MIN_FONT_PX = 24
const MAX_FONT_PX = 660
const AXIS_FIT_RELEASE_DELAY_MS = 150
const headingTextStyles = {
  p: 0,
  textAlign: 'center',
  fontSize: '220px',
  letterSpacing: '-0.02em',
  lineHeight: 0.9,
  textTransform: 'uppercase',
  color: 'white',
  whiteSpace: 'pre-line',
} as const

export default function FontHeader({
  title,
  display,
  video,
  axisInitialization = 'random',
}: FontHeaderProps) {
  const { isLoading } = useDimensions()

  const sectionRef = useRef<HTMLDivElement | null>(null)
  const sizerRef = useRef<HTMLDivElement | null>(null)
  const headingRef = useRef<HTMLHeadingElement | null>(null)
  const measurementRef = useRef<HTMLSpanElement | null>(null)
  const axisFitTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const axisFitFrameRef = useRef<number | null>(null)

  const axisState = useFontAxisState(display, axisInitialization, title)
  const toolbarEnabled =
    !isLoading &&
    axisState.ready &&
    axisState.fontLoaded &&
    axisState.sliderAxes.length > 0
  const ownsToolbar = useFontToolbarOwner(sectionRef, toolbarEnabled)
  const headingStyle = {
    ...(display.kind !== 'legacy'
      ? fontAxisStyle(display.axes, axisState.values)
      : display.fallbackStyle),
    ...(display.family && display.kind !== 'unavailable'
      ? { fontFamily: `${cssString(display.family)}, sans-serif` }
      : { fontFamily: 'sans-serif' }),
  }
  const ready = axisState.ready

  const fit = useCallback(() => {
    const box = sizerRef.current
    const h2 = headingRef.current
    const measurement = measurementRef.current
    if (!box || !h2 || !measurement) return

    const avail = box.getBoundingClientRect()
    let lo = MIN_FONT_PX
    let hi = MAX_FONT_PX
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2)
      measurement.style.fontSize = `${mid}px`
      const rect = measurement.getBoundingClientRect()
      if (rect.width > avail.width || rect.height > avail.height) {
        hi = mid - 1
      } else {
        lo = mid
      }
    }
    h2.style.fontSize = `${lo}px`
  }, [])

  const cancelAxisFit = useCallback(() => {
    if (axisFitTimeoutRef.current !== null) {
      clearTimeout(axisFitTimeoutRef.current)
      axisFitTimeoutRef.current = null
    }
    if (axisFitFrameRef.current !== null) {
      cancelAnimationFrame(axisFitFrameRef.current)
      axisFitFrameRef.current = null
    }
  }, [])

  const scheduleAxisFit = useCallback(() => {
    cancelAxisFit()
    if (!ready) return

    axisFitTimeoutRef.current = setTimeout(() => {
      axisFitTimeoutRef.current = null
      axisFitFrameRef.current = requestAnimationFrame(() => {
        axisFitFrameRef.current = null
        fit()
      })
    }, AXIS_FIT_RELEASE_DELAY_MS)
  }, [cancelAxisFit, ready, fit])

  useLayoutEffect(() => {
    const box = sizerRef.current
    if (!box || !ready) return

    let frame = 0
    const scheduleFit = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(fit)
    }
    const observer = new ResizeObserver(scheduleFit)
    observer.observe(box)
    scheduleFit()
    return () => {
      cancelAxisFit()
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [ready, title, display.identity, fit, cancelAxisFit])

  return (
    <Box
      ref={sectionRef}
      className={'header-spread'}
      flex={'0 0 100%'} // responsive values
      m={0}
      position='relative'
      overflow={'hidden'}
      display={'flex'}
      h={'full'}
      maxH={'calc(100vh - 20vh)'}
      flexDirection={'column'}
      justifyContent={'space-between'}
      p={'1rem'}
    >
      <Flex
        pos={'absolute'}
        inset={0}
        justifyContent={'center'}
        alignItems={'center'}
        className={'fit-box'}
        h={'full'}
      >
        <Box pos={'absolute'} inset={0} className={'sizer'} ref={sizerRef} />
        <Box
          as='span'
          ref={measurementRef}
          aria-hidden='true'
          position='absolute'
          visibility='hidden'
          pointerEvents='none'
          width='max-content'
          css={headingTextStyles}
          className={
            display.kind === 'unavailable' ? undefined : display.classId
          }
          style={headingStyle}
        >
          {title}
        </Box>
        <Heading
          ref={headingRef}
          as={'h2'}
          zIndex={1}
          // mixBlendMode='difference'
          css={{
            ...headingTextStyles,
            transition:
              'opacity 0.3s ease-in-out, font-variation-settings 120ms ease-out, font-weight 120ms ease-out, font-stretch 120ms ease-out, font-style 120ms ease-out',
            _motionReduce: { transition: 'none' },
          }}
          opacity={isLoading || !ready ? 0 : 1}
          className={
            display.kind === 'unavailable' ? undefined : display.classId
          }
          style={headingStyle}
          data-font-display={display.kind}
          data-font-load-state={
            !ready ? 'loading' : axisState.fontLoaded ? 'loaded' : 'fallback'
          }
          data-font-axes={JSON.stringify(axisState.axes)}
        >
          {title}
        </Heading>
        <AxisSliderToolbar
          visible={ownsToolbar}
          label={title}
          sliderAxes={axisState.sliderAxes}
          setPosition={axisState.setPosition}
          reset={axisState.reset}
          onInteractionStart={cancelAxisFit}
          onValueChangeEnd={scheduleAxisFit}
        />
      </Flex>
      <Box
        width='100%'
        aspectRatio={video?.aspectRatio || 16 / 9}
        minH={0}
        flexShrink={1}
        p={'1rem'}
        overflow={'hidden'}
      >
        <Video
          fitContainer
          value={
            video
              ? {
                  url: video.url ?? undefined,
                  caption: video.caption?.map((block) => ({
                    ...block,
                    style: block.style ?? 'normal',
                    markDefs: block.markDefs ?? [],
                    children: (block.children ?? []).map((span) => ({
                      ...span,
                      text: span.text ?? '',
                      marks: span.marks ?? [],
                    })),
                  })),
                  isBackground: video.isBackground ?? undefined,
                  aspectRatio: video.aspectRatio ?? undefined,
                  poster: video.poster ?? undefined,
                }
              : undefined
          }
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
          }}
        />
      </Box>
    </Box>
  )
}
