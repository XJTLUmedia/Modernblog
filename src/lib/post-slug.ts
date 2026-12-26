// Use the same canonical slug for creation, editing and lookup, including non-Latin titles.
export const postSlug = (text: string) =>
  text.normalize('NFC').trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}_-]+/gu, '-').replace(/^-+|-+$/g, '')
