import { supabase } from '../lib/supabase'
import { MODO_DEMO, demo } from '../lib/demo'

export async function listarPerfis() {
  if (MODO_DEMO) return demo.listarPerfis()
  const { data, error } = await supabase
    .from('perfis')
    .select('id, nome, avatar, cor, user_id, tema')
    .order('criado_em')
  if (error) throw error
  return data
}

// Tema do app para este perfil (ver src/lib/temas.js).
export async function definirTema(perfilId, tema) {
  if (MODO_DEMO) return demo.definirTema(perfilId, tema)
  const { error } = await supabase.from('perfis').update({ tema }).eq('id', perfilId)
  if (error) throw error
}

// Liga o perfil à conta de quem está logado ("este perfil sou eu").
// perfilId null só desliga. Um perfil por conta.
export async function definirMeuPerfil(perfilId, userId) {
  if (MODO_DEMO) return demo.definirMeuPerfil(perfilId, userId)
  const { error: erroDesligar } = await supabase.from('perfis').update({ user_id: null }).eq('user_id', userId)
  if (erroDesligar) throw erroDesligar
  if (!perfilId) return
  const { error } = await supabase.from('perfis').update({ user_id: userId }).eq('id', perfilId)
  if (error) throw error
}

// Muda nome, emoji e cor. Qualquer pessoa da família pode.
export async function atualizarPerfil(perfilId, { nome, avatar, cor }) {
  if (MODO_DEMO) return demo.atualizarPerfil(perfilId, { nome, avatar, cor })
  const { error } = await supabase.from('perfis').update({ nome, avatar, cor }).eq('id', perfilId)
  if (error) throw error
}

// Apaga o perfil, com os treinos e o histórico dele (o banco apaga em cascata).
// O banco só deixa quem administra a família ou a própria pessoa do perfil.
export async function excluirPerfil(perfilId) {
  if (MODO_DEMO) return demo.excluirPerfil(perfilId)
  const { data, error } = await supabase.from('perfis').delete().eq('id', perfilId).select('id')
  if (error) throw error
  // Sem permissão, o banco não dá erro: só não apaga nada.
  if (!data?.length) throw new Error('Sem permissão para apagar este perfil')
}

// Devolve o id do perfil criado.
export async function criarPerfil(perfil) {
  if (MODO_DEMO) return demo.criarPerfil(perfil)
  const { data, error } = await supabase.from('perfis').insert(perfil).select('id').single()
  if (error) throw error
  return data.id
}
