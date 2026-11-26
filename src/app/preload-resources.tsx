import type { Webfont } from '@/sanity/lib/webfonts'
import { cssString } from '@/sanity/utils/font-files'
import ReactDOM from 'react-dom'

function presetCss(webfont: Webfont) {
  const { style } = webfont
  return `.${webfont.classId} {
    font-family: ${cssString(webfont.family)};
    font-weight: ${style.fontWeight};
    font-stretch: ${style.fontStretch};
    font-style: ${style.fontStyle};
    font-variation-settings: ${style.fontVariationSettings};
    font-synthesis: ${style.fontSynthesis};
    font-optical-sizing: ${style.fontOpticalSizing ?? 'auto'};
  }`
}

export async function PreloadResources({
  webfonts,
}: {
  webfonts: Webfont[]
}) {
  const issues = webfonts.filter((font) => font.diagnostics.length)
  if (process.env.NODE_ENV !== 'production' && issues.length) {
    console.warn('[webfonts] Source/axis diagnostics', {
      count: issues.length,
      examples: issues
        .slice(0, 5)
        .map(({ classId, diagnostics }) => ({ classId, diagnostics })),
    })
  }
  const faces = new Map<string, string>()
  const preloaded = new Set<string>()
  const presets: string[] = []
  for (const webfont of webfonts) {
    const first = webfont.files[0]
    if (!first) continue
    if (!preloaded.has(first.url)) {
      preloaded.add(first.url)
      ReactDOM.preload(first.url, {
        as: 'font',
        type: first.mime,
        crossOrigin: 'anonymous',
      })
    }
    const src = webfont.files
      .map(
        (file) =>
          `url(${cssString(file.url)}) format(${cssString(file.format)})`
      )
      .join(', ')
    for (const style of webfont.ranges.styles) {
      const rule = `@font-face {
        font-display: block;
        font-family: ${cssString(webfont.family)};
        src: ${src};
        font-weight: ${webfont.ranges.weight};
        font-stretch: ${webfont.ranges.stretch};
        font-style: ${style};
      }`
      faces.set(rule, rule)
    }
    presets.push(presetCss(webfont))
  }
  const css = [...faces.values(), ...presets].join('\n')
  return css ? <style>{css}</style> : null
}
