# PlanoTreino — Descrição do Projeto

## Visão geral

PlanoTreino é um aplicativo web progressivo (PWA) desenvolvido para uma família gerenciar e acompanhar seus treinos de academia em casa. O app roda no navegador e pode ser instalado diretamente no celular como um app nativo, sem passar por loja de aplicativos.

Repositório: https://github.com/renatarahal/planotreino  
App publicado: https://planotreino-eight.vercel.app  
Banco de dados: Supabase (PostgreSQL), projeto `vdvgpkdbeeitlrzovswg`, região East US (Ohio)

---

## Stack tecnológica

| Camada | Tecnologia |
|---|---|
| Framework front-end | Vue 3 (Composition API, `<script setup>`) |
| Build | Vite 8 |
| Roteamento | Vue Router 5 |
| Banco de dados | Supabase (PostgreSQL com RLS) |
| Arrastar e soltar | vue-draggable-plus (SortableJS) |
| Geração de ícones | sharp (script de build) |
| Hospedagem | Vercel (deploy automático a cada push na branch `main`) |
| Repositório | GitHub (`renatarahal/planotreino`) |

---

## Modelo de acesso

O app usa **uma única conta no Supabase Auth** compartilhada pela família. A tela de login pede só a senha. O e-mail da conta fica em `VITE_FAMILY_EMAIL` no `.env.local` e nunca vai para o repositório.

As tabelas do banco têm **Row Level Security (RLS)** habilitado com políticas que liberam acesso completo para qualquer usuário autenticado (`to authenticated`). A chave pública `anon` do Supabase é usada no front-end. A chave `service_role` nunca é exposta.

Novos cadastros estão desabilitados em **Authentication > Sign In / Providers**, impedindo que estranhos criem contas.

---

## Variáveis de ambiente

Arquivo `.env.local` (não vai para o Git):

```
VITE_SUPABASE_URL=https://vdvgpkdbeeitlrzovswg.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
VITE_FAMILY_EMAIL=renata.rahal.22@gmail.com
VITE_DEMO=true   # opcional, só no npm run dev
```

Arquivo `.env.example` documenta as variáveis sem valores reais.

---

## Estrutura de arquivos

```
src/
  api/
    historico.js       Leitura e exclusão do histórico
    perfis.js          Listagem e criação de perfis
    treinos.js         CRUD de treinos e exercícios, marcar feito, finalizar
  components/
    ExercicioCampos.vue  Formulário reutilizável dos campos de um exercício
    SugestoesExercicio.vue  Datalists de sugestão (grupos, equipamentos, etc.)
    TreinoEditor.vue     Formulário completo de criação e edição de treino
  lib/
    blocos.js          Agrupa exercícios por bloco e lista nomes dos blocos
    demo.js            Modo demonstração: dados em localStorage, sem Supabase
    exercicio.js       Constantes, exercício vazio, limpar e validar
    pwa.js             Captura beforeinstallprompt, detecta iOS, jaInstalado
    supabase.js        Cria e exporta o cliente Supabase
    tempo.js           Formata duração em ms para texto legível
    uuid.js            Gera UUID compatível com HTTP e HTTPS
  views/
    HistoricoView.vue  Calendário e lista de treinos finalizados por perfil
    LoginView.vue      Tela de senha com frase motivacional diária
    PerfisView.vue     Tela "Quem vai treinar?" com avatares em círculo
    TreinosView.vue    Abas de treino, checklist, cronômetro, arrastar
  App.vue              Raiz da aplicação (só <RouterView />)
  frases.js            30 frases motivacionais com seleção por data
  main.js              Monta o app com Vue Router
  router/index.js      Rotas e guardas de navegação
  session.js           Login, logout, perfil atual em localStorage
  style.css            Design system global (variáveis CSS, reset, componentes)

public/
  favicon.svg          Ícone do site no navegador
  icon-192.svg         Fonte SVG do ícone do app
  icon-192.png         Ícone PWA 192×192
  icon-512.png         Ícone PWA 512×512
  apple-touch-icon.png Ícone para "Adicionar à Tela de Início" no iPhone
  manifest.json        Manifesto PWA (nome, cores, ícones, display standalone)
  sw.js                Service worker (cache offline, fallback para offline.html)
  offline.html         Tela exibida quando o app está sem conexão

supabase/
  schema.sql           Cria todas as tabelas, índices, políticas RLS e a função
                       finalizar_treino (atômica: histórico + desmarca + próximo)
  seed_renata.sql      Treino em Casa da Renata (corpo inteiro, 3×/semana)
  seed_larissa.sql     Treino em Casa da Larissa (pernas e core, sem carga nas mãos)
  seed_christian.sql   Full Body de Readaptação do Christian (semanas 1 a 4)
  atualizar_renata.sql Atualiza treino da Renata com novos exercícios e blocos

scripts/
  gerar-icones.js      Gera os PNGs dos ícones a partir do SVG usando sharp

vercel.json            Rewrite de todas as rotas para index.html (SPA)
```

---

## Banco de dados (schema resumido)

```sql
perfis           id, nome, avatar (emoji), cor (hex), treino_atual_id, criado_em
treinos          id, perfil_id, nome, foco, observacoes, ordem, criado_em
exercicios       id, treino_id, ordem, bloco, nome, grupo_muscular, equipamento,
                 series, repeticoes, carga, descanso_segundos, metodo,
                 observacoes, video_url, feito, criado_em
historico        id, perfil_id, treino_id, treino_nome, iniciado_em,
                 finalizado_em, duracao_segundos, exercicios_feitos,
                 exercicios_total, exercicios (jsonb)
```

A função `finalizar_treino(p_treino, p_proximo, p_duracao_segundos, p_iniciado_em)` roda no banco e executa as três operações atomicamente: grava o histórico com snapshot dos exercícios, desmarca todos os checkboxes e atualiza `treino_atual_id` no perfil.

---

## Design system

Paleta de cores definida em variáveis CSS globais:

| Variável | Valor | Uso |
|---|---|---|
| `--preto` | `#07070d` | Fundo da página |
| `--superficie` | `#14141f` | Cards e inputs |
| `--borda` | `#2a2a3d` | Bordas sutis |
| `--texto` | `#f4f4ff` | Texto principal |
| `--texto-suave` | `#a6a6c2` | Texto secundário |
| `--verde` | `#2bff88` | Destaque principal, checkboxes feitos |
| `--roxo` | `#9d4dff` | Destaque secundário, métodos |
| `--gradiente` | verde → roxo 135° | Botões primários, logo, barra de progresso |

Fundo da página: dois brilhos radiais, um verde no canto superior esquerdo e um roxo no canto inferior direito, sobre o preto.

Tipografia: `system-ui` com hierarquia definida por peso e tamanho, sem fontes externas.

Botões primários: arredondados (border-radius 999px), gradiente verde-roxo, cor do texto `--preto`. Hover com `translateY(-1px)` e sombra roxa. No celular, sem efeito hover, com `scale(0.97)` ao toque.

Inputs: fundo `--superficie`, borda `--borda`, foco com borda verde e glow.

---

## Funcionalidades implementadas

### Autenticação
- Tela de login com senha única da família.
- Frase motivacional zoeira que muda todo dia (30 frases), igual para toda a família.
- Modo demonstração para desenvolvimento local: `VITE_DEMO=true`, senha `treino123`, dados em localStorage, sem Supabase.
- Guardas de navegação no router: redireciona para login se não autenticado, para perfis se não houver perfil selecionado.

### Tela de perfis (estilo Netflix)
- Círculos com avatar (emoji), cor de fundo personalizada e nome.
- 12 emojis e 6 cores disponíveis no cadastro.
- Perfil escolhido salvo em localStorage, persiste entre sessões.
- Botão "Adicionar perfil" ao lado dos existentes.
- Botão "Sair" desloga e limpa o perfil salvo.

### Tela de treinos
- Frase motivacional diária logo abaixo do nome do perfil.
- Botões de navegação com ícone SVG (histórico, trocar perfil).
- Botão de instalar o PWA: verde no Android (abre diálogo nativo), roxo no iPhone (mostra instrução do Safari). Some após instalar.
- **Abas:** uma por treino (A, B, C…). A aba "da vez" tem etiqueta verde. Botão `+` cria novo treino.
- **Bloco / seção:** exercícios agrupados visualmente por bloco (ex.: Aquecimento, Treino Principal, Complementar). Título do bloco em verde maiúsculo antes de cada grupo.
- **Checklist:** checkbox ao lado de cada exercício, salvo no Supabase na hora. Barra de progresso mostra "X de Y".
- **Arrastar:** alça ⠿ em cada card para reordenar dentro do bloco ou mover para outro bloco. Funciona com toque no celular. Nova ordem salva no Supabase ao soltar.
- **Editar exercício:** botão ✏️ em cada card abre o formulário daquele exercício dentro do próprio card, sem abrir o editor completo do treino.
- **Cronômetro:** botão "▶ Iniciar treino" começa a contar. Barra com o tempo e progresso fica presa no topo da tela enquanto rola. Horário de início salvo em localStorage (continua se recarregar). Botão "Zerar" cancela sem perder checkboxes.
- **Finalizar treino:** desmarca todos os checkboxes, grava no histórico (via função atômica no banco) e passa a etiqueta "da vez" para o próximo treino. Aviso com o tempo total fica na tela até fechar. Se ficar faltando exercícios, pede confirmação.
- **Editor de treino:** campos de nome, foco, observações gerais e lista de exercícios. Cada exercício tem: bloco, nome, séries, repetições, carga, descanso, grupo muscular, equipamento, método, link de vídeo e observações. Sugestões via datalist. Botões ↑ ↓ para reordenar. Ao salvar, exercícios são reagrupados por bloco automaticamente.

### Histórico
- Uma entrada por treino finalizado, com snapshot dos exercícios do dia (nome, bloco, séries, repetições, carga, feito ou pulado).
- Navegação por mês com setas ‹ ›.
- Resumo do mês: dias treinados, número de treinos, tempo total.
- Calendário visual: dias treinados destacados em gradiente verde-roxo. Dia atual com contorno roxo.
- Lista de treinos do mês. Cada item é um `<details>` que ao abrir mostra a lista de exercícios com ✓ para feitos e ○ para pulados, além de séries, repetições e carga.
- Botão "Apagar do histórico" com confirmação.
- Correção de fuso horário: datas convertidas para o horário local do aparelho, para treinos das 23h caírem no dia certo.

### PWA
- `manifest.json` com nome, cores e ícones.
- Ícone 192×192, 512×512 e apple-touch-icon gerados por script com sharp, gradiente verde-roxo.
- Service worker com cache offline. Requisições ao Supabase sempre vão direto para a rede. Fallback para `offline.html` quando sem conexão.
- `theme-color` preto para colorir a barra do navegador no Android.

### Compatibilidade mobile
- `100dvh` para descontar a barra do navegador no celular.
- Área de toque mínima de 44px nos checkboxes.
- Hover e fundo fixo desabilitados em dispositivos sem mouse (`@media (hover: none)`).
- `touch-action: none` na alça de arrastar para não rolar a página ao arrastar.
- `-webkit-tap-highlight-color: transparent` para remover o flash ao tocar.
- Grade do formulário com colunas de 140px mínimo, adaptável a qualquer largura.

---

## Treinos cadastrados

### Renata — "Treino em Casa" (atualizado)
3× por semana | ~30 min | 45s de descanso

- **Aquecimento e Mobilidade (~8 min):** elíptico 5 min, mobilidade de ombros com cabo de vassoura 2×10, mobilidade de quadril (para-brisa ou pêndulo) 2×10.
- **Treino Principal (~18 min):** agachamento livre 3×10, remada sentada no step com elástico 3×10, elevação lateral de ombros 3×10 (halter 2 kg), rosca bíceps alternada 3×10 por braço (halter 2 kg), tríceps acima da cabeça 3×10 (halter 4 kg, duas mãos), panturrilha em pé 3×15.
- **Core e Proteção Lombar (~8 min):** elevação pélvica 3×12, dead bug 3×8 por lado, prancha inclinada nos antebraços 3×15-20s.

### Larissa — "Treino em Casa"
Foco em pernas e core | Sem carga nas mãos | Sem apoio nos punhos

- **Aquecimento e Mobilidade (~10 min):** elíptico 5-10 min (sem apertar as hastes), rotação de ombros com bastão 2×10, mobilidade de quadril 2×10, mobilidade de tornozelo 2×10.
- **Treino Principal (~15 min):** agachamento parcial até a cadeira 3×10, abdução de joelhos sentada com elástico 3×12-15, extensão de joelho com elástico 3×12 por perna, flexão de joelho com elástico 3×12 por perna, elevação de panturrilha sentada 3×15.
- **Complementar (~8 min):** elevação de quadril no solo 3×8-10 (1s isometria), abdominal infra 3×10, prancha nos antebraços 3×20-30s.

### Christian — "Full Body de Readaptação" (Semanas 1-4)
3× por semana | 35-40 min | Baixo impacto e silencioso

- **Aquecimento e Postura:** elíptico leve 5 min, abertura com elástico band pull-apart 2×15 (30s descanso), mobilidade torácica em quatro apoios 2×8 cada lado (contínuo).
- **Força Full Body:** agachamento goblet com kettlebell 3×10-12 (12 kg, progressão para 24 kg), remada nas argolas 3×8-12, levantamento terra com kettlebell 3×12 (12 kg na semana 1, progressão para 24 kg).
- **Complemento e Cardio:** flexão inclinada nas argolas 3×8-10, dead bug 3×8 cada lado (45s descanso), elíptico intervalado 8-10 min (1 min moderado / 1 min leve).

---

## Decisões técnicas relevantes

**Finalização atômica:** a função `finalizar_treino` roda no PostgreSQL com `LANGUAGE plpgsql` e `SECURITY INVOKER`. As três operações (gravar histórico, desmarcar exercícios, atualizar treino da vez) ocorrem numa única transação. Se qualquer parte falhar, nada é gravado.

**Snapshot do histórico:** o campo `exercicios` da tabela `historico` é `jsonb`. Grava uma cópia dos exercícios no momento da finalização, incluindo o campo `feito`. Editar ou apagar o treino depois não altera o histórico.

**Agrupamento por bloco:** a função `agruparPorBloco` em `src/lib/blocos.js` normaliza nomes de blocos (minúsculas, sem espaços extras) para juntar exercícios que pertencem ao mesmo bloco mesmo que a capitalização seja diferente. Exercícios de blocos iguais ficam contíguos na ordem original.

**Fuso horário no histórico:** datas são convertidas com `toLocaleDateString('sv')`, que retorna `YYYY-MM-DD` no fuso local do aparelho. Evita que treinos feitos às 23h apareçam no dia seguinte no calendário.

**Modo demonstração:** controlado por `VITE_DEMO=true` no `.env.local`. O Vite remove o código de demo no build de produção via `import.meta.env.DEV`. A senha `treino123` só existe quando `MODO_DEMO` é verdadeiro, nunca no bundle de produção.

**UUID compatível:** `crypto.randomUUID()` só funciona em HTTPS ou localhost. O helper em `src/lib/uuid.js` usa `crypto.getRandomValues` como fallback, permitindo acesso pelo IP da rede local durante o desenvolvimento.

**Arrastar no celular:** `touch-action: none` na alça ⠿ desabilita o scroll da página ao segurar e arrastar. O SortableJS (via vue-draggable-plus) gerencia os eventos de toque. O arrastar é desabilitado enquanto um exercício está em edição.

---

## Plano futuro (em avaliação)

Migração para múltiplas famílias com:
- Login por Google OAuth (Supabase Auth).
- Tabelas `familias`, `membros` e `convites`.
- Políticas RLS por `familia_id`.
- Fluxo de cadastro de família e convite de membros.
- Script de migração dos dados existentes.
