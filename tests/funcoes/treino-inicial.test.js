import { describe, expect, it } from 'vitest'
import { AVISO_SUGESTAO, copiarTreino, treinoSugerido } from '../../src/lib/treinoInicial'
import { limparExercicio, validarExercicio } from '../../src/lib/exercicio'

describe('Treino sugerido para iniciantes', () => {
  it('tem agachamento, ombro, bíceps, tríceps e abdominal dead bug, com halteres leves', () => {
    const t = treinoSugerido()
    const nomes = t.exercicios.map((e) => e.nome).join(' | ')
    for (const parte of ['Agachamento', 'ombros', 'bíceps', 'Tríceps', 'dead bug']) expect(nomes).toContain(parte)
    const comHalter = t.exercicios.filter((e) => e.equipamento === 'Halteres')
    expect(comHalter.length).toBe(4)
    for (const e of comHalter) expect(e.carga).toMatch(/^2( a 4)? kg$/)
  })

  it('avisa nas observações que é só uma sugestão e que treino deve vir de um profissional', () => {
    const t = treinoSugerido()
    expect(t.observacoes).toBe(AVISO_SUGESTAO)
    expect(t.observacoes).toContain('sugestão de preenchimento')
    expect(t.observacoes).toContain('indicados por um profissional')
  })

  it('todos os exercícios são válidos e nada vem marcado como feito', () => {
    for (const ex of treinoSugerido().exercicios) {
      expect(validarExercicio(limparExercicio(ex))).toBe('')
      expect(ex.feito).toBe(false)
    }
  })

  it('cada uso gera ids novos (dá para incluir em vários perfis)', () => {
    const a = treinoSugerido(2)
    const b = treinoSugerido()
    expect(a.ordem).toBe(2)
    expect(a.id).not.toBe(b.id)
    const ids = [...a.exercicios, ...b.exercicios].map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('Copiar treino de outra pessoa', () => {
  const original = {
    id: 't1',
    nome: 'Treino A',
    foco: 'Pernas',
    observacoes: 'Beber água',
    ordem: 0,
    exercicios: [
      { id: 'e1', treino_id: 't1', ordem: 0, bloco: 'Principal', nome: 'Agachamento', series: 4, repeticoes: '10', carga: '10 kg', feito: true },
      { id: 'e2', treino_id: 't1', ordem: 1, bloco: 'Principal', nome: 'Afundo', series: 3, repeticoes: '12', feito: false },
    ],
  }

  it('copia nome, foco, observações e exercícios, com ids novos e nada feito', () => {
    const c = copiarTreino(original, 5)
    expect(c).toMatchObject({ nome: 'Treino A', foco: 'Pernas', observacoes: 'Beber água', ordem: 5 })
    expect(c.id).not.toBe('t1')
    expect(c.exercicios.map((e) => e.nome)).toEqual(['Agachamento', 'Afundo'])
    expect(c.exercicios[0]).toMatchObject({ series: 4, repeticoes: '10', carga: '10 kg', feito: false })
    expect(c.exercicios.map((e) => e.id)).not.toContain('e1')
    expect(c.exercicios[0]).not.toHaveProperty('treino_id')
  })

  it('mexer na cópia não muda o original', () => {
    const c = copiarTreino(original)
    c.exercicios[0].nome = 'Mudado'
    expect(original.exercicios[0].nome).toBe('Agachamento')
  })
})
