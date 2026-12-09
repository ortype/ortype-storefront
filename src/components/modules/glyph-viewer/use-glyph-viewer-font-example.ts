/**
 * Uses only the selected source’s WOFF2/WOFF files.
 * Registers an isolated FontFace.
 * Explicitly applies the inspected default coordinates.
 * Removes only its own face on replacement/unmount.
 * Keeps font retry independent of JSON loading.
 */

'use client'

import {
  sourceCoordinates,
  validateSource,
} from '@/lib/glyph-viewer/font-data-contract.js'
import { cssString, fontFiles } from '@/sanity/utils/font-files'
import type { CSSProperties } from 'react'
import { useEffect, useId, useState } from 'react'
import type { ReadyGlyphData } from './use-glyph-viewer-data'

type Source = ReadyGlyphData['source']

type FontState =
  | { status: 'loading' }
  | { status: 'unavailable'; message: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; style: CSSProperties }

type Snapshot = {
  source: Source
  attempt: number
  result: FontState
}

export function useGlyphViewerFont(source: Source) {
  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const [attempt, setAttempt] = useState(0)
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)

  useEffect(() => {
    let active = true
    let ownedFace: FontFace | null = null

    function publish(result: FontState) {
      if (active) setSnapshot({ source, attempt, result })
    }

    async function load() {
      try {
        if (typeof FontFace === 'undefined' || !document.fonts) {
          publish({
            status: 'unavailable',
            message: 'This browser does not support explicit font loading.',
          })
          return
        }

        // The input is the cleaned source from the ready data state.
        validateSource(source)

        const coordinates = sourceCoordinates(source)
        const fingerprint = source.inspection!.sourceFingerprint!
        const family = `gv-${instanceId}-${fingerprint}-${attempt}`

        const files = fontFiles(
          source.files?.woff2,
          source.files?.woff
        ).filter((file) => file.format === 'woff2' || file.format === 'woff')

        if (!files.length) {
          publish({
            status: 'unavailable',
            message: 'This source has no WOFF2 or WOFF preview file.',
          })
          return
        }

        const src = files
          .map((file) => {
            const url = new URL(file.url)
            const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(
              url.hostname
            )

            if (
              (url.protocol !== 'https:' &&
                !(loopback && url.protocol === 'http:')) ||
              url.username ||
              url.password
            ) {
              throw new Error('Unsupported preview font URL.')
            }

            // Avoid reusing an immutable URL from an older source revision.
            url.searchParams.set('source-fingerprint', fingerprint)

            return (
              `url(${cssString(url.href)}) ` +
              `format(${cssString(file.format)})`
            )
          })
          .join(', ')

        const variationSettings =
          Object.entries(coordinates)
            .map(([tag, value]) => `${cssString(tag)} ${value}`)
            .join(', ') || 'normal'

        ownedFace = new FontFace(family, src, {
          weight: '400',
          style: 'normal',
          stretch: 'normal',
          variationSettings,
        })

        await ownedFace.load()
        if (!active) return

        document.fonts.add(ownedFace)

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
            'Could not load the source preview font. Check its URL, availability and browser access permissions.',
        })
      }
    }

    void load()

    return () => {
      active = false
      if (ownedFace) document.fonts.delete(ownedFace)
    }
  }, [source, instanceId, attempt])

  const state: FontState =
    snapshot?.source === source && snapshot.attempt === attempt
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
