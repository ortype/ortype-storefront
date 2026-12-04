import {
  aliases,
  blocks,
  categories,
  ignorables,
  names,
  unicodeProvenance,
  whitespace,
} from './unicode-data.js'
import { isUnicodeScalar } from './font-data-contract.js'

export { isUnicodeScalar, unicodeProvenance }

function findRange(ranges, cp) {
  let low = 0
  let high = ranges.length - 1
  while (low <= high) {
    const middle = (low + high) >>> 1
    const row = ranges[middle]
    if (cp < row[0]) high = middle - 1
    else if (cp > row[1]) low = middle + 1
    else return row
  }
  return null
}

const aliasIndex = new Map()
for (const [cp, , name, type] of aliases) {
  if (!aliasIndex.has(cp)) aliasIndex.set(cp, [])
  aliasIndex.get(cp).push({ name, type })
}

export function unicodeMetadata(codePoint) {
  if (!isUnicodeScalar(codePoint))
    throw new RangeError('Expected a Unicode scalar value')
  const hex = codePoint.toString(16).toUpperCase().padStart(4, '0')
  const name = findRange(names, codePoint)?.[2] ?? null
  const block = findRange(blocks, codePoint)
  const generalCategory = findRange(categories, codePoint)?.[2] ?? 'Cn'
  const characterAliases = (aliasIndex.get(codePoint) ?? []).map((item) => ({
    ...item,
  }))
  const isControl = generalCategory === 'Cc'
  const isMark = generalCategory.startsWith('M')
  const isWhitespace = Boolean(findRange(whitespace, codePoint))
  const isDefaultIgnorable = Boolean(findRange(ignorables, codePoint))
  const isPrivateUse = generalCategory === 'Co'
  const isUnassigned = generalCategory === 'Cn'
  const kind =
    isControl || generalCategory === 'Cf' || isDefaultIgnorable
      ? 'control-or-format'
      : isWhitespace
      ? 'space'
      : isMark
      ? 'mark'
      : isPrivateUse
      ? 'private-use'
      : isUnassigned
      ? 'unassigned'
      : 'text'
  const unicodeName = name?.replace('*', hex) ?? null
  return {
    codePoint,
    hex,
    character: String.fromCodePoint(codePoint),
    unicodeName,
    aliases: characterAliases,
    displayName:
      unicodeName ??
      characterAliases.find((alias) => alias.type === 'control')?.name ??
      `${
        isPrivateUse ? 'Private-use' : isControl ? 'Control' : 'Unnamed'
      } U+${hex}`,
    block: block?.[2] ?? 'No Block',
    blockRange: block ? { start: block[0], end: block[1] } : null,
    generalCategory,
    presentation: {
      kind,
      isControl,
      isMark,
      isWhitespace,
      isDefaultIgnorable,
      isPrivateUse,
      isUnassigned,
      renderText: !['control-or-format', 'unassigned'].includes(kind),
      decorativePrefix: kind === 'mark' ? '\u25cc' : null,
      placeholder:
        kind === 'space' ||
        kind === 'control-or-format' ||
        kind === 'unassigned'
          ? `U+${hex}`
          : null,
    },
  }
}
