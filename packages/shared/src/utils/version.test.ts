import { describe, it, expect } from 'vitest'
import { compareVersions, isNewerVersion, satisfiesMinimumVersion } from './version'

describe('compareVersions', () => {
  it('retorna 0 para versiones iguales', () => {
    expect(compareVersions('1.0.0', '1.0.0')).toBe(0)
  })

  it('retorna 1 cuando a es mayor que b', () => {
    expect(compareVersions('1.1.0', '1.0.0')).toBe(1)
    expect(compareVersions('2.0.0', '1.9.9')).toBe(1)
  })

  it('retorna -1 cuando a es menor que b', () => {
    expect(compareVersions('1.0.0', '1.0.1')).toBe(-1)
    expect(compareVersions('0.9.9', '1.0.0')).toBe(-1)
  })

  it('maneja versiones con distinta cantidad de segmentos', () => {
    expect(compareVersions('1.0', '1.0.0')).toBe(0)
    expect(compareVersions('1.1', '1.0.5')).toBe(1)
  })
})

describe('isNewerVersion', () => {
  it('retorna true cuando candidate es más nuevo que current', () => {
    expect(isNewerVersion('1.2.0', '1.1.0')).toBe(true)
  })

  it('retorna false cuando candidate es igual o más viejo', () => {
    expect(isNewerVersion('1.0.0', '1.0.0')).toBe(false)
    expect(isNewerVersion('0.9.0', '1.0.0')).toBe(false)
  })
})

describe('satisfiesMinimumVersion', () => {
  it('retorna true cuando current cumple con el mínimo', () => {
    expect(satisfiesMinimumVersion('1.0.0', '1.0.0')).toBe(true)
    expect(satisfiesMinimumVersion('1.1.0', '1.0.0')).toBe(true)
  })

  it('retorna false cuando current está por debajo del mínimo', () => {
    expect(satisfiesMinimumVersion('0.9.0', '1.0.0')).toBe(false)
  })
})
