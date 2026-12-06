import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AvisoVersao from '../../src/components/AvisoVersao.vue'
import { novaVersao, pagina } from '../../src/lib/versao'
import { botao } from './ajuda'

describe('Faixa "Nova versão disponível"', () => {
  beforeEach(() => {
    novaVersao.value = false
  })

  it('não aparece enquanto não há versão nova', () => {
    const wrapper = mount(AvisoVersao)
    expect(wrapper.text()).toBe('')
  })

  it('aparece quando há versão nova; "Atualizar" recarrega o app', async () => {
    const recarregar = vi.spyOn(pagina, 'recarregar').mockImplementation(() => {})
    const wrapper = mount(AvisoVersao)
    novaVersao.value = true
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[role="status"]').text()).toContain('Nova versão disponível')
    await botao(wrapper, 'Atualizar').trigger('click')
    expect(recarregar).toHaveBeenCalledTimes(1)
  })

  it('o ✕ esconde a faixa sem recarregar', async () => {
    const recarregar = vi.spyOn(pagina, 'recarregar').mockImplementation(() => {})
    novaVersao.value = true
    const wrapper = mount(AvisoVersao)
    await wrapper.find('button[aria-label="Lembrar depois"]').trigger('click')
    expect(wrapper.text()).toBe('')
    expect(recarregar).not.toHaveBeenCalled()
  })
})
