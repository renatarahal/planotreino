import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import FamiliaView from '../../src/views/FamiliaView.vue'
import { carregarFamilia } from '../../src/session'
import { botao, montar, zerarSessao } from './ajuda'

// Tela Família, parte dos convites (no modo demonstração a pessoa é admin).
async function abrirFamilia() {
  await carregarFamilia()
  return montar(FamiliaView, { rota: '/familia' })
}

async function criarConvite(wrapper) {
  await botao(wrapper, 'Convidar pessoa').trigger('click')
  await flushPromises()
  return wrapper.find('li.convite')
}

describe('Convites', () => {
  beforeEach(zerarSessao)

  it('"Convidar pessoa" cria o convite e mostra o link escrito', async () => {
    const { wrapper } = await abrirFamilia()
    const convite = await criarConvite(wrapper)

    expect(convite.exists()).toBe(true)
    expect(convite.find('input.link').element.value).toMatch(/\/convite\/[0-9a-f]{32}$/)
    expect(convite.find('[role="status"]').text()).toContain('Convite criado')
  })

  it('"Copiar" copia o link e confirma ao lado do convite', async () => {
    const writeText = vi.fn().mockResolvedValue()
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    const { wrapper } = await abrirFamilia()
    const convite = await criarConvite(wrapper)

    await botao(convite, 'Copiar').trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenCalledWith(convite.find('input.link').element.value)
    expect(convite.find('[role="status"]').text()).toContain('Link copiado')
  })

  it('se o navegador bloquear a cópia, tenta o jeito antigo', async () => {
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: vi.fn().mockRejectedValue(new Error('bloqueado')) } })
    document.execCommand = vi.fn().mockReturnValue(true)
    const { wrapper } = await abrirFamilia()
    const convite = await criarConvite(wrapper)

    await botao(convite, 'Copiar').trigger('click')
    await flushPromises()

    expect(document.execCommand).toHaveBeenCalledWith('copy')
    expect(convite.find('[role="status"]').text()).toContain('Link copiado')
  })

  it('se nada funcionar, pede para copiar o link à mão', async () => {
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: vi.fn().mockRejectedValue(new Error('bloqueado')) } })
    document.execCommand = vi.fn().mockReturnValue(false)
    const { wrapper } = await abrirFamilia()
    const convite = await criarConvite(wrapper)

    await botao(convite, 'Copiar').trigger('click')
    await flushPromises()

    expect(convite.find('[role="status"]').text()).toContain('Toque e segure no link')
  })

  it('"Enviar" no celular abre o compartilhar do aparelho', async () => {
    const share = vi.fn().mockResolvedValue()
    vi.stubGlobal('navigator', { ...navigator, share, clipboard: { writeText: vi.fn() } })
    vi.stubGlobal('matchMedia', (q) => ({ matches: q === '(pointer: coarse)' }))
    const { wrapper } = await abrirFamilia()
    const convite = await criarConvite(wrapper)

    await botao(convite, 'Enviar').trigger('click')
    await flushPromises()

    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ url: convite.find('input.link').element.value }),
    )
  })

  it('"Enviar" no computador copia o link', async () => {
    const share = vi.fn()
    const writeText = vi.fn().mockResolvedValue()
    vi.stubGlobal('navigator', { ...navigator, share, clipboard: { writeText } })
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const { wrapper } = await abrirFamilia()
    const convite = await criarConvite(wrapper)

    await botao(convite, 'Enviar').trigger('click')
    await flushPromises()

    expect(share).not.toHaveBeenCalled()
    expect(writeText).toHaveBeenCalled()
  })
})
