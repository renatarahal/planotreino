import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { familiaAtual, perfilAtual } from '../../src/session'

// Rotas de mentira: os testes só conferem para onde a tela mandou a pessoa.
const Vazia = { template: '<div />' }

// As mesmas marcações do src/router/index.js (telas fora do app).
const META = {
  '/login': { publica: true },
  '/privacidade': { aberta: true },
  '/bem-vindo': { semFamilia: true },
}

export function criarRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: ['/', '/perfis', '/treinos', '/historico', '/familia', '/novidades', '/privacidade', '/bem-vindo', '/login'].map(
      (path) => ({ path, component: Vazia, meta: META[path] ?? {} }),
    ),
  })
}

// Monta uma tela com o router e espera ela carregar os dados do modo demonstração.
export async function montar(componente, { rota = '/', ...opcoes } = {}) {
  const router = criarRouter()
  await router.push(rota)
  await router.isReady()
  const wrapper = mount(componente, {
    ...opcoes,
    global: { plugins: [router], ...opcoes.global },
    attachTo: document.body,
  })
  await flushPromises()
  return { wrapper, router }
}

// O estado da sessão vive no módulo; cada teste começa do zero.
export function zerarSessao() {
  perfilAtual.value = null
  familiaAtual.value = undefined
  document.body.innerHTML = ''
}

export function botao(wrapper, texto) {
  const achado = wrapper.findAll('button').find((b) => b.text().includes(texto))
  if (!achado) throw new Error(`Botão "${texto}" não encontrado`)
  return achado
}
