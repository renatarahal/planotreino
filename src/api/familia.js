import { supabase } from '../lib/supabase'
import { MODO_DEMO, demo } from '../lib/demo'

// Família de quem está logado: { id, nome, papel } ou null se ainda não tem.
export async function obterMinhaFamilia() {
  if (MODO_DEMO) return demo.obterMinhaFamilia()
  const { data: sessao } = await supabase.auth.getSession()
  const userId = sessao.session?.user.id
  if (!userId) return null

  // As regras de acesso mostram os membros da própria família; filtra a
  // linha de quem está logado.
  const { data, error } = await supabase
    .from('membros')
    .select('papel, familias(id, nome)')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return { id: data.familias.id, nome: data.familias.nome, papel: data.papel }
}

// Cria a família e coloca quem está logado como administrador.
export async function criarFamilia(nome) {
  if (MODO_DEMO) return demo.criarFamilia(nome)
  const { error } = await supabase.rpc('criar_familia', { p_nome: nome })
  if (error) throw error
}

// Pessoas da família: [{ user_id, papel, nome, email, eu, criado_em }]
export async function listarMembros() {
  if (MODO_DEMO) return demo.listarMembros()
  const { data, error } = await supabase.rpc('membros_da_familia')
  if (error) throw error
  return data
}

// Convites ainda válidos (só o administrador enxerga).
export async function listarConvites() {
  if (MODO_DEMO) return demo.listarConvites()
  const { data, error } = await supabase
    .from('convites')
    .select('id, codigo, expira_em')
    .gt('expira_em', new Date().toISOString())
    .order('criado_em', { ascending: false })
  if (error) throw error
  return data
}

// Gera um convite novo e devolve o código.
export async function criarConvite() {
  if (MODO_DEMO) return demo.criarConvite()
  const { data, error } = await supabase.rpc('criar_convite')
  if (error) throw error
  return data
}

export async function cancelarConvite(id) {
  if (MODO_DEMO) return demo.cancelarConvite(id)
  const { error } = await supabase.rpc('cancelar_convite', { p_convite: id })
  if (error) throw error
}

// { familiaNome, valido } ou null se o código não existe. Funciona sem login.
export async function verConvite(codigo) {
  if (MODO_DEMO) return demo.verConvite(codigo)
  const { data, error } = await supabase.rpc('ver_convite', { p_codigo: codigo })
  if (error) throw error
  const linha = data?.[0]
  return linha ? { familiaNome: linha.familia_nome, valido: linha.valido } : null
}

export async function aceitarConvite(codigo) {
  if (MODO_DEMO) return demo.aceitarConvite(codigo)
  const { error } = await supabase.rpc('aceitar_convite', { p_codigo: codigo })
  if (error) throw error
}

export async function definirPapel(userId, papel) {
  if (MODO_DEMO) return demo.definirPapel(userId, papel)
  const { error } = await supabase.rpc('definir_papel', { p_user: userId, p_papel: papel })
  if (error) throw error
}

export async function removerMembro(userId) {
  if (MODO_DEMO) return demo.removerMembro(userId)
  const { error } = await supabase.rpc('remover_membro', { p_user: userId })
  if (error) throw error
}

// Exclui a conta de quem está logado. Se for a única pessoa da família,
// a família vai junto (perfis, treinos e histórico).
export async function excluirMinhaConta() {
  if (MODO_DEMO) return demo.excluirMinhaConta()
  const { error } = await supabase.rpc('excluir_minha_conta')
  if (error) throw error
}

export async function sairDaFamilia() {
  if (MODO_DEMO) return demo.sairDaFamilia()
  const { error } = await supabase.rpc('sair_da_familia')
  if (error) throw error
}
