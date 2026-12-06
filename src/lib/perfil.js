// Opções de avatar (emoji) e cor dos perfis, por grupo. O primeiro de cada
// lista é o escolhido ao criar um perfil novo.
export const GRUPOS_AVATAR = [
  {
    nome: 'Esporte',
    emojis: ['🏋️', '💪', '🏃', '🚴', '🧘', '🤸', '🥊', '⚽', '🏀', '🏐', '🎾', '🏊', '🧗', '🤾', '🏄', '🛹', '🥋', '⛹️'],
  },
  {
    nome: 'Bichos',
    emojis: ['🦁', '🐯', '🦊', '🐼', '🐻', '🐨', '🐸', '🦄', '🐢', '🐬', '🦅', '🐝', '🐱', '🐶', '🦖', '🐙'],
  },
  {
    nome: 'Energia e calma',
    emojis: ['🔥', '⚡', '🌟', '🚀', '👑', '😎', '🎋', '🌅', '🌸', '🍀', '🌊', '🌙'],
  },
]

export const AVATARES = GRUPOS_AVATAR.flatMap((g) => g.emojis)

export const CORES = [
  '#2bff88', // verde neon
  '#9d4dff', // roxo
  '#00e5ff', // ciano
  '#ff3df2', // rosa choque
  '#c6ff00', // limão
  '#ff9f1c', // laranja
  '#ff5c5c', // vermelho
  '#ffd23f', // amarelo
  '#4d7cff', // azul
  '#a8d878', // matcha (tema Bambu)
  '#ddbc78', // areia (tema Bambu)
  '#c0432c', // vermelho torii (tema Sol nascente)
]

export function perfilVazio() {
  return { nome: '', avatar: AVATARES[0], cor: CORES[0] }
}
