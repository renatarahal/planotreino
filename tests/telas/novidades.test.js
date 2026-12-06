import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { RouterView } from 'vue-router'
import JanelaNovidades from '../../src/components/JanelaNovidades.vue'
import NovidadesView from '../../src/views/NovidadesView.vue'
import { NOVIDADES } from '../../src/novidades'
import { novidadesNaoVistas } from '../../src/lib/novidades'
import { botao, montar } from './ajuda'

const CHAVE = 'planotreino:novidades-vistas'
const Raiz = defineComponent(() => () => [h(RouterView), h(JanelaNovidades)])
const janela = (wrapper) => wrapper.find('[aria-labelledby="titulo-novidades"]')

// Quem usava a versão anterior (já viu tudo até a segunda entrada).
function usavaAVersaoAnterior() {
  localStorage.setItem(CHAVE, NOVIDADES[1].id)
}

describe('Janela "O que há de novo"', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('depois de atualizar, mostra só o que é novo; "Legal!" fecha e não mostra de novo', async () => {
    usavaAVersaoAnterior()
    const { wrapper } = await montar(Raiz, { rota: '/perfis' })
    expect(janela(wrapper).text()).toContain('O que há de novo')
    expect(janela(wrapper).text()).toContain(NOVIDADES[0].titulo)
    expect(janela(wrapper).text()).not.toContain(NOVIDADES[1].titulo)

    await botao(wrapper, 'Legal!').trigger('click')
    expect(janela(wrapper).exists()).toBe(false)
    expect(novidadesNaoVistas()).toEqual([])
  })

  it('não aparece no login nem na política de privacidade', async () => {
    usavaAVersaoAnterior()
    for (const rota of ['/login', '/privacidade']) {
      const { wrapper } = await montar(Raiz, { rota })
      expect(janela(wrapper).exists()).toBe(false)
    }
    // Continua pendente para quando a pessoa entrar no app.
    expect(novidadesNaoVistas().length).toBe(1)
  })

  it('quem acabou de instalar não vê a janela', async () => {
    const { wrapper } = await montar(Raiz, { rota: '/perfis' })
    expect(janela(wrapper).exists()).toBe(false)
  })
})

describe('Página Novidades', () => {
  it('mostra todas as novidades e conta como lidas', async () => {
    usavaAVersaoAnterior()
    const { wrapper } = await montar(NovidadesView, { rota: '/novidades' })
    for (const n of NOVIDADES) expect(wrapper.text()).toContain(n.titulo)
    expect(wrapper.text()).toContain('6 de dezembro de 2026')
    expect(novidadesNaoVistas()).toEqual([])
  })
})
