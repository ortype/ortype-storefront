'use client'

import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import { Flex } from '@chakra-ui/react'
import { useId } from 'react'
import type { Font } from '@/types'

export default function TesterStyleSelect({
  font,
  variantId,
  onChange,
}: {
  font: Font
  variantId: string
  onChange: (id: string) => void
}) {
  const id = useId()
  const groups = font.styleGroups.flatMap((group, index) => {
    const variants = [...group.variants, ...group.italicVariants].filter(
      (variant) => variant?._id
    )
    return variants.length
      ? [
          {
            id: `group-${index}`,
            name: group.groupName || 'Standard',
            variants,
          },
        ]
      : []
  })
  const groupedIds = new Set(
    groups.flatMap((group) => group.variants.map((variant) => variant._id))
  )
  const ungrouped = font.variants.filter(
    (variant) => variant?._id && !groupedIds.has(variant._id)
  )
  if (ungrouped.length) {
    groups.push({
      id: 'ungrouped',
      name: groups.length ? 'Other styles' : 'Standard',
      variants: ungrouped,
    })
  }
  const group =
    groups.find((item) =>
      item.variants.some((variant) => variant._id === variantId)
    ) ?? groups[0]
  if (!group) return null

  return (
    <Flex justify='center' align='center' gap={6} width='100%' minW={0}>
      {groups.length > 1 && (
        <NativeSelectRoot
          variant='plain'
          size='sm'
          icon='▾'
          fitToContent
          width='fit-content'
          maxW='100%'
          minW={0}
        >
          <NativeSelectField
            id={`${id}-group`}
            aria-label='Font group'
            value={group.id}
            fitToContent
            maxW='100%'
            onChange={(event) => {
              const nextGroup = groups.find(
                (item) => item.id === event.currentTarget.value
              )
              const index = group.variants.findIndex(
                (variant) => variant._id === variantId
              )
              const next =
                nextGroup?.variants[index] ?? nextGroup?.variants[0]
              if (next) onChange(next._id)
            }}
          >
            {groups.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </NativeSelectField>
        </NativeSelectRoot>
      )}
      <NativeSelectRoot
        variant='plain'
        size='sm'
        icon='▾'
        fitToContent
        width='fit-content'
        maxW='100%'
        minW={0}
      >
        <NativeSelectField
          id={`${id}-style`}
          aria-label='Font style'
          value={variantId}
          fitToContent
          maxW='100%'
          onChange={(event) => onChange(event.currentTarget.value)}
        >
          {group.variants.map((variant) => (
            <option key={variant._id} value={variant._id}>
              {variant.optionName}
            </option>
          ))}
        </NativeSelectField>
      </NativeSelectRoot>
    </Flex>
  )
}
