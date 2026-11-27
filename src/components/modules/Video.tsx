import { useDimensions } from '@/components/pages/fonts/contexts/dimensionsContext'
import getVideoId from '@/sanity/utils/get-video-id'
import { AspectRatio, Box, Presence, Text } from '@chakra-ui/react'
import {
  PortableText,
  PortableTextBlock,
  PortableTextComponents,
} from '@portabletext/react'
import { useInView } from 'framer-motion'
import React, { useEffect, useRef, useState } from 'react'
import ReactPlayer from 'react-player'
import VimeoPlayerNative from './vimeo-player-native'

interface VideoValue {
  url?: string
  caption?: PortableTextBlock[]
  isBackground?: boolean
  aspectRatio?: number
  videoUrl?: string
  poster?: string
  constrainHeight?: boolean
}

interface VideoProps {
  value?: VideoValue
  style: any
  fitContainer?: boolean
}

const extractVideoId = (url: string): string | null => {
  try {
    return getVideoId(url)?.id || null
  } catch (error) {
    console.warn('Failed to extract video ID:', error)
    return null
  }
}

const Video: React.FC<VideoProps> = ({
  value = {},
  style,
  fitContainer = false,
}) => {
  const {
    url,
    caption,
    isBackground = true,
    aspectRatio,
    videoUrl,
    poster,
    constrainHeight = false,
  } = value as VideoValue

  const [videoId, setVideoId] = useState<string | null>(null)
  const [service, setService] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 })
  const isInView = useInView(containerRef)
  const { size, conversion } = useDimensions()

  useEffect(() => {
    if (url) {
      const videoData = getVideoId(url)
      setVideoId(videoData?.id || null)
      setService(videoData?.service || null)
    }
  }, [url])

  useEffect(() => {
    const container = containerRef.current
    if (!fitContainer || !container) return

    const observer = new ResizeObserver(([entry]) => {
      setContainerSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      })
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [fitContainer, videoId, url])

  if (!url || !videoId) return null

  // Calculate aspect ratio with fallback to 16:9
  const ratio = aspectRatio || 16 / 9

  // Calculate exact pixel dimensions for the video
  // Page layout: 680x930 design units, 46px margin on each side
  // @TODO: pass down these values from Dimensions Context
  const pageMargin = 46
  const contentWidth = fitContainer
    ? containerSize.width
    : (680 - pageMargin * 4) * conversion
  const contentHeight = fitContainer
    ? containerSize.height
    : (930 - pageMargin * 4) * conversion

  let videoWidth: number
  let videoHeight: number
  if (ratio >= contentWidth / contentHeight) {
    // Landscape or square: constrain by width
    videoWidth = contentWidth
    videoHeight = contentWidth / ratio
  } else {
    // Portrait: constrain by height
    videoHeight = contentHeight
    videoWidth = contentHeight * ratio
  }

  // Use native player for Vimeo background videos
  const useNativePlayer = isBackground && service === 'vimeo'

  let src: string | undefined
  const config: Record<string, any> = {}

  if (service === 'youtube') {
    src = `https://www.youtube.com/embed/${videoId}`
  } else if (service === 'vimeo') {
    src = `https://player.vimeo.com/video/${videoId}`
    config.vimeo = {
      playerOptions: {
        background: isBackground,
        color: '#CFC3B3',
        portrait: false,
        vimeo_logo: false,
        responsive: true,
        cc: false,
        transcript: false,
        fullscreen: false,
        pip: false,
      },
    }
  }

  return (
    <>
      <Box
        ref={containerRef}
        mx='auto'
        width={fitContainer ? '100%' : undefined}
        height={fitContainer ? '100%' : undefined}
        display={fitContainer ? 'flex' : undefined}
        alignItems={fitContainer ? 'center' : undefined}
        justifyContent={fitContainer ? 'center' : undefined}
      >
        <Box
          display={fitContainer ? 'block' : 'contents'}
          position={fitContainer ? 'relative' : undefined}
          width={fitContainer ? `${videoWidth}px` : undefined}
          height={fitContainer ? `${videoHeight}px` : undefined}
          flexShrink={fitContainer ? 0 : undefined}
        >
          {useNativePlayer ? (
            <VimeoPlayerNative
              videoId={videoId}
              videoUrl={videoUrl}
              poster={poster}
              width={videoWidth}
              height={videoHeight}
              autoplay={isBackground}
              loop={isBackground}
              muted={isBackground}
              controls={false}
              isBackground={isBackground}
            />
          ) : (
            <AspectRatio ratio={ratio} overflow='hidden'>
              <Presence
                present={true}
                animationName={{
                  _open: 'fade-in',
                  _closed: 'fade-out',
                }}
                animationDuration='moderate'
              >
                <ReactPlayer
                  url={src}
                  volume={isBackground ? 0 : 1}
                  muted={isBackground}
                  playsinline
                  controls={!isBackground}
                  playing={isBackground && isInView}
                  loop={isBackground}
                  config={config}
                  width='100%'
                  height='100%'
                  style={style}
                />
              </Presence>
            </AspectRatio>
          )}
        </Box>
      </Box>
      {caption && (
        <Box mt={4}>
          <PortableText
            value={caption}
            components={
              {
                block: {
                  normal: ({ children }: { children: React.ReactNode }) => (
                    <Text>{children}</Text>
                  ),
                },
              } as PortableTextComponents
            }
          />
        </Box>
      )}
    </>
  )
}

export default Video
