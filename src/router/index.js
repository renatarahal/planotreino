import { createRouter, createWebHistory } from 'vue-router'
import { carregarFamilia, convitePendente, estaLogado, perfilAtual } from '../session'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/perfis' },
    { path: '/login', component: () => import('../views/LoginView.vue'), meta: { publica: true } },
    // Link de convite: abre com ou sem login; a própria tela trata cada caso.
    {
      path: '/convite/:codigo',
      component: () => import('../views/ConviteView.vue'),
      meta: { convite: true },
    },
    // Aberta para todos, com ou sem login (o Google exige o link).
    {
      path: '/privacidade',
      component: () => import('../views/PrivacidadeView.vue'),
      meta: { aberta: true },
    },
    // Quem entrou e ainda não tem família
    {
      path: '/bem-vindo',
      component: () => import('../views/BoasVindasView.vue'),
      meta: { semFamilia: true },
    },
    { path: '/perfis', component: () => import('../views/PerfisView.vue') },
    { path: '/familia', component: () => import('../views/FamiliaView.vue') },
    { path: '/novidades', component: () => import('../views/NovidadesView.vue') },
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
  if (to.meta.convite || to.meta.aberta) return true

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
  // Entrou pelo link de convite: volta para a tela do convite, que aceita
  // (ou avisa que a pessoa já tem família) e esquece o convite guardado.
  const convite = convitePendente()
  if (convite && familia !== undefined) return `/convite/${convite.codigo}`
  if (familia === null) return to.meta.semFamilia ? true : '/bem-vindo'
  if (to.meta.publica || to.meta.semFamilia) return '/perfis'
  if (to.meta.precisaPerfil && !perfilAtual.value) return '/perfis'
})

export default router
