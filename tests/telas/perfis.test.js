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

// Formulário de criar, editar e apagar perfil
function janela(wrapper) {
  return wrapper.find('[role="dialog"]')
}
function opcao(wrapper, rotulo) {
  return wrapper.findAll('button.opcao').find((b) => b.attributes('aria-label') === rotulo)
}

describe('Criar, editar e apagar perfil', () => {
  beforeEach(zerarSessao)

  it('cria um perfil novo com o nome, o emoji e a cor escolhidos', async () => {
    const { wrapper } = await abrirPerfis()
    await perfil(wrapper, 'Adicionar perfil').trigger('click')
    expect(janela(wrapper).text()).toContain('Novo perfil')

    await janela(wrapper).find('input').setValue('  Vovó  ')
    await opcao(wrapper, 'Emoji 🦄').trigger('click')
    await opcao(wrapper, 'Cor #00e5ff').trigger('click')
    await janela(wrapper).find('form').trigger('submit')
    await flushPromises()

    const novo = demo.listarPerfis().find((p) => p.nome === 'Vovó')
    expect(novo).toMatchObject({ avatar: '🦄', cor: '#00e5ff' })
    expect(janela(wrapper).exists()).toBe(false)
    expect(perfil(wrapper, 'Vovó')).toBeTruthy()
  })

  it('"Editar perfis" muda nome, emoji e cor; tocar no perfil não abre os treinos', async () => {
    const { wrapper, router } = await abrirPerfis()
    await botao(wrapper, 'Editar perfis').trigger('click')
    expect(wrapper.text()).toContain('Toque no perfil que quer mudar')
    expect(wrapper.findAll('.lapis').length).toBe(4)
    expect(wrapper.text()).not.toContain('Adicionar perfil')

    await perfil(wrapper, 'Papai').trigger('click')
    expect(router.currentRoute.value.path).toBe('/perfis')
    const form = janela(wrapper)
    expect(form.text()).toContain('Editar perfil')
    expect(form.find('input').element.value).toBe('Papai')

    await form.find('input').setValue('Pai')
    await opcao(wrapper, 'Emoji 🐻').trigger('click')
    await opcao(wrapper, 'Cor #ff9f1c').trigger('click')
    await form.find('form').trigger('submit')
    await flushPromises()

    expect(demo.listarPerfis().find((p) => p.id === 'demo-2')).toMatchObject({ nome: 'Pai', avatar: '🐻', cor: '#ff9f1c' })
    expect(perfil(wrapper, 'Pai')).toBeTruthy()

    await botao(wrapper, 'Pronto').trigger('click')
    expect(wrapper.findAll('.lapis').length).toBe(0)
  })

  it('editar o perfil aberto neste aparelho atualiza o nome dele na hora', async () => {
    perfilAtual.value = demo.listarPerfis().find((p) => p.id === 'demo-3')
    const { wrapper } = await abrirPerfis()
    await botao(wrapper, 'Editar perfis').trigger('click')
    await perfil(wrapper, 'Lucas').trigger('click')
    await janela(wrapper).find('input').setValue('Luquinhas')
    await janela(wrapper).find('form').trigger('submit')
    await flushPromises()
    expect(perfilAtual.value.nome).toBe('Luquinhas')
  })

  it('sem nome não salva', async () => {
    const { wrapper } = await abrirPerfis()
    await botao(wrapper, 'Editar perfis').trigger('click')
    await perfil(wrapper, 'Bia').trigger('click')
    await janela(wrapper).find('input').setValue('   ')
    await janela(wrapper).find('form').trigger('submit')
    await flushPromises()
    expect(demo.listarPerfis().find((p) => p.id === 'demo-4').nome).toBe('Bia')
    expect(janela(wrapper).exists()).toBe(true)
  })

  it('apagar pede confirmação e leva junto os treinos e o histórico do perfil', async () => {
    demo.salvarTreino('demo-2', { id: 'treino-papai', nome: 'Treino A', ordem: 0, exercicios: [] })
    demo.finalizarTreino('demo-2', 'treino-papai', 'treino-papai')
    expect(demo.listarTreinos('demo-2').length).toBe(1)
    expect(demo.listarHistorico('demo-2').length).toBe(1)

    const { wrapper } = await abrirPerfis()
    await botao(wrapper, 'Editar perfis').trigger('click')
    await perfil(wrapper, 'Papai').trigger('click')
    await botao(wrapper, 'Apagar perfil').trigger('click')

    // Primeiro só pergunta; "Não, voltar" não apaga nada.
    expect(janela(wrapper).text()).toContain('Apagar Papai?')
    expect(janela(wrapper).text()).toContain('Não dá para desfazer')
    await botao(wrapper, 'Não, voltar').trigger('click')
    expect(demo.listarPerfis().some((p) => p.id === 'demo-2')).toBe(true)

    await botao(wrapper, 'Apagar perfil').trigger('click')
    await botao(wrapper, 'Sim, apagar para sempre').trigger('click')
    await flushPromises()

    expect(demo.listarPerfis().some((p) => p.id === 'demo-2')).toBe(false)
    expect(demo.listarTreinos('demo-2')).toEqual([])
    expect(demo.listarHistorico('demo-2')).toEqual([])
    expect(janela(wrapper).exists()).toBe(false)
    expect(perfil(wrapper, 'Papai')).toBeFalsy()
  })

  it('apagar o perfil aberto neste aparelho tira ele da sessão', async () => {
    perfilAtual.value = demo.listarPerfis().find((p) => p.id === 'demo-4')
    const { wrapper } = await abrirPerfis()
    await botao(wrapper, 'Editar perfis').trigger('click')
    await perfil(wrapper, 'Bia').trigger('click')
    await botao(wrapper, 'Apagar perfil').trigger('click')
    await botao(wrapper, 'Sim, apagar para sempre').trigger('click')
    await flushPromises()
    expect(perfilAtual.value).toBeNull()
  })

  it('membro comum não vê "Apagar perfil" no perfil dos outros, mas vê no próprio', async () => {
    localStorage.setItem('planotreino:demo:familia', JSON.stringify({ id: 'demo-familia', nome: 'Família Demo', papel: 'membro' }))
    demo.definirMeuPerfil('demo-1', 'demo-eu')
    perfilAtual.value = demo.listarPerfis().find((p) => p.id === 'demo-1') // não abrir sozinho
    const { wrapper } = await abrirPerfis()
    await botao(wrapper, 'Editar perfis').trigger('click')

    await perfil(wrapper, 'Papai').trigger('click')
    expect(janela(wrapper).text()).toContain('Só quem administra a família')
    expect(wrapper.findAll('button').some((b) => b.text() === 'Apagar perfil')).toBe(false)
    await janela(wrapper).find('button.fechar').trigger('click')

    await perfil(wrapper, 'Renata').trigger('click')
    expect(botao(wrapper, 'Apagar perfil')).toBeTruthy()
  })

  it('o modo demonstração também barra membro apagando perfil dos outros', async () => {
    localStorage.setItem('planotreino:demo:familia', JSON.stringify({ id: 'demo-familia', nome: 'Família Demo', papel: 'membro' }))
    expect(() => demo.excluirPerfil('demo-2')).toThrow('Sem permissão')
    expect(demo.listarPerfis().some((p) => p.id === 'demo-2')).toBe(true)
  })
})

describe('Treinos para começar, ao criar um perfil', () => {
  beforeEach(zerarSessao)

  async function criar(wrapper, nome, escolher) {
    await perfil(wrapper, 'Adicionar perfil').trigger('click')
    await janela(wrapper).find('input:not([type="radio"])').setValue(nome)
    await escolher?.()
    await janela(wrapper).find('form').trigger('submit')
    await flushPromises()
    return demo.listarPerfis().find((p) => p.nome === nome)
  }

  it('por padrão inclui o treino sugerido, com o aviso de que é só um exemplo', async () => {
    const { wrapper } = await abrirPerfis()
    await perfil(wrapper, 'Adicionar perfil').trigger('click')
    expect(janela(wrapper).text()).toContain('Treinos devem ser sempre indicados por um profissional')
    await janela(wrapper).find('button.fechar').trigger('click')

    const novo = await criar(wrapper, 'Vó')
    const treinos = demo.listarTreinos(novo.id)
    expect(treinos.map((t) => t.nome)).toEqual(['Treino Iniciante'])
    expect(treinos[0].observacoes).toContain('sugestão de preenchimento')
    expect(treinos[0].exercicios.length).toBe(6)
  })

  it('"Preencher manualmente" cria o perfil sem treino', async () => {
    const { wrapper } = await abrirPerfis()
    const novo = await criar(wrapper, 'Tio', () => janela(wrapper).find('input[value="vazio"]').setValue(true))
    expect(demo.listarTreinos(novo.id)).toEqual([])
  })

  it('"Copiar os treinos de alguém" copia todos os treinos da pessoa escolhida', async () => {
    demo.salvarTreino('demo-3', { id: 'tl-a', nome: 'Treino A', ordem: 0, exercicios: [{ id: 'x1', nome: 'Flexão', series: 3, repeticoes: '10', feito: true }] })
    demo.salvarTreino('demo-3', { id: 'tl-b', nome: 'Treino B', ordem: 1, exercicios: [] })
    const { wrapper } = await abrirPerfis()
    const novo = await criar(wrapper, 'Primo', async () => {
      await janela(wrapper).find('input[value="copia"]').setValue(true)
      await janela(wrapper).find('select').setValue('demo-3')
    })
    const copias = demo.listarTreinos(novo.id)
    expect(copias.map((t) => t.nome)).toEqual(['Treino A', 'Treino B'])
    expect(copias[0].exercicios[0]).toMatchObject({ nome: 'Flexão', feito: false })
    expect(copias[0].id).not.toBe('tl-a')
    // O original continua igual.
    expect(demo.listarTreinos('demo-3').map((t) => t.id)).toEqual(['tl-a', 'tl-b'])
  })

  it('editar um perfil não mostra as opções de treino', async () => {
    const { wrapper } = await abrirPerfis()
    await botao(wrapper, 'Editar perfis').trigger('click')
    await perfil(wrapper, 'Bia').trigger('click')
    expect(janela(wrapper).text()).not.toContain('Treinos para começar')
  })
})
