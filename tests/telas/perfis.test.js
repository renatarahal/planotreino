import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import PerfisView from '../../src/views/PerfisView.vue'
import { demo } from '../../src/lib/demo'
import { carregarFamilia, perfilAtual } from '../../src/session'
import { botao, montar, zerarSessao } from './ajuda'

async function abrirPerfis() {
  await carregarFamilia()
  return montar(PerfisView, { rota: '/perfis' })
}

function perfil(wrapper, nome) {
  return wrapper.findAll('button.perfil').find((b) => b.text().includes(nome))
}

describe('Tela "Quem vai treinar?"', () => {
  beforeEach(zerarSessao)

  it('mostra o nome da família e os perfis', async () => {
    const { wrapper } = await abrirPerfis()
    expect(wrapper.text()).toContain('Família Demo')
    for (const nome of ['Renata', 'Papai', 'Lucas', 'Bia']) expect(perfil(wrapper, nome)).toBeTruthy()
  })

  it('quem ainda não tem perfil é perguntado "Este perfil é seu?"; "Sim" liga o perfil à conta', async () => {
    const { wrapper, router } = await abrirPerfis()
    await perfil(wrapper, 'Papai').trigger('click')
    expect(wrapper.find('[role="dialog"]').text()).toContain('Este perfil é seu?')

    await botao(wrapper, 'Sim, sou eu').trigger('click')
    await flushPromises()

    expect(demo.listarPerfis().find((p) => p.nome === 'Papai').user_id).toBe('demo-eu')
    expect(perfilAtual.value.nome).toBe('Papai')
    expect(router.currentRoute.value.path).toBe('/treinos')
  })

  it('"Não, só estou usando" abre o perfil sem ligar e não pergunta de novo', async () => {
    const { wrapper } = await abrirPerfis()
    await perfil(wrapper, 'Lucas').trigger('click')
    await botao(wrapper, 'Não, só estou usando').trigger('click')
    await flushPromises()
    expect(demo.listarPerfis().find((p) => p.nome === 'Lucas').user_id).toBeUndefined()
    expect(perfilAtual.value.nome).toBe('Lucas')

    // Volta para a tela e toca em outro perfil: não pergunta mais.
    perfilAtual.value = null
    const segunda = await montar(PerfisView, { rota: '/perfis' })
    await perfil(segunda.wrapper, 'Bia').trigger('click')
    expect(segunda.wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('logo depois de entrar, abre direto o perfil ligado à conta (uma vez por sessão)', async () => {
    demo.definirMeuPerfil('demo-1', 'demo-eu')
    const { router } = await abrirPerfis()
    expect(perfilAtual.value.nome).toBe('Renata')
    expect(router.currentRoute.value.path).toBe('/treinos')

    // "Trocar perfil" volta para a tela e não abre sozinho de novo.
    perfilAtual.value = null
    const segunda = await montar(PerfisView, { rota: '/perfis' })
    expect(segunda.router.currentRoute.value.path).toBe('/perfis')
  })

  it('o perfil escolhido aplica o tema dele', async () => {
    demo.definirTema('demo-3', 'sol')
    const { wrapper } = await abrirPerfis()
    await perfil(wrapper, 'Lucas').trigger('click')
    await botao(wrapper, 'Não, só estou usando').trigger('click')
    await flushPromises()
    expect(document.documentElement.dataset.tema).toBe('sol')
  })
})
