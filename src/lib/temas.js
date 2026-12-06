// Temas que cada perfil pode escolher. As cores ficam em style.css
// (:root[data-tema='...']); aqui ficam o nome, o significado e as cores da
// amostra mostrada no seletor.
//
// Yasuragi (安らぎ) é a paz interior, o alívio que vem depois do esforço.
// Os temas novos seguem essa ideia aplicada ao treino.
export const TEMAS = [
  {
    id: 'neon',
    nome: 'Neon',
    kanji: '',
    significado: 'Energia lá em cima: pra acender e suar a camisa.',
    amostra: { fundo: '#07070d', cor1: '#2bff88', cor2: '#9d4dff' },
  },
  {
    id: 'bambu',
    nome: 'Bambu',
    kanji: '竹',
    significado: 'Constância: o bambu cresce um pouco todo dia, sem pressa, e verga sem quebrar.',
    amostra: { fundo: '#0b110d', cor1: '#a8d878', cor2: '#ddbc78' },
  },
  {
    id: 'sol',
    nome: 'Sol nascente',
    kanji: '日の出',
    significado: 'Recomeço: cada treino é um novo amanhecer, e depois do esforço vem a paz.',
    amostra: { fundo: '#f4ede1', cor1: '#c0432c', cor2: '#2e4d7d' },
  },
]

export const TEMA_PADRAO = 'neon'

export function temaValido(id) {
  return TEMAS.some((t) => t.id === id) ? id : TEMA_PADRAO
}

// Aplica o tema na página e na barra do navegador (Android).
export function aplicarTema(id) {
  const tema = TEMAS.find((t) => t.id === temaValido(id))
  if (tema.id === TEMA_PADRAO) delete document.documentElement.dataset.tema
  else document.documentElement.dataset.tema = tema.id
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema.amostra.fundo)
}
