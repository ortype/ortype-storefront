import { defineQuery } from 'next-sanity'

// src/sanity/lib/queries.ts — instead of hand-declaring the 4 interfaces
import type { UiLabelsQueryResult } from '@/types'

export type UiLabels = NonNullable<UiLabelsQueryResult>
export type BuyLabels = NonNullable<UiLabels['buyPage']>
export type CartLabels = NonNullable<UiLabels['cartPage']>
export type LabelWithInfo = NonNullable<BuyLabels['licenseOwner']>

const imageFields = `
  _type,
  hotspot,
  crop,
  asset,
  "aspectRatio": asset->metadata.dimensions.aspectRatio,
  "blurDataUrl": asset->metadata.lqip    
`

const postFields = `
  _id,
  title,
  "slug": slug.current,
  postType,
  "category": category->{
    _id,
    title,
    "slug": slug.current
  },
  fonts[]{
    "font": font->{
      _id,
      name,
      shortName,
      "slug": slug.current
    }
  },
  date,
  coverImage { 
    ...,
    ${imageFields} 
  },
  "gallery": gallery[] {
    ...,
    ${imageFields}
  },
  excerpt,
  content
`

export const PAGES_SLUGS_QUERY = defineQuery(`
*[_type == "page" && defined(slug.current)] {
    "slug": slug.current
}
`)

// Fetch history only after a book is chosen; the reference browser continues
// loading just snapshots[0] so its payload does not grow with every saved edit.
export const bookSnapshotsQuery = defineQuery(`{
  "book": *[_type == "book" && _id == $bookId && fontId == $fontId][0] {
    _id,
    variantId,
    snapshots[]{_key, createdAt, spread}
  },
  "font": *[_type == "font" && _id == $fontId][0] {
    shortName,
    metafields[]{key, value},
    defaultVariant->{_id},
    variants[]->{_id, optionName}
  }
}`)

export const PAGES_QUERY = defineQuery(`
*[_type == 'page' && slug.current == $page][0]{
    _id,
    title,
    "slug": slug.current,
    blockContent,
    "modules": modules[]{
        ...,
    }
}
`)

export const settingsQuery = defineQuery(`*[_type == "settings"][0]`)

export const postsQuery = defineQuery(`
*[_type == "post" && postType == "archive"] | order(date desc, _updatedAt desc) {
  ${postFields}
}`)

export const postSlugs = defineQuery(
  `*[_type == "post" && defined(slug.current)]{"slug": slug.current}`
)

export const postAndMoreStoriesQuery = defineQuery(`{
  "post": *[_type == "post" && slug.current == $slug] | order(_updatedAt desc) [0] {
    content,
    ${postFields}
  },
  "morePosts": *[_type == "post" && slug.current != $slug] | order(date desc, _updatedAt desc) [0...2] {
    content,
    ${postFields}
  }
}`)

// The Studio picker will use this only to resolve a reference.
// It reads the catalog from the font document’s existing sources[]
export const fontFeatureVariantQuery = defineQuery(`
*[_type == "fontVariant" && _id == $variantId][0] {
  _id,
  parentUid,
  sourceKey
}
`)

// @TODO: move type/interface exports from queries.ts to /types
export interface Author {
  name?: string
  picture?: any
}

export interface Post {
  _id: string
  title?: string
  coverImage?: any
  date?: string
  excerpt?: string
  author?: Author
  slug?: string
  content?: any
  category: {
    _id: string
    title: string
    slug: string
  }
  fonts: {
    font: {
      _id: string
      name: string
      shortName: string
      slug: string
    }
  }[]
}

export interface CompanySize {
  value: string
  label: string
  modifier: number
}

export interface MediaType {
  _key: string
  value: number
  label: string
}

export interface Settings {
  title?: string
  description?: any[]
  ogImage?: {
    title?: string
  }
  sizes?: CompanySize[]
  media?: MediaType[]
  buyPage?: BuyLabels
  cartPage?: CartLabels
}

export const licenseMetricsQuery = defineQuery(`
*[_type == "settings"][0]{
  "sizes": sizes[]{value, label, modifier},
  "media": media[]{_key, value, label}
}
`)

export interface LicenseMetrics {
  sizes: CompanySize[]
  media: MediaType[]
}

export const uiLabelsQuery = defineQuery(`
*[_type == "settings"][0]{
  buyPage,
  cartPage
}
`)

// Descriptors are metadata, not proof that a remote file is currently reachable.
const inspectionCurrent = `
  missing != true &&
  defined(sync.fingerprint) &&
  inspection.sourceFingerprint == sync.fingerprint &&
  inspection.extractorSchemaVersion == 3 &&
  inspection.extractorSerializerVersion == 1 &&
  inspection.parserVersion == "2.0.0" &&
  inspection.projectionVersion == 1 &&
  inspection.profile == "glyphs-and-direct-input-hints-v1" &&
  inspection.measurementScope == "default-instance" &&
  inspection.glyphData.schemaVersion == 1 &&
  inspection.inputHints.schemaVersion == 1 &&
  inspection.glyphData.byteLength > 0 &&
  inspection.inputHints.byteLength > 0 &&
  length(inspection.glyphData.sha256) == 64 &&
  length(inspection.inputHints.sha256) == 64 &&
  inspection.glyphData.path == "/font-data/" + _key + "/glyphs-" + inspection.glyphData.sha256 + ".json" &&
  inspection.inputHints.path == "/font-data/" + _key + "/inputs-" + inspection.inputHints.sha256 + ".json"
`
const inspectionStatus = `
  select(
    missing == true || !defined(inspection) => "unavailable",
    defined(inspection.sourceFingerprint) && inspection.sourceFingerprint != sync.fingerprint => "stale",
    (${inspectionCurrent}) => "current",
    "unsupported-or-incomplete"
  )
`
const inspectionDescriptorFields = `path, sha256, schemaVersion, byteLength`

export const fontSourceInspectionQuery = defineQuery(`
*[_type == "font" && _id == $fontId && !(_id in path("drafts.**"))][0] {
  _id, uid,
  "source": select(count(sources[_key == $sourceKey]) == 1 => sources[_key == $sourceKey][0] {
    _key,
    "status": ${inspectionStatus},
    "inspection": select((${inspectionCurrent}) => inspection {
      sourceFingerprint, parserVersion, extractorSchemaVersion,
      extractorSerializerVersion, projectionVersion, profile, measurementScope,
      inventory, metrics, measurementSemantics, capabilities,
      defaultCoordinates[]{tag, value},
      glyphData{${inspectionDescriptorFields}},
      inputHints{${inspectionDescriptorFields}}
    })
  })
}`)

export const fontSourceFeatureCatalogQuery = defineQuery(`
*[_type == "font" && _id == $fontId && !(_id in path("drafts.**"))][0] {
  _id, uid,
  "source": select(count(sources[_key == $sourceKey]) == 1 => sources[_key == $sourceKey][0] {
    _key,
    "status": ${inspectionStatus},
    "catalog": select((${inspectionCurrent}) => inspection {
      sourceFingerprint, projectionVersion, profile,
      features[]{_key, tag, fontLabel, labelStatus, tables},
      inputHints{${inspectionDescriptorFields}}
    })
  })
}`)

// Small discovery metadata only; detailed extraction has dedicated queries.
const fontSourceFields = `
  _key,
  sourcePath,
  label,
  isVariable,
  missing,
  version,
  files{original, woff, woff2},
  variationAxes[]{_key, tag, name, min, default, max},
  metafields[]{key, value},
  features[]{tag, name, css},
  languages[]{html, name, ot},
  sync{fingerprint, serializerVersion, fileModifiedAt, syncedAt},
  inspection {sourceFingerprint, parserVersion, extractorSchemaVersion, 
    extractorSerializerVersion, projectionVersion, profile, measurementScope, 
    inventory, metrics, measurementSemantics, capabilities, 
    defaultCoordinates[]{tag,value}, 
    glyphData{path,sha256,schemaVersion,byteLength},
    features[]{_key, tag, fontLabel, labelStatus, tables}
  }
`

const fontFields = `
  _id,
  _type,
  name,
  shortName,
  isVisible,
  "slug": slug.current,
  variants[]->{name, optionName, _id, sourceKey},
  uid,
  version,
  sources[]{${fontSourceFields}},
  metafields[]{key, value},
  defaultVariant->{_id, optionName, parentUid, sourceKey, metafields[]{key, value}},
  modules[]{
    ...,
    _type in ["fontFeatures", "module.fontFeatures"] => {
      "resolvedVariant": defaultVariant->{
        _id,
        optionName,
        parentUid,
        sourceKey,
        metafields[]{key, value}
      }
    },  
    book->{variantId, snapshots},
    tester->{defaultVariant->{_id, optionName}, defaultText},
    body[]{
      ...,
      markDefs[]{
        ...,
        _type == "internalLink" => {
          "slug": @.reference->slug
        }
      }
    } 
  },
  modifiedAt,
  languages[]{html, name},
  styleGroups[]{
    _type,
    groupName,
    variants[]->{_id, optionName},
    italicVariants[]->{_id, optionName}
  },
`

const fontVariantFields = `
  _id,
  _type,
  name,
  optionName,
  "slug": slug.current,
  uid,
  parentUid,
  sourceKey,
  version,
  metafields[]{key, value}
`

// The chooser needs one representative spread, not every historical snapshot.
// Stored references still point to the book document, never to a copied layout.
export const bookReferenceOptionsQuery = defineQuery(`{
  "books": *[_type == "book" && fontId == $fontId] | order(name asc) {
    _id,
    name,
    variantId,
    "snapshot": snapshots[0]{spread, createdAt}
  },
  "font": *[_type == "font" && _id == $fontId][0] {
    shortName,
    metafields[]{key, value},
    defaultVariant->{_id},
    variants[]->{_id, optionName}
  }
}`)

// Preview rows share this small font payload through SWR rather than fetching
// metrics once per historical snapshot or importing the storefront providers.
export const bookPreviewFontQuery = defineQuery(`
*[_type == "font" && _id == $fontId][0] {
  shortName,
  metafields[]{key, value},
  defaultVariant->{_id},
  variants[]->{_id, optionName}
}`)

export const bookModulePreviewQuery = defineQuery(`
*[_type == "book" && _id == $bookId][0] {
  "snapshot": select(
    $snapshotKey != "" => snapshots[_key == $snapshotKey][0]{spread},
    snapshots[0]{spread}
  )
}`)

export const fontSlugsQuery = defineQuery(`
*[_type == "font" && defined(slug.current)][].slug.current
`)

// Every font's uid in site order (the `orderRank` the font grid uses). The cart
// sorts its fonts by this so their order is stable (see `sortByFontOrder`).
export const fontUidsQuery = defineQuery(`
*[_type == "font" && defined(uid)] | order(orderRank) { uid }
`)

export const categoryFiters = defineQuery(`
*[_type == 'category' && count(*[_type == 'post' && references(^._id)]) > 0] | order(count(*[_type == 'post' && references(^._id)]) desc) {
    _id,
    title,
    "slug": slug.current,
    "postCount": count(*[_type == 'post' && references(^._id)])
  }
`)

// Shared by `homePageQuery` and `visibleFontsQuery` (font grid + nav + font preload), trimmed
// to only the fields those components actually consume. Do not reuse
// `fontFields` here - that fragment is for the font detail page and pulls in
// `uid`, `version`, `metafields`, `modules`, `modifiedAt`, `languages`, none
// of which the visible-font list needs.
const visibleFontFields = `
  _id,
  _type,
  "slug": slug.current,
  shortName,
  defaultVariant->{_id},
  metafields[]{key, value},
`

export const homePageQuery = defineQuery(`
{
  "fonts": *[_type == "font" && isVisible == true]|order(orderRank) {
    ${visibleFontFields}
    badge {
      label,
      endDate
    },
    variants[]->{_id, optionName},
    styleGroups[]{
      _type,
      groupName,
      variants[]->{_id, optionName},
      italicVariants[]->{_id, optionName}
    },
  }
}
`)

export const visibleFontsQuery = defineQuery(`
*[_type == "font" && isVisible == true]|order(orderRank) {
  ${visibleFontFields}
}`)

export const buyFontsQuery = defineQuery(`{
  "font": *[_type == "font" && slug.current == $slug && isVisible == true] | order(orderRank) [0] {
    _id,
    _type,
    uid,
    name,
    shortName,
    "slug": slug.current,
    variants[]->{name, optionName, _id, parentUid},
    defaultVariant->{_id, optionName},
    styleGroups[]{
      _type,
      groupName,
      variants[]->{_id, optionName, parentUid},
      italicVariants[]->{_id, optionName, parentUid}
    }    
  },
  "moreFonts": *[_type == "font" && slug.current != $slug && isVisible == true] | order(orderRank) {
      defaultVariant->{_id, optionName},
      "slug": slug.current,
      name,
      shortName
  }  
}`)

// Fonts referenced by a cart share link (`/cart/clone/[token]`). Only what's
// needed to rebuild style entries + group resolutions.
export const cloneFontsQuery = defineQuery(`
*[_type == "font" && uid in $uids && isVisible == true] {
  _id,
  uid,
  name,
  shortName,
  variants[]->{_id, optionName},
  defaultVariant->{_id},
  styleGroups[]{
    groupName,
    variants[]->{_id, optionName},
    italicVariants[]->{_id, optionName}
  }
}`)

// used in `getAllFonts` @TODO: consider removing if not really needed
export const fontsQuery = defineQuery(`
*[_type == "font"] | order(orderRank) {
  ${fontFields}
}`)

export const fontVariantsQuery = defineQuery(`
*[_type == "fontVariant"] {
  ${fontVariantFields}
}`)

// Keep source files/ranges once per family, not repeated for every preset.
export const webfontsQuery = defineQuery(`{
  "variants": *[_type == "fontVariant" && count(*[references(^._id)]) > 0] {
    ${fontVariantFields}
  },
  "fonts": *[_type == "font"] {
    uid,
    sources[]{
      _key, missing, isVariable,
      files{original, woff, woff2},
      variationAxes[]{tag, min, default, max}
    }
  }
}`)

export const fontAndMoreFontsQuery = defineQuery(`{
  "font": *[_type == "font" && slug.current == $slug && isVisible == true] | order(orderRank) [0] {
    ${fontFields}
  },
  "moreFonts": *[_type == "font" && slug.current != $slug && isVisible == true] | order(orderRank) [0...2] {
    ${fontFields}
  }
}`)

export const fontQuery = defineQuery(`{
  "font": *[_type == "font" && slug.current == $slug && isVisible == true] | order(orderRank) [0] {
    _id,
    _type,
    name,
    shortName,
    isVisible,
    "slug": slug.current,
    variants[]->{
      _id,
      name,
      optionName,
      parentUid,
      sourceKey,
      metafields[]{key, value}
    },
    uid,
    version,
    sources[]{${fontSourceFields}},
    metafields[]{key, value},
    defaultVariant->{_id, optionName, parentUid, sourceKey, metafields[]{key, value}},
    title,
    headerTitle,
    headerVideo,
    specimens[]{
      _key,
      _type,
      config,
      book->{_id, variantId, snapshots}
    },
    modules[]{
      ..., 
      _type in ["fontFeatures", "module.fontFeatures"] => {
        "resolvedVariant": defaultVariant->{
          _id,
          optionName,
          parentUid,
          sourceKey,
          metafields[]{key, value}
        }
      },  
      _type == "content" => {
        body[]{
          ...,
          markDefs[]{
            ...,
            _type == "internalLink" => {
              "slug": @.reference->slug
            }
          }
        }         
      },
      _type in ["book", "module.book"] => {
        book->{variantId, snapshots},
      },
      _type in ["tester", "module.tester"] => {
        defaultText,
        initialPreset,
        enableLongText,
        defaultVariant,
      }
    },
    modifiedAt,
    languages[]{html, name},
    styleGroups[]{
      _type,
      groupName,
      variants[]->{_id, optionName},
      italicVariants[]->{_id, optionName}
    },
  }
}`)
