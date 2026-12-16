'use client'

import FontFeaturesModule from '@/components/modules/font-features'
import GlyphViewerModule from '@/components/modules/glyph-viewer'
import TesterModule from '@/components/modules/Tester'
import { useMemo } from 'react'
import { SpreadStateProvider } from './contexts/spreadStateContext'
import type {
  FontFeaturesModuleValue,
  FontModule,
  FontSection,
  GlyphViewerModuleValue,
  TesterModuleValue,
} from './font-sections'
import LegacyModulesContainer from './legacy-modules-container'

function isTester(entry: FontModule): entry is TesterModuleValue {
  return entry._type === 'tester' || entry._type === 'module.tester'
}

function isGlyphViewer(entry: FontModule): entry is GlyphViewerModuleValue {
  return entry._type === 'glyphViewer' || entry._type === 'module.glyphViewer'
}

function isFontFeatures(entry: FontModule): entry is FontFeaturesModuleValue {
  return (
    entry._type === 'fontFeatures' || entry._type === 'module.fontFeatures'
  )
}

export default function FontModulesLayout({
  modules,
  sections,
  isDraftMode,
}: {
  modules: FontModule[]
  sections: FontSection[]
  isDraftMode: boolean
}) {
  const runs = useMemo(() => {
    const result: Array<
      | { kind: 'tester'; module: TesterModuleValue; key: string }
      | { kind: 'glyphViewer'; module: GlyphViewerModuleValue; key: string }
      | { kind: 'fontFeatures'; module: FontFeaturesModuleValue; key: string }
      | { kind: 'legacy'; modules: FontModule[]; key: string }
    > = []
    for (const entry of modules) {
      if (isTester(entry)) {
        result.push({ kind: 'tester', module: entry, key: entry._key })
      } else if (isFontFeatures(entry)) {
        result.push({ kind: 'fontFeatures', module: entry, key: entry._key })
      } else if (isGlyphViewer(entry)) {
        result.push({ kind: 'glyphViewer', module: entry, key: entry._key })
      } else {
        const previous = result[result.length - 1]
        if (previous?.kind === 'legacy') previous.modules.push(entry)
        else
          result.push({ kind: 'legacy', modules: [entry], key: entry._key })
      }
    }
    return result
  }, [modules])

  return (
    <SpreadStateProvider initialItems={modules}>
      {runs.map((run) =>
        run.kind === 'tester' ? (
          <TesterModule
            key={run.key}
            value={run.module}
            section={sections.find(
              (section) => section.targetKey === run.key
            )}
            isDraftMode={isDraftMode}
          />
        ) : run.kind === 'fontFeatures' ? (
          <FontFeaturesModule
            key={run.key}
            value={run.module}
            section={sections.find(
              (section) => section.targetKey === run.key
            )}
            isDraftMode={isDraftMode}
          />
        ) : run.kind === 'glyphViewer' ? (
          <GlyphViewerModule
            key={run.key}
            value={run.module}
            section={sections.find(
              (section) => section.targetKey === run.key
            )}
            isDraftMode={isDraftMode}
          />
        ) : (
          <LegacyModulesContainer
            key={run.key}
            modules={run.modules}
            sections={sections}
            isDraftMode={isDraftMode}
            sharedSpreadState
          />
        )
      )}
    </SpreadStateProvider>
  )
}
