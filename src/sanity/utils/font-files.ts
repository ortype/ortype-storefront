const formats = {
  woff2: { format: 'woff2', mime: 'font/woff2' },
  woff: { format: 'woff', mime: 'font/woff' },
  ttf: { format: 'truetype', mime: 'font/ttf' },
  otf: { format: 'opentype', mime: 'font/otf' },
} as const

export function publicFontUrl(file: string) {
  return file.startsWith('public/')
    ? `${(process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, '')}${file.slice(6)}`
    : file
}

export function fontFiles(...paths: (string | null | undefined)[]) {
  return [
    ...new Set(paths.filter((file): file is string => Boolean(file))),
  ].flatMap((file) => {
    const extension = file.split(/[?#]/)[0].split('.').pop()?.toLowerCase()
    if (!extension || !Object.hasOwn(formats, extension)) return []
    return [
      {
        url: publicFontUrl(file),
        ...formats[extension as keyof typeof formats],
      },
    ]
  })
}

export function fontClassId(id: string) {
  return id.replace(/[^a-zA-Z0-9_-]/g, '-')
}

export function sourceFontFamily(parentUid: string, sourceKey: string) {
  return `vf-${fontClassId(parentUid)}-${fontClassId(sourceKey)}`
}

// Values are embedded in a <style> element as CSS strings, not HTML.
export function cssString(value: string) {
  return JSON.stringify(value).replace(/</g, '\\3c ')
}
