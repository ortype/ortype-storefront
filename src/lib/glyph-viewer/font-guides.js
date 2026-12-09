export function createFontGuides(metrics = {}) {
  metrics ??= {}
  const finite = (value) => (Number.isFinite(value) ? value : null)
  const typoValid =
    Number.isFinite(metrics.typoAscender) &&
    Number.isFinite(metrics.typoDescender) &&
    metrics.typoAscender > metrics.typoDescender
  const hheaValid =
    Number.isFinite(metrics.ascender) &&
    Number.isFinite(metrics.descender) &&
    metrics.ascender > metrics.descender
  const basis = typoValid
    ? 'os/2-typo'
    : hheaValid
      ? 'hhea-fallback'
      : 'unavailable'
  const ascender = typoValid
    ? metrics.typoAscender
    : hheaValid
      ? metrics.ascender
      : null
  const descender = typoValid
    ? metrics.typoDescender
    : hheaValid
      ? metrics.descender
      : null
  return {
    unitsPerEm: finite(metrics.unitsPerEm),
    basis,
    fallbackReason: typoValid ? null : 'missing-or-invalid-typo-span',
    ascender: {
      value: ascender,
      label: typoValid ? 'Typo Ascender' : 'hhea Ascender',
      provenance: basis,
    },
    descender: {
      value: descender,
      label: typoValid ? 'Typo Descender' : 'hhea Descender',
      provenance: basis,
    },
    baseline: { value: 0, label: 'Baseline', provenance: 'font-origin' },
    capHeight: {
      value: finite(metrics.capHeight),
      label: 'Cap Height',
      provenance: 'os/2',
    },
    xHeight: {
      value: finite(metrics.xHeight),
      label: 'x-Height',
      provenance: 'os/2',
    },
  }
}
