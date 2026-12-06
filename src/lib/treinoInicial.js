import { CAMPOS_EXERCICIO } from './exercicio'
import { novoId } from './uuid'

// Formas de começar os treinos de um perfil novo ou de um treino novo.

// Vai nas observações do treino sugerido: é só um exemplo de preenchimento.
export const AVISO_SUGESTAO =
  '⚠️ Este treino é só uma sugestão de preenchimento, para servir de exemplo. ' +
  'Treinos devem ser sempre indicados por um profissional de educação física. ' +
  'Comece com pouco peso (2 a 4 kg), faça os movimentos devagar e pare se sentir dor.'

const EXERCICIOS_SUGERIDOS = [
  {
    bloco: 'Aquecimento',
    nome: 'Marcha no lugar',
    grupo_muscular: 'Cardio',
    equipamento: 'Peso corporal',
    series: 1,
    repeticoes: '2 min',
    descanso_segundos: 30,
    observacoes: 'Ritmo leve, só para aquecer.',
  },
  {
    bloco: 'Treino principal',
    nome: 'Agachamento com halter',
    grupo_muscular: 'Quadríceps',
    equipamento: 'Halteres',
    series: 3,
    repeticoes: '12',
    carga: '2 a 4 kg',
    descanso_segundos: 60,
    observacoes: 'Segure o halter junto ao peito. Desça como se fosse sentar numa cadeira, joelhos na direção dos pés.',
  },
  {
    bloco: 'Treino principal',
    nome: 'Desenvolvimento de ombros com halteres',
    grupo_muscular: 'Ombros',
    equipamento: 'Halteres',
    series: 3,
    repeticoes: '10',
    carga: '2 kg',
    descanso_segundos: 60,
    observacoes: 'Sentado, costas apoiadas. Empurre os halteres para cima sem travar os cotovelos.',
  },
  {
    bloco: 'Treino principal',
    nome: 'Rosca bíceps com halteres',
    grupo_muscular: 'Bíceps',
    equipamento: 'Halteres',
    series: 3,
    repeticoes: '12',
    carga: '2 a 4 kg',
    descanso_segundos: 60,
    observacoes: 'Cotovelos parados junto ao corpo. Suba e desça devagar.',
  },
  {
    bloco: 'Treino principal',
    nome: 'Tríceps francês com halter',
    grupo_muscular: 'Tríceps',
    equipamento: 'Halteres',
    series: 3,
    repeticoes: '12',
    carga: '2 a 4 kg',
    descanso_segundos: 60,
    observacoes: 'Um halter com as duas mãos atrás da cabeça. Estique os braços para cima, cotovelos apontando para a frente.',
  },
  {
    bloco: 'Treino principal',
    nome: 'Abdominal dead bug',
    grupo_muscular: 'Abdômen',
    equipamento: 'Colchonete',
    series: 3,
    repeticoes: '10 cada lado',
    descanso_segundos: 45,
    observacoes: 'Deitado de costas, lombar encostada no chão. Estique braço e perna opostos, devagar.',
  },
]

function exercicioCompleto(ex, i) {
  return {
    ...Object.fromEntries(CAMPOS_EXERCICIO.map((c) => [c, ex[c] ?? null])),
    id: novoId(),
    ordem: i,
    feito: false,
  }
}

// Treino simples de corpo inteiro para quem está começando e tem só halteres leves.
export function treinoSugerido(ordem = 0) {
  return {
    id: novoId(),
    nome: 'Treino Iniciante',
    foco: 'Corpo inteiro com halteres leves (sugestão)',
    observacoes: AVISO_SUGESTAO,
    ordem,
    exercicios: EXERCICIOS_SUGERIDOS.map(exercicioCompleto),
  }
}

// Cópia de um treino de outro perfil: ids novos e nada marcado como feito.
// Editar a cópia depois não mexe no treino original.
export function copiarTreino(treino, ordem = treino.ordem ?? 0) {
  return {
    id: novoId(),
    nome: treino.nome,
    foco: treino.foco ?? null,
    observacoes: treino.observacoes ?? null,
    ordem,
    exercicios: (treino.exercicios ?? []).map(exercicioCompleto),
  }
}
