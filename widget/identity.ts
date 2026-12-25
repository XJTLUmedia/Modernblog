import hash from '@emotion/hash'

// Compact, deterministic storage labels. Encode non-ASCII text before hashing.
// These labels are for change detection only, never authentication.
export const label = (value: string) =>
  hash(
    JSON.stringify(value).replace(
      /[^\x00-\x7f]/g,
      (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'),
    ),
  )
