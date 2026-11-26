import Video from '@/components/modules/Video'
import {
  fontAxisStyle,
  type AxisInitialization,
} from '@/sanity/utils/font-axes'
import { cssString } from '@/sanity/utils/font-files'
import type { VariantDisplay } from '@/sanity/utils/resolve-variant-source'
import type { Font } from '@/types'
import { Box, Flex, Heading } from '@chakra-ui/react'
import { useLayoutEffect, useRef } from 'react'
import { useDimensions } from './contexts/dimensionsContext'
import { useFontAxisState } from './use-font-axis-state'

export interface FontHeaderProps {
  video: Font['headerVideo']
  display: VariantDisplay
  title: string
  axisInitialization?: AxisInitialization
}

const MIN_FONT_PX = 24
const MAX_FONT_PX = 660

export default function FontHeader({
  title,
  display,
  video,
  axisInitialization = 'random',
}: FontHeaderProps) {
  const { isLoading } = useDimensions()

  const sizerRef = useRef<HTMLDivElement | null>(null)
  const headingRef = useRef<HTMLHeadingElement | null>(null)

  const axisState = useFontAxisState(display, axisInitialization, title)
  const headingStyle = {
    ...(display.kind !== 'legacy'
      ? fontAxisStyle(display.axes, axisState.values)
      : display.fallbackStyle),
    ...(display.family && display.kind !== 'unavailable'
      ? { fontFamily: `${cssString(display.family)}, sans-serif` }
      : { fontFamily: 'sans-serif' }),
  }
  const styleKey = JSON.stringify(headingStyle)
  const ready = axisState.ready

  useLayoutEffect(() => {
    const box = sizerRef.current
    const h2 = headingRef.current
    if (!box || !h2 || !ready) return

    const fit = () => {
      const avail = box.getBoundingClientRect()
      let lo = MIN_FONT_PX
      let hi = MAX_FONT_PX
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2)
        h2.style.fontSize = `${mid}px`
        const rect = h2.getBoundingClientRect()
        if (rect.width > avail.width || rect.height > avail.height) {
          hi = mid - 1
        } else {
          lo = mid
        }
      }
      h2.style.fontSize = `${lo}px`
    }

    let frame = 0
    const scheduleFit = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(fit)
    }
    const observer = new ResizeObserver(scheduleFit)
    observer.observe(box)
    scheduleFit()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [ready, styleKey, title])

  return (
    <Box
      className={'header-spread'}
      flex={'0 0 100%'} // responsive values
      m={0}
      position='relative'
      overflow={'hidden'}
      display={'flex'}
      h={'full'}
      maxH={'calc(100vh - 10vh)'}
      flexDirection={'column'}
      justifyContent={'space-between'}
      p={'1rem'}
    >
      <Flex
        pos={'absolute'}
        inset={0}
        justifyContent={'center'}
        alignItems={'center'}
        zIndex={1}
        className={'fit-box'}
        h={'full'}
      >
        <Box pos={'absolute'} inset={0} className={'sizer'} ref={sizerRef} />
        <Heading
          ref={headingRef}
          as={'h2'}
          transition='opacity 0.3s ease-in-out'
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
          p={0}
          textAlign={'center'}
          // fontSize={`${220 * conversion}px`}
          fontSize={'220px'}
          letterSpacing={'-0.02em'}
          lineHeight={0.9}
          textTransform={'uppercase'}
          // lineHeight={`${220 * conversion}px`}
          color={'white'}
          whiteSpace={'pre-line'}
          // whiteSpace={{ base: 'normal', lg: 'nowrap' }}
        >
          {title}
        </Heading>
        {/*
        // @TODO: toolbar consuming axisState.sliderAxes, setValue/setPosition/reset.
        */}
      </Flex>
      <Box
        css={{
          '& > div > div > div': {
            position: 'inherit !important',
          },
        }}
        p={'2rem'}
        overflow={'hidden'}
      >
        <Video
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
            height: 'auto',
            objectFit: 'contain',
          }}
        />
      </Box>
    </Box>
  )
}
