'use client'
import {
  FontSection,
  GlyphViewerModuleValue,
} from '@/components/pages/fonts/font-sections'
import { useFont } from '@/components/pages/fonts/FontContainer'
import { dataset, projectId, studioUrl } from '@/sanity/env'
import { Box, Flex } from '@chakra-ui/react'
import { createDataAttribute } from 'next-sanity'
import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import SectionLink from '../section-link'
import GlyphPreview from './glyph-preview'
type GlyphViewerModuleProps = {
  value: GlyphViewerModuleValue
  section?: FontSection
  isDraftMode?: boolean
}

const GlyphViewerSession = dynamic(() => import('./glyph-viewer-session'), {
  ssr: false,
  loading: () => (
    <Box p={4} role='status'>
      Loading glyph viewer…
    </Box>
  ),
})

export default function GlyphViewerModule(props: GlyphViewerModuleProps) {
  const font = useFont()!
  return (
    <GlyphViewerShell key={`${font._id}-${props.value._key}`} {...props} />
  )
}

function GlyphViewerShell({
  value,
  section,
  isDraftMode = false,
}: GlyphViewerModuleProps) {
  const font = useFont()!
  const sectionRef = useRef<HTMLDivElement>(null)

  const [activated, setActivated] = useState(false)

  useEffect(() => {
    const element = sectionRef.current
    if (!element) return

    if (!('IntersectionObserver' in window)) {
      setActivated(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return

        setActivated(true)
        observer.disconnect()
      },
      {
        rootMargin: '400px 0px',
        threshold: 0,
      }
    )

    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  // @NOTE: left these as example for the lower commented out components
  // const ownsToolbar = useFontToolbarOwner(sectionRef)
  // const state = useTesterState(value, font)
  const label = value.title || 'Glyph Viewer'
  const editAttribute = createDataAttribute({
    id: font._id,
    type: 'font',
    path: ['modules', { _key: value._key }],
    projectId,
    dataset,
    baseUrl: studioUrl,
  }).toString()

  return (
    <Box
      ref={sectionRef}
      as='section'
      id={section?.id ?? `font-glyph-viewer-${value._key}`}
      role='region'
      aria-label={section?.marker.label || label}
      tabIndex={-1}
      data-sanity={editAttribute}
      data-font-glyph-viewer={value._key}
      width='100%'
      minW={0}
      px={{ base: 3, md: '6.7vw' }}
      my={{ base: 32, md: 48 }}
      position='relative'
      scrollMarginTop={{ base: '8rem', xl: '5rem' }}
      _focusVisible={{ outline: '2px solid white', outlineOffset: '-2px' }}
      onFocusCapture={() => setActivated(true)}
    >
      {section && isDraftMode && (
        <SectionLink section={section} fontId={font._id} />
      )}
      <Flex
        bg='white'
        color='black'
        direction='column'
        minH={{
          base: 'clamp(260px, calc(100dvh - 16rem), 900px)',
          md: 'clamp(360px, calc(100dvh - 10rem), 1100px)',
        }}
        minW={0}
      >
        {/*
        // @NOTE: left this here as an example incase we need the style-select
        // so the viewer can change the source and webfont rendered of the viewer
        <Box px={4} pt={2} pb={1}>
          <GlyphViewerStyleSelect
            font={font}
            variantId={state.variantId}
            onChange={state.setVariant}
          />
        </Box>*/}

        {/*<Box as='h2' px={4} pt={4} pb={2}>
          {label}
        </Box>*/}

        {activated ? (
          <GlyphViewerSession />
        ) : (
          <Box p={4} color='gray.600'>
            Glyph viewer loads when this section approaches the viewport.
          </Box>
        )}
      </Flex>
      {/*
      // @NOTE: left this here as an example incase we need a toolbar
      <GlyphViewerToolbar
        visible={ownsToolbar && width > 0}
        label={label}
      />*/}
    </Box>
  )
}
