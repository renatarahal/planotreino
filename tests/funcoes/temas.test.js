// Caminhos a partir da raiz do projeto (onde o npm test roda).
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { TEMA_PADRAO, TEMAS, aplicarTema, temaValido } from '../../src/lib/temas'

const css = readFileSync('src/style.css', 'utf8')
const schema = readFileSync('supabase/schema.sql', 'utf8')

describe('temas', () => {
  beforeEach(() => {
    delete document.documentElement.dataset.tema
    document.head.innerHTML = '<meta name="theme-color" content="#000000">'
  })

  it('temaValido aceita os temas da lista e troca o resto pelo padrão', () => {
    expect(temaValido('bambu')).toBe('bambu')
    expect(temaValido('rosa')).toBe(TEMA_PADRAO)
    expect(temaValido(undefined)).toBe(TEMA_PADRAO)
  })

  it('aplicarTema marca o tema na página e pinta a barra do navegador', () => {
    aplicarTema('sol')
    expect(document.documentElement.dataset.tema).toBe('sol')
    expect(document.querySelector('meta[name="theme-color"]').content).toBe('#f4ede1')
  })

  it('o tema padrão não precisa de marca (usa as cores de :root)', () => {
    aplicarTema('bambu')
    aplicarTema('neon')
    expect(document.documentElement.dataset.tema).toBeUndefined()
  })

  it('todo tema que não é o padrão tem cores em style.css', () => {
    for (const t of TEMAS.filter((t) => t.id !== TEMA_PADRAO)) {
      expect(css).toContain(`:root[data-tema='${t.id}']`)
    }
  })

  it('o banco aceita exatamente os temas da lista', () => {
    const lista = TEMAS.map((t) => `'${t.id}'`).join(', ')
    expect(schema).toContain(`check (tema in (${lista}))`)
  })
})
