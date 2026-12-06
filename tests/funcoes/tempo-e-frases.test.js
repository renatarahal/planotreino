import { describe, expect, it } from 'vitest'
import { formatarDuracao } from '../../src/lib/tempo'
import { FRASES, fraseDoDia } from '../../src/frases'

describe('formatarDuracao', () => {
  it.each([
    [0, '0s'],
    [45_000, '45s'],
    [60_000, '1min'],
    [(32 * 60 + 10) * 1000, '32min 10s'],
    [(60 + 5) * 60 * 1000, '1h 05min'],
    [(2 * 60 + 30) * 60 * 1000 + 40_000, '2h 30min'],
    [1499, '1s'], // arredonda para o segundo mais próximo
  ])('%i ms vira "%s"', (ms, texto) => {
    expect(formatarDuracao(ms)).toBe(texto)
  })
})

describe('fraseDoDia', () => {
  it('é a mesma frase o dia todo (igual para toda a família)', () => {
    const manha = new Date(2026, 11, 6, 7, 0)
    const noite = new Date(2026, 11, 6, 23, 30)
    expect(fraseDoDia(manha)).toBe(fraseDoDia(noite))
  })

  it('muda de um dia para o outro', () => {
    expect(fraseDoDia(new Date(2026, 11, 6))).not.toBe(fraseDoDia(new Date(2026, 11, 7)))
  })

  it('sempre devolve uma frase da lista', () => {
    for (let dia = 1; dia <= 60; dia++) {
      expect(FRASES).toContain(fraseDoDia(new Date(2026, 0, dia)))
    }
  })
})
