import bcrypt from 'bcryptjs'

export const passwordRule = 'Use at least 8 characters and at most 72 UTF-8 bytes.'
export const validPassword = (value: unknown): value is string =>
  typeof value === 'string' && [...value].length >= 8 && !bcrypt.truncates(value)
