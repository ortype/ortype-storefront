import type { FontFeaturesModuleValue } from '@/components/pages/fonts/font-sections'
import type { CSSProperties } from 'react'
import type { createFeatureCatalog } from './feature-catalog'
import { isAuthorableFeature, isValidFeatureValue } from './feature-policy'

export function resolveStylisticSets(
  catalog: { options: readonly { tag: string }[] },
  ownedTags: readonly string[],
  selected: Readonly<Record<string, number>>
) {
  const available = new Set(catalog.options.map(({ tag }) => tag))
  const owned = new Set(ownedTags)

  if (owned.size !== ownedTags.length) {
    throw new Error('Duplicate panel feature')
  }

  for (const tag of owned) {
    if (!/^ss(0[1-9]|1[0-9]|20)$/.test(tag) || !available.has(tag)) {
      throw new Error(`Unavailable stylistic set: ${tag}`)
    }
  }

  for (const [tag, value] of Object.entries(selected)) {
    if (!owned.has(tag) || (value !== 0 && value !== 1)) {
      throw new Error(`Invalid stylistic-set selection: ${tag}`)
    }
  }

  const value =
    [...owned].map((tag) => `"${tag}" ${selected[tag] ?? 0}`).join(', ') ||
    'normal'

  return {
    style: { fontFeatureSettings: value },
    css: `font-feature-settings: ${value};`,
  }
}

type Catalog = ReturnType<typeof createFeatureCatalog>
type Settings = FontFeaturesModuleValue['baselineFeatures']

function readSettings(settings: Settings, available: Set<string>) {
  const result = new Map<string, number>()

  for (const setting of settings ?? []) {
    if (
      !setting ||
      typeof setting.tag !== 'string' ||
      typeof setting.value !== 'number' ||
      !isAuthorableFeature(setting.tag) ||
      !available.has(setting.tag) ||
      !isValidFeatureValue(setting.tag, setting.value)
    ) {
      throw new Error(
        'A recipe contains an unavailable feature or invalid value.'
      )
    }

    if (result.has(setting.tag)) {
      throw new Error(
        `Duplicate feature in one configuration: ${setting.tag}`
      )
    }

    result.set(setting.tag, setting.value)
  }

  return result
}

function featureStyle(values: Map<string, number>) {
  const lowLevel = new Map(values)
  const numeric: string[] = []
  const ligatures: string[] = []

  const numericGroups = [
    [
      ['pnum', 'proportional-nums'],
      ['tnum', 'tabular-nums'],
    ],
    [
      ['lnum', 'lining-nums'],
      ['onum', 'oldstyle-nums'],
    ],
  ] as const

  for (const group of numericGroups) {
    // Map order tracks the most recent explicit assignment.
    const selected = [...values]
      .reverse()
      .find(
        ([tag, value]) =>
          value === 1 &&
          group.some(
            ([candidate]: readonly [string, string]) => candidate === tag
          )
      )

    if (!selected) continue

    const keyword = group.find(([tag]) => tag === selected[0])![1]
    numeric.push(keyword)

    // The semantic property owns this category in this state.
    for (const [tag] of group) lowLevel.delete(tag)
  }

  // common-ligatures controls both liga and clig. Use it only when
  // the panel owns both and explicitly gives them the same value.
  if (
    values.has('liga') &&
    values.has('clig') &&
    values.get('liga') === values.get('clig')
  ) {
    ligatures.push(
      values.get('liga') === 1 ? 'common-ligatures' : 'no-common-ligatures'
    )
    lowLevel.delete('liga')
    lowLevel.delete('clig')
  }

  for (const [tag, keyword] of [
    ['dlig', 'discretionary-ligatures'],
    ['hlig', 'historical-ligatures'],
  ] as const) {
    if (!values.has(tag)) continue

    ligatures.push(values.get(tag) === 1 ? keyword : `no-${keyword}`)
    lowLevel.delete(tag)
  }

  const style: CSSProperties = {
    fontFeatureSettings:
      [...lowLevel].map(([tag, value]) => `"${tag}" ${value}`).join(', ') ||
      'normal',
    fontVariantNumeric: (numeric.join(' ') ||
      'normal') as CSSProperties['fontVariantNumeric'],
    fontVariantLigatures: (ligatures.join(' ') ||
      'normal') as CSSProperties['fontVariantLigatures'],
    // sups/subs remain explicit OpenType requests, not synthesized positioning.
    fontVariantPosition: 'normal',
  }

  const css = Object.entries(style)
    .map(
      ([property, value]) =>
        `${property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}: ${value};`
    )
    .join('\n')

  return { style, css }
}

/*
 * Baseline behavior: if a Ligatures panel should start with standard ligatures disabled,
 * author liga: 0 in baselineFeatures. The label “Off” alone does not disable browser
 * defaults.
 * The returned css contains feature declarations only, not the variant’s font configuration.
 * No Copy CSS button is added here.
 */

export function createFeaturePanel(
  catalog: Catalog,
  value: FontFeaturesModuleValue
) {
  const available = new Set(catalog.options.map(({ tag }) => tag))
  const baseline = readSettings(value.baselineFeatures, available)
  const mode = value.selectionMode ?? 'single'

  if (mode !== 'single' && mode !== 'multiple') {
    throw new Error('Invalid toolbar selection mode.')
  }

  const keys = new Set<string>()
  const recipes = (value.recipes ?? []).map((recipe) => {
    if (
      !recipe ||
      !recipe._key ||
      keys.has(recipe._key) ||
      !recipe.label?.trim()
    ) {
      throw new Error('Each recipe needs a unique key and toolbar label.')
    }

    keys.add(recipe._key)

    const features = readSettings(recipe.features, available)
    if (!features.size) throw new Error('Each recipe needs feature settings.')

    return {
      key: recipe._key,
      label: recipe.label,
      initiallySelected: recipe.initiallySelected === true,
      features,
    }
  })

  if (!recipes.length) throw new Error('Add at least one toolbar recipe.')

  const owned = new Set([
    ...baseline.keys(),
    ...recipes.flatMap((recipe) => [...recipe.features.keys()]),
  ])

  const initialKeys = recipes
    .filter((recipe) => recipe.initiallySelected)
    .map((recipe) => recipe.key)

  function resolve(selectedKeys: readonly string[]) {
    const selected = new Set(selectedKeys)

    if (
      selected.size !== selectedKeys.length ||
      [...selected].some((key) => !keys.has(key)) ||
      (mode === 'single' && selected.size > 1)
    ) {
      throw new Error('Invalid recipe selection.')
    }

    // Standard ligatures retain their normal enabled baseline unless
    // the editor explicitly disables them. Other owned features reset to 0.
    const values = new Map<string, number>(
      [...owned].map(
        (tag) => [tag, tag === 'liga' || tag === 'clig' ? 1 : 0] as const
      )
    )

    function apply(settings: Map<string, number>) {
      for (const [tag, setting] of settings) {
        // Reinsert so semantic-category precedence also follows authorship.
        values.delete(tag)
        values.set(tag, setting)
      }
    }

    apply(baseline)

    // Always use stored recipe order, never the visitor's click order.
    for (const recipe of recipes) {
      if (selected.has(recipe.key)) apply(recipe.features)
    }

    return featureStyle(values)
  }

  // Catch an invalid initial single-select configuration.
  resolve(initialKeys)

  return {
    initialKeys,
    recipes: recipes.map(({ key, label }) => ({ key, label })),
    resolve,
  }
}
