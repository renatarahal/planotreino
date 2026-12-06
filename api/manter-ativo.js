// Visita diária ao banco, para o Supabase (plano gratuito) não pausar o
// projeto por falta de uso. A Vercel chama este endereço uma vez por dia
// (agendado em "crons" no vercel.json; só roda na produção).
//
// Chama a função public.ping() do banco, que só devolve a hora: não lê nem
// grava dado nenhum. Usa o endereço e a chave pública que o app já usa
// (variáveis do ambiente da Vercel), então nenhuma chave fica no repositório.
export async function GET() {
  const url = process.env.VITE_SUPABASE_URL
  const chave = process.env.VITE_SUPABASE_ANON_KEY
  if (!url || !chave) {
    return Response.json({ ok: false, erro: 'Faltam as variáveis do Supabase' }, { status: 500 })
  }

  try {
    const resposta = await fetch(`${url}/rest/v1/rpc/ping`, {
      method: 'POST',
      headers: { apikey: chave, Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
      body: '{}',
    })
    if (!resposta.ok) {
      console.error('manter-ativo: o banco respondeu', resposta.status)
      return Response.json({ ok: false, status: resposta.status }, { status: 502 })
    }
    const agora = await resposta.json()
    console.log('manter-ativo: banco respondeu às', agora)
    return Response.json({ ok: true, banco: agora })
  } catch (erro) {
    console.error('manter-ativo: sem resposta do banco', erro)
    return Response.json({ ok: false, erro: 'Sem resposta do banco' }, { status: 502 })
  }
}
