export function glyphLayout({
  frameHeight,
  guides,
  measurements = null,
  x0 = 0,
} = {}) {
  const unavailable = (reason) => ({ status: 'unavailable', reason })
  const ascender = guides?.ascender?.value
  const descender = guides?.descender?.value
  const unitsPerEm = guides?.unitsPerEm
  if (
    ![frameHeight, ascender, descender, unitsPerEm, x0].every(
      Number.isFinite,
    ) ||
    frameHeight <= 0 ||
    unitsPerEm <= 0 ||
    ascender <= descender
  )
    return unavailable('invalid-or-missing-frame-metrics')
  const span = ascender - descender
  const scale = frameHeight / span
  const fontSize = unitsPerEm * scale
  if (
    ![span, scale, fontSize].every(Number.isFinite) ||
    scale <= 0 ||
    fontSize <= 0
  )
    return unavailable('unrepresentable-scale')
  const position = (metric) => {
    const px = Number.isFinite(metric) ? (ascender - metric) * scale : null
    return Number.isFinite(px) ? px : null
  }
  const vertical = {}
  for (const key of [
    'ascender',
    'descender',
    'baseline',
    'xHeight',
    'capHeight',
  ]) {
    const guide = guides[key]
    vertical[key] = {
      label: guide?.label ?? key,
      value: guide?.value ?? null,
      marginTop: position(guide?.value),
      provenance: guide?.provenance ?? null,
    }
  }
  if (vertical.baseline.marginTop === null)
    return unavailable('unrepresentable-baseline')
  const scaled = (value) => {
    const px = Number.isFinite(value) ? value * scale : null
    return Number.isFinite(px) ? px : null
  }
  const advanceWidthPx = scaled(measurements?.advanceWidth)
  const right = advanceWidthPx === null ? null : x0 + advanceWidthPx
  const horizontal = {
    origin: x0,
    advanceWidthPx,
    leftGuide: x0,
    rightGuide: Number.isFinite(right) ? right : null,
    centerLabelStyle:
      advanceWidthPx === null ? null : { width: advanceWidthPx },
    rightGuideStyle:
      advanceWidthPx === null ? null : { marginLeft: advanceWidthPx },
    leftSideBearingPx: scaled(measurements?.leftSideBearing),
    metricRightSideBearingPx: scaled(measurements?.metricRightSideBearing),
    inkLeftSpacePx: scaled(measurements?.inkLeftSpace),
    inkRightSpacePx: scaled(measurements?.inkRightSpace),
    inkWidthPx: scaled(measurements?.inkWidth),
  }
  return {
    status: 'available',
    scale,
    fontSize,
    lineHeight: frameHeight,
    baseline: vertical.baseline.marginTop,
    xHeight: vertical.xHeight.marginTop,
    capHeight: vertical.capHeight.marginTop,
    vertical,
    horizontal,
  }
}
