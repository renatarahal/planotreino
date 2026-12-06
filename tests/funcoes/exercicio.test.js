import { describe, expect, it } from 'vitest'
import { CAMPOS_EXERCICIO, exercicioVazio, limparExercicio, validarExercicio } from '../../src/lib/exercicio'

describe('limparExercicio', () => {
  it('texto vazio ou só com espaços vira null, e tira espaços das pontas', () => {
    const limpo = limparExercicio({ ...exercicioVazio(), nome: '  Agachamento ', carga: '   ', metodo: '' })
    expect(limpo.nome).toBe('Agachamento')
    expect(limpo.carga).toBeNull()
    expect(limpo.metodo).toBeNull()
  })

  it('número vazio vira null, número de verdade continua', () => {
    const limpo = limparExercicio({ ...exercicioVazio(), series: '', descanso_segundos: 90 })
    expect(limpo.series).toBeNull()
    expect(limpo.descanso_segundos).toBe(90)
  })

  it('guarda só as colunas da tabela, mais id e feito', () => {
    const limpo = limparExercicio({ ...exercicioVazio(), nome: 'X', campoQueNaoExiste: 1 })
    expect(Object.keys(limpo).sort()).toEqual(['feito', 'id', ...CAMPOS_EXERCICIO].sort())
  })
})

describe('validarExercicio', () => {
  const valido = () => limparExercicio({ ...exercicioVazio(), nome: 'Agachamento' })

  it('aceita um exercício normal', () => {
    expect(validarExercicio(valido())).toBe('')
  })

  it('exige o nome', () => {
    expect(validarExercicio({ ...valido(), nome: null })).toMatch(/nome/)
  })

  it.each([0, 51])('recusa %i séries', (series) => {
    expect(validarExercicio({ ...valido(), series })).toMatch(/séries/)
  })

  it.each([-1, 3601])('recusa descanso de %i segundos', (descanso) => {
    expect(validarExercicio({ ...valido(), descanso_segundos: descanso })).toMatch(/descanso/)
  })

  it('recusa link de vídeo sem http', () => {
    expect(validarExercicio({ ...valido(), video_url: 'youtube.com/x' })).toMatch(/link/)
    expect(validarExercicio({ ...valido(), video_url: 'https://youtube.com/x' })).toBe('')
  })
})
