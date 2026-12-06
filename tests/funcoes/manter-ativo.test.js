import { describe, expect, it, vi } from 'vitest'
import { GET } from '../../api/manter-ativo.js'

function ambiente() {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://projeto.supabase.co')
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'chave-publica')
}

describe('Visita diária ao banco (api/manter-ativo.js)', () => {
  it('chama a função ping do banco com a chave pública', async () => {
    ambiente()
    const fetch = vi.fn(async () => ({ ok: true, status: 200, json: async () => '2026-12-06T12:00:00+00:00' }))
    vi.stubGlobal('fetch', fetch)
    vi.spyOn(console, 'log').mockImplementation(() => {})

    const resposta = await GET()
    expect(resposta.status).toBe(200)
    expect(await resposta.json()).toEqual({ ok: true, banco: '2026-12-06T12:00:00+00:00' })
    const [url, opcoes] = fetch.mock.calls[0]
    expect(url).toBe('https://projeto.supabase.co/rest/v1/rpc/ping')
    expect(opcoes.method).toBe('POST')
    expect(opcoes.headers.apikey).toBe('chave-publica')
  })

  it('se o banco responder com erro, a visita aparece como falha nos logs da Vercel', async () => {
    ambiente()
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404 })))
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {})
    const resposta = await GET()
    expect(resposta.status).toBe(502)
    expect(erro).toHaveBeenCalled()
  })

  it('sem conexão com o banco, também falha', async () => {
    ambiente()
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('fetch failed') }))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect((await GET()).status).toBe(502)
  })

  it('sem as variáveis do Supabase, avisa sem chamar nada', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '')
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    expect((await GET()).status).toBe(500)
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('Agendamento no vercel.json', () => {
  it('a visita roda todo dia e o endereço /api não cai na tela do app', async () => {
    const { readFileSync } = await import('node:fs')
    const config = JSON.parse(readFileSync('vercel.json', 'utf8'))
    expect(config.crons).toEqual([{ path: '/api/manter-ativo', schedule: '0 12 * * *' }])
    const regra = new RegExp(`^${config.rewrites[0].source.replace('(?!api/)', '(?!api/)')}$`)
    expect(regra.test('/perfis')).toBe(true)
    expect(regra.test('/api/manter-ativo')).toBe(false)
  })
})
