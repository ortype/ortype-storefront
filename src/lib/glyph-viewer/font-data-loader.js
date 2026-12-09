import {
  FontDataError,
  requireFontData,
  validateDescriptor,
  validateFontPayload,
} from './font-data-contract.js'

export { FontDataError }

export function fontDataUrl({ apiOrigin, source, kind = 'glyphs' }) {
  const descriptor = validateDescriptor(source, kind)
  let origin
  try {
    origin = new URL(apiOrigin)
  } catch {
    throw new FontDataError(
      'invalid-origin',
      'An explicit API origin is required'
    )
  }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(
    origin.hostname
  )
  requireFontData(
    (origin.protocol === 'https:' ||
      (loopback && origin.protocol === 'http:')) &&
      !origin.username &&
      !origin.password &&
      !origin.search &&
      !origin.hash &&
      origin.pathname === '/',
    'API origin must be HTTPS (HTTP allowed only on loopback)',
    'invalid-origin'
  )
  return new URL(descriptor.path, origin.origin).href
}

export async function loadFontData({
  apiOrigin,
  source,
  kind = 'glyphs',
  signal,
  fetchImpl = globalThis.fetch,
  cryptoImpl = globalThis.crypto,
}) {
  const url = fontDataUrl({ apiOrigin, source, kind })
  const descriptor = validateDescriptor(source, kind)
  requireFontData(
    typeof fetchImpl === 'function',
    'Fetch API is unavailable',
    'unsupported-runtime'
  )
  requireFontData(
    cryptoImpl?.subtle,
    'Web Crypto is unavailable',
    'unsupported-runtime'
  )
  signal?.throwIfAborted()
  let response
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      credentials: 'omit',
      redirect: 'error',
      signal,
    })
  } catch (error) {
    signal?.throwIfAborted()
    throw new FontDataError(
      'network',
      `Font data request failed: ${error.message}`
    )
  }
  if (!response.ok) {
    await response.body?.cancel()
    throw new FontDataError(
      response.status === 404 ? 'not-found' : 'http',
      `Font data request returned HTTP ${response.status}`
    )
  }
  if (
    response.headers
      .get('content-type')
      ?.split(';')[0]
      .trim()
      .toLowerCase() !== 'application/json'
  ) {
    await response.body?.cancel()
    throw new FontDataError('invalid-content-type', 'Expected JSON font data')
  }
  const declaredLength = response.headers.get('content-length')
  if (declaredLength && Number(declaredLength) > descriptor.byteLength) {
    await response.body?.cancel()
    throw new FontDataError(
      'size-mismatch',
      'Font data exceeds expected byte length'
    )
  }
  requireFontData(
    response.body?.getReader,
    'Readable response body is required',
    'unsupported-runtime'
  )
  const reader = response.body.getReader()
  const bytes = new Uint8Array(descriptor.byteLength)
  let length = 0
  try {
    while (true) {
      signal?.throwIfAborted()
      const { done, value } = await reader.read()
      if (done) break
      requireFontData(
        length + value.byteLength <= bytes.length,
        'Font data exceeds expected byte length',
        'size-mismatch'
      )
      bytes.set(value, length)
      length += value.byteLength
    }
  } catch (error) {
    await reader.cancel().catch(() => {})
    signal?.throwIfAborted()
    if (error instanceof FontDataError) throw error
    throw new FontDataError(
      'network',
      `Font data stream failed: ${error.message}`
    )
  } finally {
    reader.releaseLock()
  }
  requireFontData(
    length === descriptor.byteLength,
    'Font data byte length mismatch',
    'size-mismatch'
  )
  signal?.throwIfAborted()
  const digest = new Uint8Array(
    await cryptoImpl.subtle.digest('SHA-256', bytes)
  )
  const sha256 = Array.from(digest, (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('')
  requireFontData(
    sha256 === descriptor.sha256,
    'Font data SHA-256 mismatch',
    'digest-mismatch'
  )
  signal?.throwIfAborted()
  let payload
  try {
    payload = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    )
  } catch {
    throw new FontDataError('invalid-json', 'Invalid UTF-8 JSON font data')
  }
  return validateFontPayload(payload, source, kind)
}

export const loadFontGlyphData = (options) =>
  loadFontData({ ...options, kind: 'glyphs' })

export const loadFontInputHints = (options) =>
  loadFontData({ ...options, kind: 'inputs' })
