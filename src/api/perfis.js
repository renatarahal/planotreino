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

export async function criarPerfil(perfil) {
  if (MODO_DEMO) return demo.criarPerfil(perfil)
  const { error } = await supabase.from('perfis').insert(perfil)
  if (error) throw error
}
