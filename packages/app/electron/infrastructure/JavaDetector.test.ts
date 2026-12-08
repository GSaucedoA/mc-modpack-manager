import { describe, it, expect } from 'vitest'
import { JavaDetector } from './JavaDetector'

describe('JavaDetector', () => {
  const detector = new JavaDetector()

  it('should parse legacy version 1.8.0', () => {
    const output = 'java version "1.8.0_291"\nJava(TM) SE Runtime Environment'
    const result = (detector as unknown as { parseVersionString(o: string): { version: number | null; valid: boolean } }).parseVersionString(output)
    expect(result.version).toBe(8)
    expect(result.valid).toBe(true)
  })

  it('should parse modern version 17.0.8', () => {
    const output = 'openjdk version "17.0.8" 2023-07-18\nOpenJDK Runtime Environment'
    const result = (detector as unknown as { parseVersionString(o: string): { version: number | null; valid: boolean } }).parseVersionString(output)
    expect(result.version).toBe(17)
    expect(result.valid).toBe(true)
  })

  it('should parse modern version 21', () => {
    const output = 'openjdk version "21" 2023-09-19\nOpenJDK Runtime Environment'
    const result = (detector as unknown as { parseVersionString(o: string): { version: number | null; valid: boolean } }).parseVersionString(output)
    expect(result.version).toBe(21)
    expect(result.valid).toBe(true)
  })

  it('should return invalid if version not found', () => {
    const output = 'some random error output'
    const result = (detector as unknown as { parseVersionString(o: string): { version: number | null; valid: boolean } }).parseVersionString(output)
    expect(result.valid).toBe(false)
    expect(result.version).toBeNull()
  })
})
