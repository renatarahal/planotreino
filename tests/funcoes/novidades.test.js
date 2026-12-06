import { describe, expect, it } from 'vitest'
import { NOVIDADES } from '../../src/novidades'
import { formatarData, marcarComoVistas, novidadesNaoVistas } from '../../src/lib/novidades'

const CHAVE = 'planotreino:novidades-vistas'
const lista = [
  { id: 'v3', data: '2027-01-10', titulo: 'Terceira', itens: ['c'] },
  { id: 'v2', data: '2027-01-05', titulo: 'Segunda', itens: ['b'] },
  { id: 'v1', data: '2027-01-01', titulo: 'Primeira', itens: ['a'] },
]

describe('Lista de novidades (src/novidades.js)', () => {
  it('cada entrada tem id único, data, título e itens', () => {
    expect(NOVIDADES.length).toBeGreaterThan(0)
    expect(new Set(NOVIDADES.map((n) => n.id)).size).toBe(NOVIDADES.length)
    for (const n of NOVIDADES) {
      expect(n.data).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(n.titulo).toBeTruthy()
      expect(n.itens.length).toBeGreaterThan(0)
    }
  })

  it('está da mais nova para a mais antiga', () => {
    const datas = NOVIDADES.map((n) => n.data)
    expect([...datas].sort().reverse()).toEqual(datas)
  })

  it('a entrada usada para quem já tinha o app antes da janela existe na lista', () => {
    expect(NOVIDADES.some((n) => n.id === '2026-12-06a')).toBe(true)
  })
})

describe('Quais novidades mostrar', () => {
  it('quem acabou de instalar não vê nada (e fica marcado como visto)', () => {
    expect(novidadesNaoVistas(lista)).toEqual([])
    expect(localStorage.getItem(CHAVE)).toBe('v3')
  })

  it('mostra só as mais novas do que a última vista', () => {
    localStorage.setItem(CHAVE, 'v1')
    expect(novidadesNaoVistas(lista).map((n) => n.id)).toEqual(['v3', 'v2'])
  })

  it('depois de marcar como vistas, não mostra mais', () => {
    localStorage.setItem(CHAVE, 'v1')
    marcarComoVistas(lista)
    expect(novidadesNaoVistas(lista)).toEqual([])
  })

  it('id desconhecido não mostra novidades velhas', () => {
    localStorage.setItem(CHAVE, 'apagada')
    expect(novidadesNaoVistas(lista)).toEqual([])
    expect(localStorage.getItem(CHAVE)).toBe('v3')
  })

  it('quem já usava o app antes da janela existir vê as novidades a partir dela', () => {
    localStorage.setItem('planotreino:perfil', JSON.stringify({ id: 'p1' }))
    const vistas = novidadesNaoVistas()
    expect(vistas.length).toBeGreaterThan(0)
    expect(vistas.map((n) => n.id)).not.toContain('2026-12-06a')
    expect(vistas[0]).toBe(NOVIDADES[0])
  })

  it('formata a data em português', () => {
    expect(formatarData('2026-12-06')).toBe('6 de dezembro de 2026')
  })
})
