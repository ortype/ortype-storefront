'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  axisPosition,
  axisValueAtPosition,
  clampAxisValue,
  initialAxisValues,
  type AxisInitialization,
  type AxisValues,
} from '@/sanity/utils/font-axes'
import { cssString } from '@/sanity/utils/font-files'
import type { VariantDisplay } from '@/sanity/utils/resolve-variant-source'

type Session = {
  key: string
  initialValues: AxisValues
  values: AxisValues
  fontLoaded: boolean
}

export function useFontAxisState(
  display: VariantDisplay,
  mode: AxisInitialization = 'random',
  text = ''
) {
  const { axes, family, identity, kind } = display
  const key = `${identity}:${mode}`
  const [session, setSession] = useState<Session | null>(null)
  const initialized = useRef<{ key: string; values: AxisValues } | null>(null)
  const diagnosticKey = JSON.stringify(display.diagnostics)

  useEffect(() => {
    let cancelled = false
    async function initialize() {
      let fontLoaded = kind !== 'unavailable'
      try {
        // Await before sampling: SSR and hydration both render deterministic presets.
        if (family && kind !== 'unavailable') {
          const loaded = await document.fonts.load(
            `220px ${cssString(family)}`,
            text || 'A'
          )
          fontLoaded = loaded.length > 0
        } else await Promise.resolve()
      } catch {
        fontLoaded = false
      }
      if (cancelled) return
      let seed = initialized.current
      if (seed?.key !== key) {
        seed = { key, values: initialAxisValues(axes, mode) }
        initialized.current = seed
      }
      const initialValues = seed.values
      // Strict Mode may replay effects; never sample randomness in this updater.
      // A text/font readiness refresh must not overwrite user-edited values.
      setSession((previous) =>
        previous?.key === key
          ? { ...previous, fontLoaded }
          : { key, initialValues, values: initialValues, fontLoaded }
      )
      if (!fontLoaded)
        console.warn('[font-header] Font unavailable; showing fallback', {
          family,
        })
    }
    void initialize()
    return () => {
      cancelled = true
    }
  }, [axes, family, key, kind, mode, text])

  useEffect(() => {
    const diagnostics: string[] = JSON.parse(diagnosticKey)
    if (diagnostics.length) console.warn('[font-header]', diagnostics)
  }, [diagnosticKey])

  const setValue = useCallback(
    (tag: string, value: number) => {
      const axis = axes.find((candidate) => candidate.tag === tag)
      if (!axis || !Number.isFinite(value)) return
      const bounded = clampAxisValue(axis, value)
      setSession((previous) =>
        previous?.key !== key || previous.values[tag] === bounded
          ? previous
          : { ...previous, values: { ...previous.values, [tag]: bounded } }
      )
    },
    [axes, key]
  )

  const setPosition = useCallback(
    (tag: string, position: number) => {
      const axis = axes.find((candidate) => candidate.tag === tag)
      if (!axis || !Number.isFinite(position)) return
      setValue(tag, axisValueAtPosition(axis, position))
    },
    [axes, setValue]
  )

  const reset = useCallback(
    (nextMode: AxisInitialization = mode) => {
      // Event-time sampling only. A reset establishes a new initial-value snapshot.
      const values = initialAxisValues(axes, nextMode)
      setSession((previous) =>
        previous?.key !== key
          ? previous
          : { ...previous, initialValues: values, values }
      )
    },
    [axes, key, mode]
  )

  const ready = session?.key === key
  const values = ready ? session.values : initialAxisValues(axes, 'variant')
  const axisState = axes.map((axis) => ({
    ...axis,
    initialValue: ready ? session.initialValues[axis.tag] : axis.presetValue,
    value: values[axis.tag] ?? axis.presetValue,
    position: axisPosition(axis, values[axis.tag] ?? axis.presetValue),
  }))
  return {
    ready,
    fontLoaded: ready && session.fontLoaded,
    values,
    axes: axisState,
    // Fixed axes still participate in CSS, but never get a slider.
    sliderAxes: axisState.filter((axis) => axis.isAdjustable),
    setValue,
    setPosition,
    reset,
  }
}
