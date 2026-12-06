import { createRouter, createWebHistory } from 'vue-router'
import { carregarFamilia, estaLogado, perfilAtual } from '../session'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/perfis' },
    { path: '/login', component: () => import('../views/LoginView.vue'), meta: { publica: true } },
    // Quem entrou e ainda não tem família
    {
      path: '/bem-vindo',
      component: () => import('../views/BoasVindasView.vue'),
      meta: { semFamilia: true },
    },
    { path: '/perfis', component: () => import('../views/PerfisView.vue') },
    {
      path: '/treinos',
      component: () => import('../views/TreinosView.vue'),
      meta: { precisaPerfil: true },
    },
    {
      path: '/historico',
      component: () => import('../views/HistoricoView.vue'),
      meta: { precisaPerfil: true },
    },
  ],
})

router.beforeEach(async (to) => {
  const logado = await estaLogado()
  if (!logado) return to.meta.publica ? true : '/login'

  // Logado: precisa ter família para usar o app.
  let familia
  try {
    familia = await carregarFamilia()
  } catch {
    // Sem conexão ou erro passageiro: deixa seguir; a tela mostra o erro.
    familia = undefined
  }
  if (familia === null) return to.meta.semFamilia ? true : '/bem-vindo'
  if (to.meta.publica || to.meta.semFamilia) return '/perfis'
  if (to.meta.precisaPerfil && !perfilAtual.value) return '/perfis'
})

export default router
