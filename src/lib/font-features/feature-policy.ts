const stylisticSet = /^ss(?:0[1-9]|1[0-9]|20)$/
const characterVariant = /^cv(?:0[1-9]|[1-9][0-9])$/

/*
This is the initial supported control vocabulary—not a claim that 
every source implements these features. The picker also checks 
the actual source catalog.
Required shaping features such as rlig are intentionally absent. 
salt/cv parameters are authored explicitly; their numeric range 
does not establish which values produce meaningful alternates
*/

const supportedTags = new Set([
  'aalt',
  'salt',
  'case',
  'tnum',
  'pnum',
  'lnum',
  'onum',
  'sups',
  'subs',
  'liga',
  'clig',
  'dlig',
  'hlig',
])

export function isAuthorableFeature(tag: string) {
  return (
    stylisticSet.test(tag) ||
    characterVariant.test(tag) ||
    supportedTags.has(tag)
  )
}

export function isParameterizedFeature(tag: string) {
  return tag === 'aalt' || tag === 'salt' || characterVariant.test(tag)
}

export function isValidFeatureValue(tag: string, value: unknown) {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > 65535
  ) {
    return false
  }

  return isParameterizedFeature(tag) || value === 0 || value === 1
}
