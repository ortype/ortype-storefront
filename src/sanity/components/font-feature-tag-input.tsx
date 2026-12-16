'use client'

import { createFeatureCatalog } from '@/lib/font-features/feature-catalog'
import { isAuthorableFeature } from '@/lib/font-features/feature-policy'
import { apiVersion } from '@/sanity/env'
import { fontFeatureVariantQuery } from '@/sanity/lib/queries'
import type { FontFeatureVariantQueryResult, FontSource } from '@/types'
import { Button, Card, Stack, Text } from '@sanity/ui'
import { useEffect, useState } from 'react'
import { useClient, useFormValue, type StringInputProps } from 'sanity'

type Variant = NonNullable<FontFeatureVariantQueryResult>

type Result = {
  id: string
  variant?: Variant | null
  error?: boolean
}

export default function FontFeatureTagInput(props: StringInputProps) {
  const client = useClient({ apiVersion })

  // This input belongs to a direct item of the font's modules[] array.
  const modulePath = props.path.slice(0, 2)

  const moduleVariantId = useFormValue([
    ...modulePath,
    'defaultVariant',
    '_ref',
  ])
  const pageVariantId = useFormValue(['defaultVariant', '_ref'])
  const parentUid = useFormValue(['uid'])
  const sources = useFormValue(['sources']) as FontSource[] | undefined

  const variantId =
    typeof moduleVariantId === 'string'
      ? moduleVariantId
      : typeof pageVariantId === 'string'
        ? pageVariantId
        : ''

  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result | null>(null)

  useEffect(() => {
    if (!variantId) return

    let cancelled = false

    client
      .fetch(
        fontFeatureVariantQuery,
        { variantId },
        { perspective: 'published', useCdn: false }
      )
      .then(
        (variant) => {
          if (!cancelled) setResult({ id: variantId, variant })
        },
        () => {
          if (!cancelled) setResult({ id: variantId, error: true })
        }
      )

    return () => {
      cancelled = true
    }
  }, [client, variantId, attempt])

  const current = result?.id === variantId ? result : null

  let catalog: ReturnType<typeof createFeatureCatalog> | null = null
  let message = ''

  if (!variantId) {
    message =
      'Choose a module variant or set the font page’s default variant.'
  } else if (!current) {
    message = 'Loading the selected variant’s source…'
  } else if (current.error) {
    message = 'Could not load the selected variant.'
  } else if (!current.variant) {
    message = 'The selected variant is unavailable.'
  } else if (
    typeof parentUid !== 'string' ||
    current.variant.parentUid !== parentUid
  ) {
    message = 'The selected variant does not resolve to this font family.'
  } else {
    const matches = (sources ?? []).filter(
      (source) => source?._key === current.variant?.sourceKey
    )

    if (matches.length !== 1) {
      message =
        'The selected variant does not have one uniquely linked source.'
    } else {
      try {
        catalog = createFeatureCatalog(matches[0])
      } catch {
        message = 'The selected source’s feature catalog is missing or stale.'
      }
    }
  }

  const list = (catalog?.options ?? [])
    .filter((option) => isAuthorableFeature(option.tag))
    .map((option) => ({
      title:
        option.label === option.tag
          ? option.tag
          : `${option.label} — ${option.tag}`,
      value: option.tag,
    }))

  const storedTag = props.value
  const needsReview =
    !!storedTag &&
    !!catalog &&
    !list.some((option) => option.value === storedTag)

  // Retain unavailable selections; never patch them away automatically.
  if (storedTag && !list.some((option) => option.value === storedTag)) {
    list.unshift({
      title: `${storedTag} — ${
        catalog ? 'unavailable; review selection' : 'stored selection'
      }`,
      value: storedTag,
    })
  }

  return (
    <Stack gap={3}>
      {props.renderDefault({
        ...props,
        readOnly: props.readOnly || !catalog,
        schemaType: {
          ...props.schemaType,
          options: {
            ...props.schemaType.options,
            list,
          },
        },
      })}

      {(message || needsReview || (catalog && list.length === 0)) && (
        <Card padding={3} radius={2} tone='caution'>
          <Stack gap={3}>
            <Text size={1}>
              {message ||
                (needsReview
                  ? 'This stored tag is unavailable or outside the supported control vocabulary. Review it; the selection has been preserved.'
                  : 'This source has no supported editorial controls.')}
            </Text>

            {current?.error && (
              <Button
                text='Retry'
                mode='ghost'
                onClick={() => {
                  setResult(null)
                  setAttempt((value) => value + 1)
                }}
              />
            )}
          </Stack>
        </Card>
      )}
    </Stack>
  )
}
