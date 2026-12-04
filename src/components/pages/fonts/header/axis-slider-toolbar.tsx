'use client'

import {
  ToolbarPresence,
  useFloatingToolbarStyles,
} from '@/components/ui/floating-toolbar'
import { sliderSlotRecipe } from '@/theme/slot-recipes/slider'
import { Box, Flex, Portal, Slider, useSlotRecipe } from '@chakra-ui/react'
import { AnimatePresence } from 'framer-motion'
import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { useFontAxisState } from '../use-font-axis-state'

type AxisState = ReturnType<typeof useFontAxisState>
type AxisSliderToolbarProps = Pick<
  AxisState,
  'sliderAxes' | 'setPosition' | 'reset'
> & {
  visible: boolean
  label: string
  onInteractionStart: () => void
  onValueChangeEnd: () => void
}

export default function AxisSliderToolbar({
  visible,
  label,
  sliderAxes,
  setPosition,
  onInteractionStart,
  onValueChangeEnd,
}: AxisSliderToolbarProps) {
  const styles = useFloatingToolbarStyles()
  // Resolve the recipe directly so its custom variant stays type-inferred
  // without modifying Chakra's dependency-owned generated types.
  const sliderStyles = useSlotRecipe({ recipe: sliderSlotRecipe })({
    variant: 'toolbar',
    size: 'sm',
    orientation: 'horizontal',
  })
  const id = useId()
  const { i18n } = useTranslation()
  const formatter = new Intl.NumberFormat(
    i18n.resolvedLanguage || i18n.language || 'en-GB',
    { maximumFractionDigits: 2 }
  )
  const [keyboardInset, setKeyboardInset] = useState(0)

  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const update = () =>
      setKeyboardInset(
        Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
      )
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    update()
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
    }
  }, [])

  return (
    <Portal>
      <Box
        css={styles.positioner}
        maxW='calc(100vw - 24px)'
        bottom={{ base: 'max(16px, env(safe-area-inset-bottom))', md: 8 }}
        style={
          keyboardInset > 0
            ? {
                bottom: `calc(${keyboardInset}px + max(16px, env(safe-area-inset-bottom)))`,
              }
            : undefined
        }
      >
        <AnimatePresence mode='wait'>
          {visible && sliderAxes.length > 0 && (
            <ToolbarPresence key='axis-slider-toolbar'>
              <Flex
                css={styles.root}
                maxW='calc(100vw - 24px)'
                flexWrap='wrap'
                justify='center'
                role='group'
                aria-label={`${label} font axes`}
                data-font-axis-toolbar=''
              >
                {sliderAxes.map((axis) => (
                  <Slider.Root
                    key={axis.tag}
                    id={`${id}-${axis.tag}`}
                    unstyled
                    css={sliderStyles.root}
                    flexDirection='row'
                    alignItems='center'
                    gap={1}
                    px={6}
                    min={0}
                    max={1}
                    step={0.0001}
                    value={[axis.position]}
                    onPointerDownCapture={onInteractionStart}
                    onKeyDownCapture={onInteractionStart}
                    onValueChange={({ value }) => {
                      onInteractionStart()
                      setPosition(axis.tag, value[0])
                    }}
                    onValueChangeEnd={onValueChangeEnd}
                    aria-label={[`${axis.label} (${axis.tag})`]}
                    getAriaValueText={() =>
                      `${axis.label}: ${formatter.format(axis.value)}`
                    }
                    thumbAlignment='contain'
                    thumbSize={{ width: 16, height: 16 }}
                  >
                    <Slider.Label css={sliderStyles.label}>
                      {axis.label}
                    </Slider.Label>
                    <Slider.ValueText css={sliderStyles.valueText}>
                      {formatter.format(axis.value)}
                    </Slider.ValueText>
                    <Slider.Control
                      css={sliderStyles.control}
                      width={{ base: '80px', md: '100px' }}
                      minW={0}
                    >
                      <Slider.Track css={sliderStyles.track}>
                        <Slider.Range css={sliderStyles.range} />
                      </Slider.Track>
                      <Slider.Thumb index={0} css={sliderStyles.thumb}>
                        <Slider.HiddenInput />
                      </Slider.Thumb>
                    </Slider.Control>
                  </Slider.Root>
                ))}
                {/*<chakra.button
                  type='button'
                  css={styles.trigger}
                  onClick={() => reset('variant')}
                  aria-label='Reset font axes to variant presets'
                >
                  Reset
                </chakra.button>*/}
              </Flex>
            </ToolbarPresence>
          )}
        </AnimatePresence>
      </Box>
    </Portal>
  )
}
