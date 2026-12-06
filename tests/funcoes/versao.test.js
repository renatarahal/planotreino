import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  VERSAO_ATUAL,
  conferirVersao,
  ehErroDeVersao,
  haVersaoNova,
  novaVersao,
  pagina,
  recarregarParaVersaoNova,
  vigiarVersao,
} from '../../src/lib/versao'

function servidorCom(resposta) {
  const fetch = vi.fn(async () => resposta)
  vi.stubGlobal('fetch', fetch)
  return fetch
}
const json = (corpo, ok = true) => ({ ok, json: async () => corpo })

describe('Versão nova publicada', () => {
  beforeEach(() => {
    novaVersao.value = false
  })

  it('o app sabe a própria versão', () => {
    expect(typeof VERSAO_ATUAL).toBe('string')
    expect(VERSAO_ATUAL.length).toBeGreaterThan(0)
  })

  it('avisa quando /versao.json traz outra versão, sem usar cache', async () => {
    const fetch = servidorCom(json({ versao: 'outra-versao' }))
    expect(await haVersaoNova()).toBe(true)
    expect(fetch.mock.calls[0][0]).toMatch(/^\/versao\.json\?t=\d+$/)
    expect(fetch.mock.calls[0][1]).toEqual({ cache: 'no-store' })
  })

  it('não avisa quando é a mesma versão', async () => {
    servidorCom(json({ versao: VERSAO_ATUAL }))
    expect(await haVersaoNova()).toBe(false)
  })

  it('sem internet, arquivo faltando ou resposta estranha: não avisa', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    expect(await haVersaoNova()).toBe(false)
    servidorCom(json({}, false))
    expect(await haVersaoNova()).toBe(false)
    servidorCom({ ok: true, json: async () => { throw new SyntaxError('é HTML, não JSON') } })
    expect(await haVersaoNova()).toBe(false)
    servidorCom(json({ outra: 'coisa' }))
    expect(await haVersaoNova()).toBe(false)
  })

  it('depois de achar uma versão nova, não pergunta de novo ao servidor', async () => {
    const fetch = servidorCom(json({ versao: 'outra-versao' }))
    expect(await conferirVersao()).toBe(true)
    expect(await conferirVersao()).toBe(true)
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(novaVersao.value).toBe(true)
  })
})

describe('Conferir ao voltar para o app', () => {
  let parar
  beforeEach(() => {
    novaVersao.value = false
  })
  afterEach(() => parar?.())

  function voltarParaOApp(estado = 'visible') {
    Object.defineProperty(document, 'visibilityState', { value: estado, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }

  it('ao tirar o app do segundo plano, confere e liga o aviso', async () => {
    servidorCom(json({ versao: 'outra-versao' }))
    parar = vigiarVersao()
    voltarParaOApp()
    await vi.waitFor(() => expect(novaVersao.value).toBe(true))
  })

  it('ao ir para o segundo plano, não confere', async () => {
    const fetch = servidorCom(json({ versao: 'outra-versao' }))
    parar = vigiarVersao()
    voltarParaOApp('hidden')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('com o app aberto, confere a cada meia hora; depois de parar, não confere mais', async () => {
    vi.useFakeTimers()
    try {
      const fetch = servidorCom(json({ versao: VERSAO_ATUAL }))
      parar = vigiarVersao()
      await vi.advanceTimersByTimeAsync(30 * 60 * 1000)
      expect(fetch).toHaveBeenCalledTimes(1)
      parar()
      await vi.advanceTimersByTimeAsync(60 * 60 * 1000)
      expect(fetch).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('Tela que falhou ao carregar por causa da troca de versão', () => {
  it('reconhece as mensagens de erro dos navegadores', () => {
    expect(ehErroDeVersao(new TypeError('Failed to fetch dynamically imported module: https://x/assets/TreinosView-abc.js'))).toBe(true)
    expect(ehErroDeVersao(new TypeError('Importing a module script failed.'))).toBe(true)
    expect(ehErroDeVersao(new TypeError('error loading dynamically imported module'))).toBe(true)
    expect(ehErroDeVersao(new Error('Unable to preload CSS for /assets/x.css'))).toBe(true)
    expect(ehErroDeVersao(new Error('Não foi possível carregar os treinos.'))).toBe(false)
    expect(ehErroDeVersao(undefined)).toBe(false)
  })

  it('recarrega uma vez só, indo para a tela que a pessoa tentou abrir', () => {
    const ir = vi.spyOn(pagina, 'ir').mockImplementation(() => {})
    const recarregar = vi.spyOn(pagina, 'recarregar').mockImplementation(() => {})
    expect(recarregarParaVersaoNova('/historico')).toBe(true)
    expect(ir).toHaveBeenCalledWith('/historico')
    // Logo em seguida o erro se repete: não fica recarregando em loop.
    expect(recarregarParaVersaoNova('/historico')).toBe(false)
    expect(recarregarParaVersaoNova()).toBe(false)
    expect(ir).toHaveBeenCalledTimes(1)
    expect(recarregar).not.toHaveBeenCalled()
  })

  it('sem destino, recarrega a própria página', () => {
    const recarregar = vi.spyOn(pagina, 'recarregar').mockImplementation(() => {})
    expect(recarregarParaVersaoNova()).toBe(true)
    expect(recarregar).toHaveBeenCalledTimes(1)
  })
})
