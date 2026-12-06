import { novoId } from './uuid'

// Modo demonstração: só funciona no `npm run dev` com VITE_DEMO=true no .env.local.
// No build de produção (`npm run build`) fica sempre desligado.
export const MODO_DEMO = import.meta.env.DEV && import.meta.env.VITE_DEMO === 'true'
export const SENHA_DEMO = MODO_DEMO ? 'treino123' : ''

const CHAVE_LOGADO = 'planotreino:demo:logado'
const CHAVE_PERFIS = 'planotreino:demo:perfis'
const CHAVE_FAMILIA = 'planotreino:demo:familia'

const FAMILIA_EXEMPLO = { id: 'demo-familia', nome: 'Família Demo', papel: 'admin' }

const CHAVE_MEMBROS = 'planotreino:demo:membros'
const CHAVE_CONVITES = 'planotreino:demo:convites'

const MEMBROS_EXEMPLO = [
  { user_id: 'demo-eu', papel: 'admin', nome: 'Renata', email: 'renata@exemplo.com', eu: true },
  { user_id: 'demo-u2', papel: 'membro', nome: 'Papai', email: 'papai@exemplo.com', eu: false },
  { user_id: 'demo-u3', papel: 'membro', nome: 'Bia', email: 'bia@exemplo.com', eu: false },
]

function lerMembros() {
  return JSON.parse(localStorage.getItem(CHAVE_MEMBROS) || 'null') ?? MEMBROS_EXEMPLO
}
function gravarMembros(membros) {
  localStorage.setItem(CHAVE_MEMBROS, JSON.stringify(membros))
}
function lerConvites() {
  return JSON.parse(localStorage.getItem(CHAVE_CONVITES) || '[]')
}
function gravarConvites(convites) {
  localStorage.setItem(CHAVE_CONVITES, JSON.stringify(convites))
}
function exigirAdmin() {
  if (demo.obterMinhaFamilia()?.papel !== 'admin') {
    throw new Error('Só quem administra a família pode fazer isso')
  }
}

const PERFIS_EXEMPLO = [
  { id: 'demo-1', nome: 'Renata', avatar: '💪', cor: '#9d4dff' },
  { id: 'demo-2', nome: 'Papai', avatar: '🏋️', cor: '#2bff88' },
  { id: 'demo-3', nome: 'Lucas', avatar: '⚽', cor: '#00e5ff' },
  { id: 'demo-4', nome: 'Bia', avatar: '🤸', cor: '#ff3df2' },
]

export const demo = {
  entrar(senha) {
    if (senha !== SENHA_DEMO) throw new Error('Senha incorreta')
    localStorage.setItem(CHAVE_LOGADO, '1')
  },
  sair() {
    localStorage.removeItem(CHAVE_LOGADO)
  },
  estaLogado() {
    return localStorage.getItem(CHAVE_LOGADO) === '1'
  },

  // Família: começa com a de exemplo. Depois de "Sair da família" fica null,
  // o que leva à tela "Criar sua família" (ou a aceitar um convite).
  obterMinhaFamilia() {
    const salva = localStorage.getItem(CHAVE_FAMILIA)
    return salva === null ? FAMILIA_EXEMPLO : JSON.parse(salva)
  },
  criarFamilia(nome) {
    if (demo.obterMinhaFamilia()) throw new Error('Você já participa de uma família')
    localStorage.setItem(CHAVE_FAMILIA, JSON.stringify({ ...FAMILIA_EXEMPLO, nome: nome.trim() }))
    gravarMembros([{ ...MEMBROS_EXEMPLO[0], papel: 'admin' }])
  },
  listarMembros() {
    return demo.obterMinhaFamilia() ? lerMembros() : []
  },
  listarConvites() {
    const agora = new Date().toISOString()
    return lerConvites().filter((c) => c.expira_em > agora)
  },
  criarConvite() {
    exigirAdmin()
    const codigo = novoId().replaceAll('-', '')
    const expira = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()
    gravarConvites([{ id: novoId(), codigo, expira_em: expira }, ...lerConvites()])
    return codigo
  },
  cancelarConvite(id) {
    exigirAdmin()
    gravarConvites(lerConvites().filter((c) => c.id !== id))
  },
  // No demo os convites são da "Família Demo" (só existe uma família).
  verConvite(codigo) {
    const convite = lerConvites().find((c) => c.codigo === codigo)
    if (!convite) return null
    const nome = JSON.parse(localStorage.getItem(CHAVE_FAMILIA) || 'null')?.nome ?? FAMILIA_EXEMPLO.nome
    return { familiaNome: nome, valido: convite.expira_em > new Date().toISOString() }
  },
  aceitarConvite(codigo) {
    const convite = demo.verConvite(codigo)
    if (!convite?.valido) throw new Error('Convite inválido ou vencido')
    if (demo.obterMinhaFamilia()) return
    localStorage.setItem(CHAVE_FAMILIA, JSON.stringify({ ...FAMILIA_EXEMPLO, nome: convite.familiaNome, papel: 'membro' }))
    gravarMembros([...lerMembros().filter((m) => !m.eu), { ...MEMBROS_EXEMPLO[0], papel: 'membro' }])
  },
  definirPapel(userId, papel) {
    exigirAdmin()
    const membros = lerMembros().map((m) => (m.user_id === userId ? { ...m, papel } : m))
    if (!membros.some((m) => m.papel === 'admin')) {
      throw new Error('A família precisa de pelo menos uma pessoa administradora')
    }
    gravarMembros(membros)
    const eu = membros.find((m) => m.eu)
    localStorage.setItem(CHAVE_FAMILIA, JSON.stringify({ ...demo.obterMinhaFamilia(), papel: eu.papel }))
  },
  removerMembro(userId) {
    exigirAdmin()
    gravarMembros(lerMembros().filter((m) => m.user_id !== userId || m.eu))
  },
  sairDaFamilia() {
    const membros = lerMembros()
    const outrosAdmins = membros.some((m) => !m.eu && m.papel === 'admin')
    if (demo.obterMinhaFamilia()?.papel === 'admin' && !outrosAdmins) {
      throw new Error('Você é a única pessoa administradora. Torne outra pessoa administradora antes de sair')
    }
    gravarMembros(membros.filter((m) => !m.eu))
    localStorage.setItem(CHAVE_FAMILIA, 'null')
  },
  listarPerfis() {
    const salvos = localStorage.getItem(CHAVE_PERFIS)
    return salvos ? JSON.parse(salvos) : PERFIS_EXEMPLO
  },
  definirMeuPerfil(perfilId, userId) {
    const perfis = demo.listarPerfis().map((p) => {
      if (p.id === perfilId) return { ...p, user_id: userId }
      return p.user_id === userId ? { ...p, user_id: null } : p
    })
    localStorage.setItem(CHAVE_PERFIS, JSON.stringify(perfis))
  },
  atualizarPerfil(perfilId, { nome, avatar, cor }) {
    const perfis = demo.listarPerfis().map((p) => (p.id === perfilId ? { ...p, nome, avatar, cor } : p))
    localStorage.setItem(CHAVE_PERFIS, JSON.stringify(perfis))
  },
  // Mesma regra do banco: quem administra a família ou a própria pessoa do perfil.
  excluirPerfil(perfilId) {
    const perfil = demo.listarPerfis().find((p) => p.id === perfilId)
    if (!perfil) return
    if (demo.obterMinhaFamilia()?.papel !== 'admin' && perfil.user_id !== 'demo-eu') {
      throw new Error('Sem permissão para apagar este perfil')
    }
    localStorage.setItem(CHAVE_PERFIS, JSON.stringify(demo.listarPerfis().filter((p) => p.id !== perfilId)))
    // Como no banco: os treinos e o histórico do perfil vão junto.
    gravarTreinos(lerTreinos().filter((t) => t.perfil_id !== perfilId))
    localStorage.setItem(CHAVE_HISTORICO, JSON.stringify(lerHistorico().filter((r) => r.perfil_id !== perfilId)))
    const { [perfilId]: _, ...atuais } = lerAtuais()
    localStorage.setItem(CHAVE_ATUAIS, JSON.stringify(atuais))
  },
  definirTema(perfilId, tema) {
    const perfis = demo.listarPerfis().map((p) => (p.id === perfilId ? { ...p, tema } : p))
    localStorage.setItem(CHAVE_PERFIS, JSON.stringify(perfis))
  },
  excluirMinhaConta() {
    const membros = lerMembros()
    const outros = membros.filter((m) => !m.eu)
    const familia = demo.obterMinhaFamilia()
    if (familia?.papel === 'admin' && outros.length && !outros.some((m) => m.papel === 'admin')) {
      throw new Error('Você é a única pessoa administradora. Torne outra pessoa administradora antes de excluir a conta')
    }
    // Demo: recomeça do zero, como uma conta nova.
    Object.keys(localStorage)
      .filter((k) => k.startsWith('planotreino:'))
      .forEach((k) => localStorage.removeItem(k))
  },
  criarPerfil(perfil) {
    const id = novoId()
    localStorage.setItem(CHAVE_PERFIS, JSON.stringify([...demo.listarPerfis(), { ...perfil, id }]))
    return id
  },

  // Treinos: guardados no navegador como { perfil_id, ...treino, exercicios: [] }
  listarTreinos(perfilId) {
    return lerTreinos()
      .filter((t) => t.perfil_id === perfilId)
      .sort((a, b) => a.ordem - b.ordem)
  },
  obterTreinoAtualId(perfilId) {
    return lerAtuais()[perfilId] ?? null
  },
  salvarTreino(perfilId, treino) {
    const outros = lerTreinos().filter((t) => t.id !== treino.id)
    gravarTreinos([...outros, structuredClone({ ...treino, perfil_id: perfilId })])
  },
  excluirTreino(treinoId) {
    gravarTreinos(lerTreinos().filter((t) => t.id !== treinoId))
  },
  salvarExercicios(treinoId, exercicios) {
    const treinos = lerTreinos()
    const treino = treinos.find((t) => t.id === treinoId)
    if (treino) treino.exercicios = JSON.parse(JSON.stringify(exercicios))
    gravarTreinos(treinos)
  },
  excluirExercicio(exercicioId) {
    const treinos = lerTreinos()
    for (const t of treinos) t.exercicios = t.exercicios.filter((ex) => ex.id !== exercicioId)
    gravarTreinos(treinos)
  },
  marcarExercicio(exercicioId, feito) {
    const treinos = lerTreinos()
    for (const t of treinos) for (const ex of t.exercicios) if (ex.id === exercicioId) ex.feito = feito
    gravarTreinos(treinos)
  },
  finalizarTreino(perfilId, treinoId, proximoId, { duracaoSegundos = null, iniciadoEm = null } = {}) {
    const treinos = lerTreinos()
    const treino = treinos.find((t) => t.id === treinoId)
    const exercicios = treino?.exercicios ?? []
    const registro = {
      id: novoId(),
      perfil_id: perfilId,
      treino_nome: treino?.nome ?? 'Treino',
      iniciado_em: iniciadoEm,
      finalizado_em: new Date().toISOString(),
      duracao_segundos: duracaoSegundos != null && duracaoSegundos <= 86400 ? duracaoSegundos : null,
      exercicios_feitos: exercicios.filter((ex) => ex.feito).length,
      exercicios_total: exercicios.length,
      exercicios: exercicios.map(({ nome, bloco, series, repeticoes, carga, feito }) => ({
        nome, bloco, series, repeticoes, carga, feito,
      })),
    }
    localStorage.setItem(CHAVE_HISTORICO, JSON.stringify([registro, ...lerHistorico()]))
    for (const ex of exercicios) ex.feito = false
    gravarTreinos(treinos)
    localStorage.setItem(CHAVE_ATUAIS, JSON.stringify({ ...lerAtuais(), [perfilId]: proximoId }))
  },
  listarHistorico(perfilId) {
    return lerHistorico()
      .filter((r) => r.perfil_id === perfilId)
      .sort((a, b) => b.finalizado_em.localeCompare(a.finalizado_em))
  },
  excluirRegistro(registroId) {
    localStorage.setItem(CHAVE_HISTORICO, JSON.stringify(lerHistorico().filter((r) => r.id !== registroId)))
  },
}

const CHAVE_TREINOS = 'planotreino:demo:treinos'
const CHAVE_ATUAIS = 'planotreino:demo:atuais'
const CHAVE_HISTORICO = 'planotreino:demo:historico'

function lerHistorico() {
  return JSON.parse(localStorage.getItem(CHAVE_HISTORICO) || '[]')
}

function lerTreinos() {
  return JSON.parse(localStorage.getItem(CHAVE_TREINOS) || '[]')
}
function gravarTreinos(treinos) {
  localStorage.setItem(CHAVE_TREINOS, JSON.stringify(treinos))
}
function lerAtuais() {
  return JSON.parse(localStorage.getItem(CHAVE_ATUAIS) || '{}')
}
