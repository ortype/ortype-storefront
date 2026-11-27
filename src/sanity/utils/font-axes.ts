import type { VariationAxis } from '@/types'
import type { CSSProperties } from 'react'
import { getRawMetaValue } from './get-meta-value'

type AxisInput = Pick<VariationAxis, 'tag' | 'min' | 'default' | 'max'> &
  Partial<Pick<VariationAxis, 'name'>>
type Metafields = Parameters<typeof getRawMetaValue>[0]

export function describeFontAxes(
  input: readonly (AxisInput | null | undefined)[] | null | undefined,
  metafields: Metafields
) {
  const diagnostics: string[] = []
  const tags = new Set<string>()
  const axes = (input ?? []).flatMap((axis) => {
    if (!axis) {
      diagnostics.push('Ignored empty axis definition')
      return []
    }
    const { tag, min, max, default: defaultValue } = axis
    if (
      typeof tag !== 'string' ||
      !/^[\x20-\x7e]{4}$/.test(tag) ||
      typeof min !== 'number' ||
      !Number.isFinite(min) ||
      typeof max !== 'number' ||
      !Number.isFinite(max) ||
      typeof defaultValue !== 'number' ||
      !Number.isFinite(defaultValue) ||
      !Number.isFinite(max - min) ||
      min > max ||
      defaultValue < min ||
      defaultValue > max ||
      tags.has(tag)
    ) {
      diagnostics.push(
        `Ignored invalid or duplicate axis: ${tag ?? '(missing tag)'}`
      )
      return []
    }
    tags.add(tag)
    const text = getRawMetaValue(metafields, tag)
    const parsed = text == null || text.trim() === '' ? NaN : Number(text)
    const selectedValue = Number.isFinite(parsed) ? parsed : null
    if (
      text !== undefined &&
      (selectedValue === null || parsed < min || parsed > max)
    ) {
      diagnostics.push(
        `Invalid/out-of-range ${tag} preset; using a bounded source coordinate`
      )
    }
    const presetValue =
      selectedValue === null
        ? defaultValue
        : Math.max(min, Math.min(max, selectedValue))
    return [
      {
        tag,
        label: axis.name || tag,
        min,
        max,
        defaultValue,
        selectedValue,
        presetValue,
        isAdjustable: min < max,
      },
    ]
  })
  return { axes, diagnostics }
}

export type FontAxis = ReturnType<typeof describeFontAxes>['axes'][number]
export type AxisValues = Record<string, number>
export type AxisInitialization = 'random' | 'variant' | 'default'

export function clampAxisValue(axis: FontAxis, value: number) {
  return Number.isFinite(value)
    ? Math.max(axis.min, Math.min(axis.max, value))
    : axis.defaultValue
}

export function axisPosition(axis: FontAxis, value: number) {
  return axis.isAdjustable
    ? (clampAxisValue(axis, value) - axis.min) / (axis.max - axis.min)
    : 0
}

export function axisValueAtPosition(axis: FontAxis, position: number) {
  if (!Number.isFinite(position)) return axis.defaultValue
  return axis.min + Math.max(0, Math.min(1, position)) * (axis.max - axis.min)
}

export function initialAxisValues(
  axes: readonly FontAxis[],
  mode: AxisInitialization,
  random: () => number = Math.random
): AxisValues {
  return Object.fromEntries(
    axes.map((axis) => [
      axis.tag,
      !axis.isAdjustable
        ? axis.min
        : mode === 'random'
          ? axis.tag === 'ital'
            ? clampAxisValue(axis, 0)
            : axis.min + random() * (axis.max - axis.min)
          : mode === 'default'
            ? axis.defaultValue
            : axis.presetValue,
    ])
  )
}

const weightMapped = (axis: FontAxis) => axis.min >= 1 && axis.max <= 1000
const widthMapped = (axis: FontAxis) => axis.min > 0
const italicMapped = (axis: FontAxis) => axis.min >= 0 && axis.max <= 1
const slantMapped = (axis: FontAxis) => axis.min >= -90 && axis.max <= 90

export function fontAxisStyle(
  axes: readonly FontAxis[],
  values: AxisValues
): CSSProperties {
  const style: CSSProperties = {
    fontWeight: 'normal',
    fontStretch: 'normal',
    fontStyle: 'normal',
    fontSynthesis: 'none',
    fontOpticalSizing: axes.some((axis) => axis.tag === 'opsz')
      ? 'none'
      : 'auto',
    // Clear the entire old preset list, including tags now owned by high-level CSS.
    fontVariationSettings: 'normal',
  }
  const lowLevel: string[] = []
  const hasItalic = axes.some((axis) => axis.tag === 'ital')
  const hasSlant = axes.some((axis) => axis.tag === 'slnt')
  for (const axis of axes) {
    const value = clampAxisValue(axis, values[axis.tag] ?? axis.presetValue)
    if (axis.tag === 'wght' && weightMapped(axis)) style.fontWeight = value
    else if (axis.tag === 'wdth' && widthMapped(axis))
      style.fontStretch = `${value}%`
    else if (
      axis.tag === 'ital' &&
      !hasSlant &&
      italicMapped(axis) &&
      (value === 0 || value === 1)
    ) {
      style.fontStyle = value === 1 ? 'italic' : 'normal'
    } else if (axis.tag === 'slnt' && !hasItalic && slantMapped(axis)) {
      // OpenType slant is counter-clockwise; CSS oblique uses the opposite sign.
      style.fontStyle = `oblique ${-value}deg`
    } else
      lowLevel.push(
        `${JSON.stringify(axis.tag).replace(/</g, '\\3c ')} ${value}`
      )
  }
  if (lowLevel.length) style.fontVariationSettings = lowLevel.join(', ')
  return style
}

export function fontFaceRanges(axes: readonly FontAxis[]) {
  const weight = axes.find((axis) => axis.tag === 'wght')
  const width = axes.find((axis) => axis.tag === 'wdth')
  const italic = axes.find((axis) => axis.tag === 'ital')
  const slant = axes.find((axis) => axis.tag === 'slnt')
  const range = (min: number, max: number, suffix = '') =>
    min === max ? `${min}${suffix}` : `${min}${suffix} ${max}${suffix}`
  return {
    weight:
      weight && weightMapped(weight)
        ? range(weight.min, weight.max)
        : 'normal',
    stretch:
      width && widthMapped(width)
        ? range(width.min, width.max, '%')
        : 'normal',
    styles:
      slant && !italic && slantMapped(slant)
        ? [`oblique ${range(-slant.max, -slant.min, 'deg')}`]
        : italic && !slant && italicMapped(italic) && italic.max === 1
          ? ['normal', 'italic']
          : ['normal'],
  }
}
