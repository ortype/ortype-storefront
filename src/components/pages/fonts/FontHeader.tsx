import Video from '@/components/modules/Video'
import {
  AbsoluteCenter,
  AspectRatio,
  Box,
  Center,
  Flex,
  Heading,
} from '@chakra-ui/react'
import { useLayoutEffect, useRef } from 'react'
import { useDimensions } from './contexts/dimensionsContext'

export interface FontHeaderProps {
  video: any
  title: string
  variantId: string
}

const MIN_FONT_PX = 24
const MAX_FONT_PX = 660

export default function FontHeader({
  title,
  variantId,
  video,
}: FontHeaderProps) {
  const { isLoading } = useDimensions()

  const sizerRef = useRef<HTMLDivElement | null>(null)
  const headingRef = useRef<HTMLHeadingElement | null>(null)

  useLayoutEffect(() => {
    const box = sizerRef.current
    const h2 = headingRef.current
    if (!box || !h2) return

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

    const observer = new ResizeObserver(fit)
    observer.observe(box) // fires once immediately — no manual first call needed
    return () => observer.disconnect()
  }, [])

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
          opacity={isLoading ? 0 : 1}
          className={variantId}
          p={0}
          textAlign={'center'}
          // fontSize={`${220 * conversion}px`}
          fontSize={'220px'}
          letterSpacing={'-0.02em'}
          lineHeight={0.9}
          textTransform={'uppercase'}
          // lineHeight={`${220 * conversion}px`}
          color={'white'}
          fontWeight={'normal'}
          whiteSpace={'pre-line'}
          // whiteSpace={{ base: 'normal', lg: 'nowrap' }}
        >
          {title}
        </Heading>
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
          value={video}
          style={{
            width: '100%',
            height: 'auto',
            objectFit: 'contain',
          }}
          constrainHeight={true}
        />
      </Box>
    </Box>
  )
}
