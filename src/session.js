import { ref, watch } from 'vue'
import { supabase } from './lib/supabase'
import { MODO_DEMO, demo } from './lib/demo'
import { obterMinhaFamilia } from './api/familia'
import { aplicarTema } from './lib/temas'

const CHAVE_PERFIL = 'planotreino:perfil'

// Perfil escolhido na tela "Quem vai treinar?". Fica salvo no navegador.
export const perfilAtual = ref(JSON.parse(localStorage.getItem(CHAVE_PERFIL) || 'null'))

watch(perfilAtual, (perfil) => {
  if (perfil) localStorage.setItem(CHAVE_PERFIL, JSON.stringify(perfil))
  else localStorage.removeItem(CHAVE_PERFIL)
})

// Cada perfil tem o seu tema. Sem perfil escolhido, fica o último usado neste
// aparelho (assim a tela de login não muda de cor de repente).
const CHAVE_TEMA = 'planotreino:tema'
watch(
  () => perfilAtual.value?.tema,
  (tema) => {
    const escolhido = tema ?? localStorage.getItem(CHAVE_TEMA)
    if (tema) localStorage.setItem(CHAVE_TEMA, tema)
    aplicarTema(escolhido)
  },
  { immediate: true },
)

// Família de quem está logado: { id, nome, papel }.
// undefined = ainda não carregada; null = a pessoa ainda não tem família.
export const familiaAtual = ref(undefined)

if (!MODO_DEMO) {
  // Entrou ou saiu (inclusive por sessão vencida): recarrega a família na
  // próxima navegação. Saiu: esquece o perfil, que era de outra conta.
  supabase.auth.onAuthStateChange((evento) => {
    if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT') familiaAtual.value = undefined
    if (evento === 'SIGNED_OUT') perfilAtual.value = null
  })
}

// Convite aberto antes de entrar: guardado para continuar depois do login
// (o Google sai do app e volta na página inicial). { codigo, familiaNome }
const CHAVE_CONVITE = 'planotreino:convite'

export function convitePendente() {
  return JSON.parse(localStorage.getItem(CHAVE_CONVITE) || 'null')
}
export function guardarConvite(codigo, familiaNome) {
  localStorage.setItem(CHAVE_CONVITE, JSON.stringify({ codigo, familiaNome }))
}
export function esquecerConvite() {
  localStorage.removeItem(CHAVE_CONVITE)
}

export async function carregarFamilia({ forcar = false } = {}) {
  if (familiaAtual.value === undefined || forcar) familiaAtual.value = await obterMinhaFamilia()
  return familiaAtual.value
}

// Só no modo demonstração: senha fixa, sem Supabase.
export async function entrarDemo(senha) {
  return demo.entrar(senha)
}

// Abre a tela do Google. Ao voltar, o app recarrega já com a sessão.
export async function entrarComGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${location.origin}/` },
  })
  if (error) throw error
}

// Manda um código de 6 dígitos para o e-mail. Cria a conta se ainda não existir.
export async function enviarCodigo(email) {
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim() })
  if (error) throw error
}

export async function confirmarCodigo(email, codigo) {
  const { error } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: codigo.replace(/\D/g, ''),
    type: 'email',
  })
  if (error) throw error
}

export async function sair() {
  perfilAtual.value = null
  familiaAtual.value = undefined
  sessionStorage.removeItem('planotreino:perfil-automatico')
  if (MODO_DEMO) return demo.sair()
  await supabase.auth.signOut()
}

// Id da conta logada (no demo, um id fixo).
export async function meuUserId() {
  if (MODO_DEMO) return 'demo-eu'
  const { data } = await supabase.auth.getSession()
  return data.session?.user.id ?? null
}

// Depois de excluir a conta: limpa a sessão e tudo que o app guardou no aparelho.
export async function esquecerAparelho() {
  perfilAtual.value = null
  familiaAtual.value = undefined
  if (!MODO_DEMO) await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
  Object.keys(localStorage)
    .filter((k) => k.startsWith('planotreino:'))
    .forEach((k) => localStorage.removeItem(k))
}

export async function estaLogado() {
  if (MODO_DEMO) return demo.estaLogado()
  const { data } = await supabase.auth.getSession()
  return !!data.session
}
