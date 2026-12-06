import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import SeletorTema from '../../src/components/SeletorTema.vue'
import { demo } from '../../src/lib/demo'
import { perfilAtual } from '../../src/session'
import { botao, zerarSessao } from './ajuda'

describe('Seletor de tema', () => {
  beforeEach(() => {
    zerarSessao()
    perfilAtual.value = demo.listarPerfis().find((p) => p.id === 'demo-2')
  })

  it('mostra os 3 temas com o atual marcado', () => {
    const w = mount(SeletorTema)
    const temas = w.findAll('button.tema')
    expect(temas.map((t) => t.find('.nome').text())).toEqual(['Neon', 'Bambu 竹', 'Sol nascente 日の出'])
    expect(w.find('button.tema.ativo').text()).toContain('Neon')
  })

  it('trocar o tema muda a cor na hora e salva no perfil', async () => {
    const w = mount(SeletorTema)
    await botao(w, 'Bambu').trigger('click')
    await flushPromises()

    expect(document.documentElement.dataset.tema).toBe('bambu')
    expect(perfilAtual.value.tema).toBe('bambu')
    // Salvo no perfil (não só neste aparelho)
    expect(demo.listarPerfis().find((p) => p.id === 'demo-2').tema).toBe('bambu')
    // Os outros perfis não mudam
    expect(demo.listarPerfis().find((p) => p.id === 'demo-1').tema).toBeUndefined()
  })

  it('se não conseguir salvar, volta ao tema anterior e avisa', async () => {
    const original = demo.definirTema
    demo.definirTema = () => {
      throw new Error('sem conexão')
    }
    try {
      const w = mount(SeletorTema)
      await botao(w, 'Sol nascente').trigger('click')
      await flushPromises()
      expect(perfilAtual.value.tema).toBeUndefined()
      expect(w.find('.erro').text()).toContain('Não foi possível salvar')
    } finally {
      demo.definirTema = original
    }
  })

  it('fecha com o X e com a tecla Esc', async () => {
    const w = mount(SeletorTema)
    await w.find('button.fechar').trigger('click')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(w.emitted('fechar')).toHaveLength(2)
  })
})
