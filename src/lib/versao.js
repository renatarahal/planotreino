import { ref } from 'vue'

// Aviso de versão nova. Cada publicação grava a versão dentro do app
// (__VERSAO__) e no arquivo /versao.json (ver vite.config.js). O app que ficou
// aberto em segundo plano no celular continua com a versão antiga: ao voltar
// para ele, compara as duas e, se mudou, mostra "Nova versão disponível".

export const VERSAO_ATUAL = __VERSAO__

// true quando já existe uma versão publicada mais nova que esta.
export const novaVersao = ref(false)

// Separado para os testes poderem trocar.
export const pagina = {
  recarregar: () => window.location.reload(),
  ir: (endereco) => window.location.assign(endereco),
}

// Sem internet, arquivo faltando (npm run dev) ou resposta estranha: não avisa.
export async function haVersaoNova() {
  try {
    const resposta = await fetch(`/versao.json?t=${Date.now()}`, { cache: 'no-store' })
    if (!resposta.ok) return false
    const { versao } = await resposta.json()
    return typeof versao === 'string' && versao !== VERSAO_ATUAL
  } catch {
    return false
  }
}

export async function conferirVersao() {
  if (novaVersao.value) return true
  novaVersao.value = await haVersaoNova()
  return novaVersao.value
}

const MEIA_HORA = 30 * 60 * 1000

// Confere ao voltar para o app (celular tira do segundo plano) e, com ele
// aberto, a cada meia hora. Devolve uma função que para de conferir.
export function vigiarVersao() {
  const aoVoltar = () => {
    if (document.visibilityState === 'visible') conferirVersao()
  }
  document.addEventListener('visibilitychange', aoVoltar)
  const relogio = setInterval(conferirVersao, MEIA_HORA)
  return () => {
    document.removeEventListener('visibilitychange', aoVoltar)
    clearInterval(relogio)
  }
}

// O app antigo aberto tenta carregar uma tela que a versão nova já trocou:
// os navegadores dão mensagens diferentes para isso.
export function ehErroDeVersao(erro) {
  const texto = String(erro?.message ?? erro ?? '')
  return /dynamically imported module|Importing a module script failed|Failed to fetch module|Unable to preload CSS/i.test(
    texto,
  )
}

const CHAVE_RECARREGOU = 'planotreino:recarregou-por-versao'

// Recarrega uma vez só para pegar a versão nova, indo direto para a tela que
// a pessoa tentou abrir (destino). Se acabou de recarregar por isso e o erro
// continua, não recarrega de novo (evita ficar em loop).
export function recarregarParaVersaoNova(destino) {
  const ultima = Number(sessionStorage.getItem(CHAVE_RECARREGOU) || 0)
  if (Date.now() - ultima < 10000) return false
  sessionStorage.setItem(CHAVE_RECARREGOU, String(Date.now()))
  if (destino) pagina.ir(destino)
  else pagina.recarregar()
  return true
}
