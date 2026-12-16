'use client'

import { useFloatingToolbarStyles } from '@/components/ui/floating-toolbar'
import type { createFeaturePanel } from '@/lib/font-features/feature-settings'
import {
  Box,
  chakra,
  Flex,
  VisuallyHidden,
  type SystemStyleObject,
} from '@chakra-ui/react'
import { useId } from 'react'

type Props = {
  label: string
  baselineLabel: string
  multiple: boolean
  recipes: ReturnType<typeof createFeaturePanel>['recipes']
  selected: readonly string[]
  onChange: (keys: string[]) => void
}

export default function FontFeaturesToolbar({
  label,
  baselineLabel,
  multiple,
  recipes,
  selected,
  onChange,
}: Props) {
  const styles = useFloatingToolbarStyles()
  const id = useId()

  const triggerStyles: SystemStyleObject = {
    ...styles.trigger,
    height: 'auto',
    minH: '33px',
    maxW: '100%',
    whiteSpace: 'normal',
    overflowWrap: 'anywhere',
    '& input:focus-visible + [data-focus-ring]': {
      outline: '2px solid white',
      outlineOffset: '2px',
    },
  }

  const options = [{ key: '', label: baselineLabel }, ...recipes]

  function select(key: string) {
    if (!key) {
      onChange([])
    } else if (!multiple) {
      onChange([key])
    } else {
      onChange(
        selected.includes(key)
          ? selected.filter((candidate) => candidate !== key)
          : [...selected, key]
      )
    }
  }

  return (
    <Flex justify='center' mt={4} minW={0}>
      <Flex
        css={styles.root}
        maxW='100%'
        flexWrap='wrap'
        justify='center'
        role={multiple ? 'group' : 'radiogroup'}
        aria-label={`${label} options`}
        data-font-features-toolbar=''
      >
        {options.map((option) => {
          const active = option.key
            ? selected.includes(option.key)
            : selected.length === 0

          const content = (
            <>
              {active && (
                <Box as='span' css={styles.indicator} aria-hidden='true' />
              )}
              <Box as='span' css={styles.label}>
                {option.label}
              </Box>
            </>
          )

          if (multiple) {
            return (
              <chakra.button
                key={option.key}
                type='button'
                css={triggerStyles}
                aria-pressed={option.key ? active : undefined}
                aria-label={
                  option.key ? undefined : `Reset to ${baselineLabel}`
                }
                onClick={() => select(option.key)}
              >
                {content}
              </chakra.button>
            )
          }

          return (
            <chakra.label key={option.key} css={triggerStyles}>
              <VisuallyHidden asChild>
                <input
                  type='radio'
                  name={id}
                  value={option.key}
                  checked={active}
                  onChange={() => select(option.key)}
                />
              </VisuallyHidden>
              <Box
                as='span'
                data-focus-ring=''
                position='absolute'
                inset={0}
                borderRadius='full'
                pointerEvents='none'
                aria-hidden='true'
              />
              {content}
            </chakra.label>
          )
        })}
      </Flex>
    </Flex>
  )
}
