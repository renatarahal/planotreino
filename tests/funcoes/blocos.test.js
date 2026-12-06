import { describe, expect, it } from 'vitest'
import { agruparPorBloco, nomesDosBlocos } from '../../src/lib/blocos'

const ex = (nome, bloco) => ({ nome, bloco })

describe('agruparPorBloco', () => {
  it('junta os exercícios do mesmo bloco, na ordem em que o bloco aparece', () => {
    const lista = [
      ex('Polichinelo', 'Aquecimento'),
      ex('Agachamento', 'Treino Principal'),
      ex('Prancha', 'Complementar'),
      ex('Afundo', 'Treino Principal'), // novo, colocado no fim
    ]
    expect(agruparPorBloco(lista).map((e) => e.nome)).toEqual([
      'Polichinelo',
      'Agachamento',
      'Afundo',
      'Prancha',
    ])
  })

  it('trata maiúsculas e espaços diferentes como o mesmo bloco, com a primeira escrita', () => {
    const lista = [ex('A', 'Treino Principal'), ex('B', '  treino principal ')]
    const resultado = agruparPorBloco(lista)
    expect(resultado.map((e) => e.bloco)).toEqual(['Treino Principal', 'Treino Principal'])
  })

  it('exercícios sem bloco ficam juntos', () => {
    const lista = [ex('A', null), ex('B', 'Aquecimento'), ex('C', '')]
    expect(agruparPorBloco(lista).map((e) => e.nome)).toEqual(['A', 'C', 'B'])
  })

  it('não altera a lista original', () => {
    const lista = [ex('A', 'x'), ex('B', ' X ')]
    agruparPorBloco(lista)
    expect(lista[1].bloco).toBe(' X ')
  })
})

describe('nomesDosBlocos', () => {
  it('lista os blocos sem repetir e sem vazios', () => {
    const lista = [ex('A', 'Aquecimento'), ex('B', ' Aquecimento '), ex('C', ''), ex('D', null), ex('E', 'Final')]
    expect(nomesDosBlocos(lista)).toEqual(['Aquecimento', 'Final'])
  })
})
