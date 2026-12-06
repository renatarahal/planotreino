import { NOVIDADES } from '../novidades'

// Controla quais novidades (src/novidades.js) este aparelho já viu.
const CHAVE = 'planotreino:novidades-vistas'

// Quem já usava o app antes desta janela existir não tem nada guardado. Para
// não confundir com quem acabou de instalar, olhamos se o aparelho já tinha
// perfil ou tema salvo; nesse caso, conta como visto até esta entrada.
const VISTO_ANTES_DA_JANELA = '2026-12-06a'
const SINAIS_DE_USO = ['planotreino:perfil', 'planotreino:tema']

// Novidades que este aparelho ainda não viu, da mais nova para a mais antiga.
// Quem acabou de instalar não vê nada (não conheceu a versão antiga).
export function novidadesNaoVistas(lista = NOVIDADES) {
  if (!lista.length) return []
  let vista = localStorage.getItem(CHAVE)
  if (!vista) {
    const jaUsava = SINAIS_DE_USO.some((chave) => localStorage.getItem(chave) !== null)
    if (!jaUsava) {
      marcarComoVistas(lista)
      return []
    }
    vista = VISTO_ANTES_DA_JANELA
  }
  const i = lista.findIndex((n) => n.id === vista)
  // Id desconhecido (entrada removida da lista): não mostra nada velho.
  if (i === -1) {
    marcarComoVistas(lista)
    return []
  }
  return lista.slice(0, i)
}

export function marcarComoVistas(lista = NOVIDADES) {
  if (lista.length) localStorage.setItem(CHAVE, lista[0].id)
}

// "2026-12-06" -> "6 de dezembro de 2026"
export function formatarData(data) {
  const [ano, mes, dia] = data.split('-').map(Number)
  return new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })
}
