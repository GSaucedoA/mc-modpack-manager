import { describe, it, expect } from 'vitest'
import { isValidSha256, hashesMatch } from './hash'

describe('isValidSha256', () => {
  it('retorna true para un hash SHA256 válido', () => {
    expect(isValidSha256('a'.repeat(64))).toBe(true)
    expect(isValidSha256('0f1e2d3c4b5a6978' + '0f1e2d3c4b5a6978'.repeat(3))).toBe(true)
  })

  it('retorna false para strings inválidos', () => {
    expect(isValidSha256('abc')).toBe(false)
    expect(isValidSha256('Z'.repeat(64))).toBe(false)
    expect(isValidSha256('a'.repeat(63))).toBe(false)
    expect(isValidSha256('a'.repeat(65))).toBe(false)
  })
})

describe('hashesMatch', () => {
  it('retorna true para hashes iguales independientemente del case', () => {
    expect(hashesMatch('a'.repeat(64), 'A'.repeat(64))).toBe(true)
  })

  it('retorna false para hashes distintos', () => {
    expect(hashesMatch('a'.repeat(64), 'b'.repeat(64))).toBe(false)
  })
})
