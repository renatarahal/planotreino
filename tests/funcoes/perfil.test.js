import { describe, expect, it } from 'vitest'
import { AVATARES, CORES, GRUPOS_AVATAR, perfilVazio } from '../../src/lib/perfil'

describe('Opções de perfil (emojis e cores)', () => {
  it('tem bastante emoji, em grupos com nome, sem repetir', () => {
    expect(AVATARES.length).toBeGreaterThanOrEqual(40)
    expect(new Set(AVATARES).size).toBe(AVATARES.length)
    for (const g of GRUPOS_AVATAR) {
      expect(g.nome).toBeTruthy()
      expect(g.emojis.length).toBeGreaterThan(0)
    }
  })

  it('as cores são hex válidas e não se repetem', () => {
    for (const c of CORES) expect(c).toMatch(/^#[0-9a-f]{6}$/)
    expect(new Set(CORES).size).toBe(CORES.length)
  })

  it('perfil novo começa sem nome, com o primeiro emoji e a primeira cor', () => {
    expect(perfilVazio()).toEqual({ nome: '', avatar: AVATARES[0], cor: CORES[0] })
    expect(perfilVazio()).not.toBe(perfilVazio())
  })
})
