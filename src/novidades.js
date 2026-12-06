// Novidades do app, da mais nova para a mais antiga. Aparecem uma vez numa
// janela depois de atualizar (ver src/lib/novidades.js) e sempre na página
// /novidades.
//
// Ao publicar algo que a família vai notar, acrescente uma entrada NO TOPO,
// com um id novo (data + letra, se houver mais de uma no mesmo dia).
// Texto curto, em linguagem simples, sem termos técnicos.
export const NOVIDADES = [
  {
    id: '2026-12-06c',
    data: '2026-12-06',
    titulo: 'Novidades da versão',
    itens: [
      '✨ Quando sair uma versão nova, aparece o aviso "Nova versão disponível": é só tocar em Atualizar.',
      '📣 Esta janela: depois de cada atualização, mostra o que mudou. Todas as novidades ficam em "✨ Novidades", na tela de perfis.',
    ],
  },
  {
    id: '2026-12-06b',
    data: '2026-12-06',
    titulo: 'Perfis e treinos',
    itens: [
      '✏️ Editar perfis: troque nome, emoji e cor. Agora com muito mais emojis e cores.',
      '🗑️ Apagar perfil, com confirmação. Só quem administra a família ou a própria pessoa pode apagar.',
      '🌱 Treino sugerido para quem está começando: corpo inteiro com halteres leves (2 a 4 kg). É só um exemplo: treinos devem ser indicados por um profissional.',
      '👨‍👩‍👧 Copiar o treino de alguém da família, pelo botão + na tela de treinos ou ao criar um perfil.',
    ],
  },
  {
    id: '2026-12-06a',
    data: '2026-12-06',
    titulo: 'Plano Treino Yasuragi',
    itens: [
      '🎨 Temas por perfil: Neon, Bambu 竹 e Sol nascente 日の出 (botão 🎨 nos treinos).',
      '👤 Cada pessoa entra com a própria conta Google e convida a família por link.',
      '🔒 Política de privacidade e opção de excluir a conta, na tela Família.',
    ],
  },
]
