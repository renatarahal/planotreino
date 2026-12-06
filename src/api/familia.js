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
