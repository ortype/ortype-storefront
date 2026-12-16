'use client'

import { useFont } from '@/components/pages/fonts/FontContainer'
import type {
  FontFeaturesModuleValue,
  FontSection,
} from '@/components/pages/fonts/font-sections'
import { createFeatureCatalog } from '@/lib/font-features/feature-catalog'
import { createFeaturePanel } from '@/lib/font-features/feature-settings'
import { dataset, projectId, studioUrl } from '@/sanity/env'
import { fontClassId } from '@/sanity/utils/font-files'
import type { Font } from '@/types'
import { Box } from '@chakra-ui/react'
import { createDataAttribute, stegaClean } from 'next-sanity'
import { useState } from 'react'
import SectionLink from '../section-link'
import FontFeaturesToolbar from './font-features-toolbar'

type Props = {
  value: FontFeaturesModuleValue
  section?: FontSection
  isDraftMode?: boolean
}

function prepareModule(font: Font, input: FontFeaturesModuleValue) {
  const value = stegaClean(input)
  const variant = stegaClean(
    value.defaultVariant ? value.resolvedVariant : font.defaultVariant
  )

  if (!variant?._id) {
    throw new Error(
      value.defaultVariant
        ? `Module variant ${value.defaultVariant._ref} was not resolved by the font-page query.`
        : 'The font page has no resolved default variant.'
    )
  }

  if (!variant.sourceKey) {
    throw new Error(
      `Variant ${variant._id} resolved successfully but has no sourceKey.`
    )
  }

  if (value.defaultVariant && variant._id !== value.defaultVariant._ref) {
    throw new Error('The selected variant reference could not be resolved.')
  }

  if (!font.uid || variant.parentUid !== stegaClean(font.uid)) {
    throw new Error(
      'The selected variant does not belong to this font family.'
    )
  }

  const matches = (font.sources ?? []).filter(
    (source) => source._key === variant.sourceKey
  )

  if (matches.length !== 1) {
    throw new Error('The selected variant needs one uniquely linked source.')
  }

  if (!value.sampleText?.trim()) {
    throw new Error('Add sample text to this module.')
  }

  const catalog = createFeatureCatalog(stegaClean(matches[0]))
  const panel = createFeaturePanel(catalog, value)

  return {
    value,
    panel,
    className: fontClassId(variant._id),
    identity: JSON.stringify([
      font._id,
      value._key,
      variant._id,
      catalog.sourceFingerprint,
      value.selectionMode,
      value.baselineFeatures,
      value.recipes,
      value.sampleText,
      // value.language, // @NOTE: disabled for now
      // value.direction, // @NOTE: disabled for now
    ]),
  }
}

type PreparedModule = ReturnType<typeof prepareModule>

export default function FontFeaturesModule({
  value,
  section,
  isDraftMode = false,
}: Props) {
  const font = useFont()!
  const label = stegaClean(value.title || 'Font Features')

  let prepared: PreparedModule | null = null
  let failure = ''

  try {
    prepared = prepareModule(font, value)
  } catch (error) {
    failure =
      error instanceof Error ? error.message : 'Invalid module configuration.'
  }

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
      as='section'
      id={section?.id ?? `font-features-${value._key}`}
      role='region'
      aria-label={stegaClean(section?.marker.label || label)}
      tabIndex={-1}
      data-sanity={editAttribute}
      data-font-features={value._key}
      position='relative'
      width='100%'
      minW={0}
      px={{ base: 3, lg: '6.7vw' }}
      my={{ base: 8, lg: 10 }}
      scrollMarginTop={{ base: '8rem', xl: '5rem' }}
      _focusVisible={{
        outline: '2px solid white',
        outlineOffset: '-2px',
      }}
    >
      {section && isDraftMode && (
        <SectionLink section={section} fontId={font._id} />
      )}

      {prepared ? (
        <FontFeaturePanel key={prepared.identity} prepared={prepared} />
      ) : (
        <Box p={4} color='white' role='status'>
          {isDraftMode
            ? failure
            : 'This font feature sample is currently unavailable.'}
        </Box>
      )}
    </Box>
  )
}

function FontFeaturePanel({ prepared }: { prepared: PreparedModule }) {
  const { value, panel, className } = prepared
  const [selected, setSelected] = useState(() => panel.initialKeys)

  const { style } = panel.resolve(selected)
  const title = value.title || 'Font Features'
  /*
  // @NOTE: disabled for now
  const direction =
    value.direction === 'ltr' || value.direction === 'rtl'
      ? value.direction
      : 'auto'
  */

  return (
    <>
      <Box
        bg='white'
        color='black'
        minW={0}
        px={{ base: 4, md: 8 }}
        pt={4}
        pb={8}
      >
        <Box
          as='h2'
          m={0}
          mb={4}
          fontSize='2xs'
          fontWeight='normal'
          lineHeight='1.3'
          textAlign='center'
        >
          {title}
        </Box>

        <Box
          as='p'
          className={className}
          // lang={value.language || undefined}
          // dir={direction}
          style={style}
          m={0}
          fontSize='clamp(2.5rem, 7vw, 7rem)'
          lineHeight='1.1'
          textAlign='center'
          whiteSpace='pre-wrap'
          overflowWrap='anywhere'
        >
          {value.sampleText}
        </Box>
      </Box>

      <FontFeaturesToolbar
        label={title}
        baselineLabel={value.baselineLabel || 'Off'}
        multiple={value.selectionMode === 'multiple'}
        recipes={panel.recipes}
        selected={selected}
        onChange={setSelected}
      />
    </>
  )
}
