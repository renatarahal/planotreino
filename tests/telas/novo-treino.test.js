import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import TreinosView from '../../src/views/TreinosView.vue'
import { demo } from '../../src/lib/demo'
import { perfilAtual } from '../../src/session'
import { botao, montar, zerarSessao } from './ajuda'

// Botão "+" / "Criar o primeiro treino": em branco, sugerido ou cópia de alguém da família.
async function abrirTreinosDe(perfilId) {
  perfilAtual.value = demo.listarPerfis().find((p) => p.id === perfilId)
  return montar(TreinosView, { rota: '/treinos' })
}
const janela = (wrapper) => wrapper.find('[aria-labelledby="titulo-novo-treino"]')

describe('Novo treino: em branco, sugerido ou copiado', () => {
  beforeEach(zerarSessao)

  it('o treino sugerido abre no editor já preenchido e só é salvo ao tocar em Salvar', async () => {
    const { wrapper } = await abrirTreinosDe('demo-1')
    await botao(wrapper, 'Criar o primeiro treino').trigger('click')
    expect(janela(wrapper).text()).toContain('indicados por um profissional')

    await botao(wrapper, 'Treino sugerido para iniciantes').trigger('click')
    expect(janela(wrapper).exists()).toBe(false)
    expect(demo.listarTreinos('demo-1')).toEqual([]) // ainda não salvou
    const campos = wrapper.findAll('input, textarea').map((c) => c.element.value)
    expect(campos).toContain('Treino Iniciante')
    expect(campos.some((v) => v.includes('sugestão de preenchimento'))).toBe(true)

    await botao(wrapper, 'Salvar').trigger('click')
    await flushPromises()
    const [salvo] = demo.listarTreinos('demo-1')
    expect(salvo.nome).toBe('Treino Iniciante')
    expect(salvo.exercicios.map((e) => e.nome)).toContain('Abdominal dead bug')
  })

  it('copia um treino de outra pessoa da família, sem mexer no original', async () => {
    demo.salvarTreino('demo-2', {
      id: 'treino-papai', nome: 'Treino do Papai', foco: 'Costas', ordem: 0,
      exercicios: [{ id: 'ex-papai', nome: 'Remada com halter', series: 3, repeticoes: '12', feito: true }],
    })
    const { wrapper } = await abrirTreinosDe('demo-1')
    await botao(wrapper, 'Criar o primeiro treino').trigger('click')
    await botao(wrapper, 'Copiar de alguém da família').trigger('click')
    await flushPromises()

    // A própria pessoa não aparece na lista.
    expect(janela(wrapper).text()).not.toContain('Renata')
    await botao(wrapper, 'Papai').trigger('click')
    await flushPromises()
    await botao(wrapper, 'Treino do Papai').trigger('click')
    await botao(wrapper, 'Salvar').trigger('click')
    await flushPromises()

    const [copia] = demo.listarTreinos('demo-1')
    expect(copia).toMatchObject({ nome: 'Treino do Papai', foco: 'Costas' })
    expect(copia.id).not.toBe('treino-papai')
    expect(copia.exercicios[0]).toMatchObject({ nome: 'Remada com halter', feito: false })
    expect(demo.listarTreinos('demo-2')[0].exercicios[0].id).toBe('ex-papai')
  })

  it('quem não tem treinos aparece com aviso', async () => {
    const { wrapper } = await abrirTreinosDe('demo-1')
    await botao(wrapper, 'Criar o primeiro treino').trigger('click')
    await botao(wrapper, 'Copiar de alguém da família').trigger('click')
    await flushPromises()
    await botao(wrapper, 'Bia').trigger('click')
    await flushPromises()
    expect(janela(wrapper).text()).toContain('Bia ainda não tem treinos')
  })

  it('"Em branco" abre o editor vazio, como antes', async () => {
    const { wrapper } = await abrirTreinosDe('demo-1')
    await botao(wrapper, 'Criar o primeiro treino').trigger('click')
    await botao(wrapper, 'Em branco').trigger('click')
    const campos = wrapper.findAll('input').map((c) => c.element.value)
    expect(campos).toContain('Treino A')
  })
})
