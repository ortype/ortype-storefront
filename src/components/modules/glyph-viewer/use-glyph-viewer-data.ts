'use client'

import {
  FontDataError,
  loadFontGlyphData,
} from '@/lib/glyph-viewer/font-data-loader.js'
import { createGlyphTable } from '@/lib/glyph-viewer/glyph-table.js'
import type { FontSource } from '@/types'
import { stegaClean } from 'next-sanity'
import { useEffect, useState } from 'react'

type GlyphPayload = Awaited<ReturnType<typeof loadFontGlyphData>>
type GlyphTable = ReturnType<typeof createGlyphTable>

// loading lifecycle

type DataState =
  | { status: 'idle' }
  | { status: 'loading' }
  | {
      status: 'ready'
      source: FontSource
      glyphPayload: GlyphPayload
      table: GlyphTable
    }
  | {
      status: 'error'
      code: string
      message: string
    }

export type ReadyGlyphData = Extract<DataState, { status: 'ready' }>

type Snapshot = {
  source: FontSource
  attempt: number
  result: DataState
}

function describeFailure(
  error: unknown
): Extract<DataState, { status: 'error' }> {
  if (error instanceof FontDataError) {
    return {
      status: 'error',
      code: error.code,
      message:
        error.code === 'network'
          ? 'Could not fetch glyph data. Check connectivity and API availability; browser origin restrictions may also prevent access.'
          : error.message,
    }
  }

  return {
    status: 'error',
    code: 'unexpected',
    message: 'An unexpected error occurred while preparing glyph data.',
  }
}

// accepts the selected source
export function useGlyphViewerData(source: FontSource | null) {
  const [attempt, setAttempt] = useState(0)
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)

  useEffect(() => {
    if (!source) return

    const controller = new AbortController()
    let active = true

    async function load() {
      try {
        const apiOrigin = process.env.NEXT_PUBLIC_API_URL

        if (!apiOrigin?.trim()) {
          throw new FontDataError(
            'missing-origin',
            'The public font API origin has not been configured.'
          )
        }

        const cleanSource = stegaClean(source!)

        if (cleanSource.missing) {
          throw new FontDataError(
            'missing-source',
            'This font source is marked as missing.'
          )
        }

        // The loader validates the unchanged origin and source contract.
        // No input-hints request or webfont loading belongs here.
        const glyphPayload = await loadFontGlyphData({
          apiOrigin,
          source: cleanSource,
          signal: controller.signal,
        })

        if (!active) return

        const table = createGlyphTable({
          source: cleanSource,
          glyphPayload,
        })

        if (!active) return

        setSnapshot({
          source: source!,
          attempt,
          result: {
            status: 'ready',
            source: cleanSource,
            glyphPayload,
            table,
          },
        })
      } catch (error) {
        if (!active || controller.signal.aborted) return

        setSnapshot({
          source: source!,
          attempt,
          result: describeFailure(error),
        })
      }
    }

    void load()

    return () => {
      active = false
      controller.abort()
    }
  }, [source, attempt])

  // Hide previous results immediately, before the replacement effect runs.
  const state: DataState = !source
    ? { status: 'idle' }
    : snapshot?.source === source && snapshot.attempt === attempt
      ? snapshot.result
      : { status: 'loading' }

  return {
    state,
    retry: () => setAttempt((current) => current + 1),
  }
}
