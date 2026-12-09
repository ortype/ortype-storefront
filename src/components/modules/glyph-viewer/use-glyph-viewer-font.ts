/**
1. Resolving the existing source-family name.
2. Awaiting the registered face with document.fonts.load().
3. Returning the explicit default-coordinate and feature-reset styles.
4. Maintaining independent loading/error state.
 */

'use client'

import {
  sourceCoordinates,
  validateSource,
} from '@/lib/glyph-viewer/font-data-contract.js'
import { cssString, sourceFontFamily } from '@/sanity/utils/font-files'
import type { Font } from '@/types'
import { stegaClean } from 'next-sanity'
import type { CSSProperties } from 'react'
import { useEffect, useState } from 'react'
import type { ReadyGlyphData } from './use-glyph-viewer-data'

type Source = ReadyGlyphData['source']

type FontState =
  | { status: 'loading' }
  | { status: 'unavailable'; message: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; style: CSSProperties }

type Snapshot = {
  source: Source
  parentUid: string
  attempt: number
  result: FontState
}

export function useGlyphViewerFont(source: Source, fontUid: Font['uid']) {
  const parentUid = stegaClean(fontUid ?? '')
  const [attempt, setAttempt] = useState(0)
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)

  useEffect(() => {
    let active = true

    function publish(result: FontState) {
      if (active) {
        setSnapshot({ source, parentUid, attempt, result })
      }
    }

    async function load() {
      try {
        if (!document.fonts?.load) {
          publish({
            status: 'unavailable',
            message: 'This browser does not support font readiness checks.',
          })
          return
        }

        // Source comes from the cleaned, validated ready-data state.
        validateSource(source)

        if (!parentUid) {
          publish({
            status: 'unavailable',
            message: 'The font family identity is missing.',
          })
          return
        }

        // Global static-source registrations may use legacy variant files.
        // Do not assume those match the inspected source.
        if (source.isVariable !== true) {
          publish({
            status: 'unavailable',
            message:
              'Source-matched global preview is currently supported for variable sources only.',
          })
          return
        }

        if (!source.files?.woff2 && !source.files?.woff) {
          publish({
            status: 'unavailable',
            message: 'This source has no WOFF2 or WOFF preview file.',
          })
          return
        }

        const family = sourceFontFamily(parentUid, source._key)
        const coordinates = sourceCoordinates(source)

        const variationSettings =
          Object.entries(coordinates)
            .map(([tag, value]) => `${cssString(tag)} ${value}`)
            .join(', ') || 'normal'

        // Reuse the existing @font-face registration and its URL/cache.
        // The sample triggers face loading; it is not a coverage test.
        const loaded = await document.fonts.load(
          `normal 400 32px ${cssString(family)}`,
          'A'
        )

        if (!active) return

        if (loaded.length === 0) {
          publish({
            status: 'unavailable',
            message: 'No matching global source font is registered.',
          })
          return
        }

        publish({
          status: 'ready',
          style: {
            fontFamily: cssString(family),
            fontWeight: 400,
            fontStyle: 'normal',
            fontStretch: 'normal',
            fontSynthesis: 'none',
            fontOpticalSizing: 'none',
            fontVariationSettings: variationSettings,
            fontVariant: 'normal',
            fontFeatureSettings: '"dlig" 0, "hlig" 0',
            letterSpacing: '0px',
            wordSpacing: '0px',
            textTransform: 'none',
            textIndent: '0px',
          },
        })
      } catch {
        publish({
          status: 'error',
          message:
            'Could not prepare the global source font. Check the source metadata, font registration and browser network errors.',
        })
      }
    }

    void load()

    return () => {
      // The global face belongs to the application, not this hook.
      // Ignore late completion; do not remove it from document.fonts.
      active = false
    }
  }, [source, parentUid, attempt])

  const state: FontState =
    snapshot?.source === source &&
    snapshot.parentUid === parentUid &&
    snapshot.attempt === attempt
      ? snapshot.result
      : { status: 'loading' }

  return {
    state,
    retry: () => setAttempt((current) => current + 1),
  }
}

export type GlyphViewerFontState = ReturnType<
  typeof useGlyphViewerFont
>['state']
