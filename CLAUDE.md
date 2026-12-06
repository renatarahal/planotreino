# PlanoTreino — Descrição do Projeto

## Visão geral

PlanoTreino (nome na tela: **Plano Treino Yasuragi**; *yasuragi*, 安らぎ, é a paz interior que vem depois do esforço) é um aplicativo web progressivo (PWA) desenvolvido para uma família gerenciar e acompanhar seus treinos de academia em casa. O app roda no navegador e pode ser instalado diretamente no celular como um app nativo, sem passar por loja de aplicativos.

Repositório: https://github.com/renatarahal/planotreino  
App publicado: https://planotreino-yasuragi.vercel.app (o endereço antigo, `planotreino-eight.vercel.app`, redireciona para ele)  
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
| Testes | Vitest, Vue Test Utils, happy-dom, PGlite |
| Hospedagem | Vercel (deploy automático a cada push na branch `main`) |
| Repositório | GitHub (`renatarahal/planotreino`) |

---

## Modelo de acesso

O banco é **por família**. Cada pessoa entra com a **própria conta** e participa de uma família só (tabela `membros`). As regras de acesso (RLS) deixam cada pessoa ver e editar só os dados da própria família.

- **Login:** só **"Entrar com Google"**. O login com código de 6 dígitos por e-mail (`signInWithOtp` + `verifyOtp`) já está pronto no código, mas fica escondido até configurar o envio de e-mail (ver "Pendências" no fim). Para mostrar, ligue `VITE_LOGIN_CODIGO=true`.
- **Sem senha compartilhada:** a antiga conta da família virou a conta Google da Renata, administradora da "Família Rahal". A senha dela foi trocada por uma aleatória que ninguém conhece.
- Quem entra sem família cai em `/bem-vindo` ("Criar sua família"). Para entrar numa família existente, só com o link de convite.

**Configuração do login (feita à mão, por projeto Supabase):**
- Google Cloud: tela de consentimento OAuth (Externo) e um ID do cliente OAuth "Aplicativo da Web", com URI de redirecionamento `https://<projeto>.supabase.co/auth/v1/callback`.
- Supabase > Authentication > Sign In / Providers: Google ligado com Client ID e Secret; "Allow new users to sign up" ligado.
- Supabase > Authentication > URL Configuration: Site URL e Redirect URLs (link do app `/**` e `http://localhost:5173/**`).
- Supabase > Authentication > Emails > Magic Link (só para o login com código, depois de configurar o SMTP): modelo em português mostrando `{{ .Token }}` (o código), não o link.

A chave pública `anon` do Supabase é usada no front-end. A chave `service_role` nunca é exposta.

---

## Ambientes

| | Supabase | Vercel |
|---|---|---|
| Produção | projeto `vdvgpkdbeeitlrzovswg` | deploy da `main` (variáveis do ambiente "Production") |
| Teste | projeto separado `plano-treino-familias` (`ckggkkevgqegyxnpuzdy`) | deploys de outras branches (variáveis do ambiente "Preview", apontando para o projeto de teste) |

Mudanças no banco são rodadas **primeiro no projeto de teste**. O `.env.local` aponta para o projeto de teste enquanto se trabalha numa mudança de banco.

Para montar o projeto de teste com os dados reais: rodar o `schema.sql` antigo (da `main`) no teste, rodar `exportar_dados.sql` na produção (só lê), colar o resultado no `importar_dados.sql` e rodá-lo no teste. Os seeds (`seed_*.sql`) estão desatualizados em relação aos treinos reais.

---

## Variáveis de ambiente

Arquivo `.env.local` (não vai para o Git):

```
VITE_SUPABASE_URL=https://vdvgpkdbeeitlrzovswg.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
VITE_LOGIN_CODIGO=true   # opcional: mostra o login com código por e-mail (exige SMTP)
VITE_EMAIL_CONTATO=...   # opcional: contato mostrado na política de privacidade
VITE_DEMO=true   # opcional, só no npm run dev
```

Arquivo `.env.example` documenta as variáveis sem valores reais.

---

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Roda o app localmente (com `VITE_DEMO=true`, usa o modo demonstração) |
| `npm run build` | Gera a versão de produção em `dist/` |
| `npm run preview` | Serve a versão de produção localmente para testar |
| `npm test` | Roda todos os testes automatizados (uns 10 segundos) |
| `npm run test:watch` | Testes rodando sozinhos a cada arquivo salvo |
| `node scripts/gerar-icones.js` | Regenera os PNGs dos ícones a partir de `public/icon-192.svg` (rodar na raiz do projeto) |

Não há linter. **Antes de entregar uma mudança: `npm test` passando e `npm run build` sem erros.**

### Testes (Vitest)

Ficam em `tests/` e nunca falam com o Supabase: o `vite.config.js` liga o modo demonstração e põe endereço e chave falsos (mesmo com o `.env.local`).

| Pasta | O que testa | Como |
|---|---|---|
| `tests/funcoes/` | Funções de `src/lib` e `frases.js` (blocos, duração, validar exercício, temas) | Vitest puro |
| `tests/telas/` | Telas e componentes (convite, "Este perfil é seu?", seletor de tema) | Vue Test Utils + happy-dom (navegador simulado), dados do modo demonstração |
| `tests/banco/` | `schema.sql` e `testes_acesso.sql` num PostgreSQL de verdade | PGlite (PostgreSQL dentro do Node), com um "Supabase de mentira" (papéis, `auth.users`, `auth.uid()`) |

**No GitHub:** `.github/workflows/testes.yml` roda `npm test` e `npm run build` a cada envio (qualquer branch) e a cada pull request. O resultado aparece como ✓ ou ✗ ao lado do commit e na aba Actions. Não usa nenhum segredo. A Vercel publica mesmo se os testes falharem: rodar `npm test` antes de enviar continua obrigatório.

Regras:
- **Toda funcionalidade nova ganha testes automatizados** (tela, função e, se mexer no banco, `testes_acesso.sql`), e bug corrigido também. Bug: primeiro o teste que falha, depois a correção.
- Mudou regra de acesso ou função do banco: acrescentar o caso em `testes_acesso.sql` (roda no `npm test` e também à mão no Supabase de teste).
- `tests/preparar.js` limpa o `localStorage` antes de cada teste; `tests/telas/ajuda.js` monta uma tela com router (`montar`), zera a sessão (`zerarSessao`) e acha botões pelo texto (`botao`).
- Para simular o navegador: `vi.stubGlobal('navigator', ...)` / `vi.stubGlobal('matchMedia', ...)` (desfeitos sozinhos depois de cada teste).

**Banco de dados:** mudanças no banco não são aplicadas automaticamente. Os arquivos `.sql` são rodados à mão no Supabase (SQL Editor > New query > colar > Run). Ao alterar o schema, atualizar `supabase/schema.sql` e entregar à usuária o SQL da alteração para ela rodar.

---

## Regras de trabalho

- **Push na `main` publica direto em produção** (deploy automático na Vercel). Sempre perguntar antes de dar push.
- Mensagens de commit, textos da interface e nomes no código em **português**.
- **Manter o modo demonstração funcionando:** cada função em `src/api/` tem um desvio `if (MODO_DEMO) return demo.xxx(...)`. Ao criar ou mudar uma função da API, atualizar também `src/lib/demo.js`.
- **Ao mudar colunas de `exercicios`:** atualizar também o snapshot gravado por `finalizar_treino` (em `schema.sql`), o `demo.js` e a exibição no histórico.
- O app é usado principalmente **no celular**: considerar toque, telas estreitas e a seção "Compatibilidade mobile" ao mexer na interface.
- Nunca colocar no repositório o e-mail da conta, senhas ou a chave `service_role`.
- **Novidades:** ao publicar algo que a família vai notar, acrescentar uma entrada no topo de `src/novidades.js` (id novo, data, título e itens curtos em linguagem simples). Ela aparece uma vez na janela "O que há de novo" depois da atualização e sempre em ✨ Novidades.

---

## Estrutura de arquivos

```
api/
  manter-ativo.js      Visita diária ao banco (cron da Vercel) para o Supabase
                       gratuito não pausar o projeto

src/
  api/
    familia.js         Família, membros, convites (criar, ver, aceitar, cancelar),
                       papéis, remover membro e sair da família
    historico.js       Leitura e exclusão do histórico
    perfis.js          Listagem e criação de perfis
    treinos.js         CRUD de treinos e exercícios, marcar feito, finalizar
  components/
    ExercicioCampos.vue  Formulário reutilizável dos campos de um exercício
    JanelaNovidades.vue  "O que há de novo": uma vez depois de atualizar (em App.vue)
    ListaNovidades.vue   Lista de novidades (janela e página)
    AvisoVersao.vue      Faixa "Nova versão disponível · Atualizar" (em App.vue)
    NovoTreinoEscolha.vue Janela do "+" de novo treino: em branco, sugerido ou
                         cópia de um treino de outra pessoa da família
    PerfilFormulario.vue Janela de criar, editar e apagar perfil (nome, emoji, cor);
                         ao criar, escolhe os treinos para começar
    SeletorTema.vue      Janela para escolher o tema do perfil (botão 🎨 nos treinos)
    SugestoesExercicio.vue  Datalists de sugestão (grupos, equipamentos, etc.)
    TreinoEditor.vue     Formulário completo de criação e edição de treino
  lib/
    blocos.js          Agrupa exercícios por bloco e lista nomes dos blocos
    temas.js           Lista de temas (nome, significado, amostra) e aplicarTema
    demo.js            Modo demonstração: dados em localStorage, sem Supabase
    exercicio.js       Constantes, exercício vazio, limpar e validar
    perfil.js          Emojis (por grupo) e cores dos perfis, perfil vazio
    treinoInicial.js   Treino sugerido para iniciantes (com aviso) e copiarTreino
    novidades.js       Quais novidades este aparelho ainda não viu
    pwa.js             Captura beforeinstallprompt, detecta iOS, jaInstalado
    supabase.js        Cria e exporta o cliente Supabase
    tempo.js           Formata duração em ms para texto legível
    versao.js          Confere se há versão nova publicada (/versao.json) e
                       recarrega se uma tela falhar na troca de versão
    uuid.js            Gera UUID compatível com HTTP e HTTPS
  views/
    BoasVindasView.vue "Criar sua família" para quem entrou sem família
    ConviteView.vue    Link de convite /convite/:codigo (com ou sem login)
    FamiliaView.vue    Pessoas da família, convites, meu perfil, sair e excluir conta
                       (botão na tela de perfis)
    PrivacidadeView.vue Política de privacidade (/privacidade, aberta sem login)
    HistoricoView.vue  Calendário e lista de treinos finalizados por perfil
    NovidadesView.vue  Todas as novidades (/novidades, botão na tela de perfis)
    LoginView.vue      Login com Google ou código por e-mail, frase diária
    PerfisView.vue     Tela "Quem vai treinar?" com avatares em círculo
    TreinosView.vue    Abas de treino, checklist, cronômetro, arrastar
  App.vue              Raiz da aplicação (só <RouterView />)
  novidades.js         Lista de novidades do app, da mais nova para a mais antiga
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
  schema.sql           Cria (ou atualiza) todas as tabelas, índices, regras de
                       acesso por família e funções: finalizar_treino (atômica:
                       histórico + desmarca + próximo) e as funções de família
  migracao_familias.sql  Passo 1 da migração de um banco antigo: cria a
                       "Família Rahal" com os perfis existentes (depois, schema.sql)
  testes_acesso.sql    Testes de isolamento entre famílias. SÓ no projeto de
                       teste; desfaz tudo no final (rollback)
  exportar_dados.sql   Gera um JSON com perfis, treinos, exercícios e histórico
                       (rodar na produção; só lê)
  importar_dados.sql   Recebe esse JSON e grava no projeto de teste, mantendo os
                       IDs (só em banco vazio com o schema antigo)
  seed_renata.sql      Treino em Casa da Renata (corpo inteiro, 3×/semana)
  seed_larissa.sql     Treino em Casa da Larissa (pernas e core, sem carga nas mãos)
  seed_christian.sql   Full Body de Readaptação do Christian (semanas 1 a 4)
  atualizar_renata.sql Atualiza treino da Renata com novos exercícios e blocos


.github/workflows/testes.yml  Testes automáticos no GitHub a cada envio

tests/
  funcoes/             Testes das funções (src/lib, frases)
  telas/               Testes das telas no modo demonstração (+ ajuda.js)
  banco/               schema.sql e testes_acesso.sql no PGlite
  preparar.js          Roda antes de cada teste (limpa o localStorage)

scripts/
  gerar-icones.js      Gera os PNGs dos ícones a partir do SVG usando sharp

vercel.json            Rewrite de todas as rotas para index.html (SPA)
```

---

## Banco de dados (schema resumido)

```sql
familias         id, nome, criado_em
membros          familia_id, user_id (único: uma família por pessoa),
                 papel ('admin' | 'membro'), criado_em
convites         id, familia_id, codigo (aleatório), criado_por, expira_em (7 dias)
perfis           id, familia_id (padrão: minha_familia()), user_id (conta ligada,
                 opcional), nome, avatar (emoji), cor (hex), tema ('neon' | 'bambu' | 'sol'),
                 treino_atual_id, criado_em
treinos          id, perfil_id, nome, foco, observacoes, ordem, criado_em
exercicios       id, treino_id, ordem, bloco, nome, grupo_muscular, equipamento,
                 series, repeticoes, carga, descanso_segundos, metodo,
                 observacoes, video_url, feito, criado_em
historico        id, perfil_id, treino_id, treino_nome, iniciado_em,
                 finalizado_em, duracao_segundos, exercicios_feitos,
                 exercicios_total, exercicios (jsonb)
```

A função `finalizar_treino(p_treino, p_proximo, p_duracao_segundos, p_iniciado_em)` roda no banco e executa as três operações atomicamente: grava o histórico com snapshot dos exercícios, desmarca todos os checkboxes e atualiza `treino_atual_id` no perfil.

**Regras de acesso por família:** `perfis` filtra por `familia_id = minha_familia()`; apagar um perfil (leva junto treinos e histórico) só pode quem administra a família ou a própria pessoa ligada ao perfil. `treinos`, `exercicios` e `historico` não têm `familia_id`: chegam à família pelo perfil, via `perfil_da_minha_familia()` e `treino_da_minha_familia()`. Essas funções auxiliares são `security definer` para as regras não dependerem delas mesmas. `familias`, `membros` e `convites` só podem ser lidas direto (e o nome da família alterado pelo admin); qualquer mudança passa pelas funções abaixo. Um gatilho em `perfis` (`checar_perfil`) garante que o treino da vez é do próprio perfil e que a conta ligada é da mesma família.

**Funções de família** (chamadas com `supabase.rpc`): `criar_familia(nome)`, `criar_convite()` (só admin), `cancelar_convite(id)`, `ver_convite(codigo)` (liberada também sem login), `aceitar_convite(codigo)`, `definir_papel(user, papel)`, `remover_membro(user)`, `sair_da_familia()`, `membros_da_familia()` (pessoas com nome e e-mail da conta), `excluir_minha_conta()` (apaga a conta em `auth.users`; se for a única pessoa, a família vai junto; a última pessoa administradora precisa antes passar o cargo). A família nunca fica sem administrador.

**Convite no front-end:** a tela Família gera o link `/convite/<codigo>` e abre o compartilhar do celular (ou copia). Quem abre sem login toca em "Entrar para aceitar"; o código fica guardado em `localStorage` (`planotreino:convite`) porque o login com Google sai do app e volta na página inicial, e a guarda do router leva a pessoa de volta ao convite depois do login.

---

## Design system

**Temas por perfil.** Cada perfil escolhe um tema (botão 🎨 na tela de treinos), salvo na coluna `perfis.tema`. O tema vai em `<html data-tema="...">` e troca as variáveis CSS (`style.css`); sem perfil escolhido, fica o último tema usado no aparelho (`planotreino:tema`). Temas: **Neon** (padrão, energia), **Bambu** 竹 (constância: verde matcha e areia, escuro) e **Sol nascente** 日の出 (recomeço: claro, vermelho de torii e índigo). Os nomes `--verde` e `--roxo` vêm do Neon: nos outros temas são o destaque principal e o secundário. Para transparências, usar as versões `-rgb`: `rgb(var(--verde-rgb) / 0.2)`. Nunca escrever cores fixas nas telas; ao criar tema novo, incluir em `style.css`, `src/lib/temas.js` e no `check` de `perfis.tema` em `schema.sql`.

Paleta do tema Neon (o padrão), em variáveis CSS globais:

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
- Login com Google (código por e-mail pronto, mas escondido). Cada pessoa tem a própria conta.
- Família: criar família, convidar por link (só o admin), papéis admin/membro, remover pessoa, sair da família, excluir a conta. Tela Família pelo botão na tela de perfis.
- Política de privacidade em `/privacidade`, aberta sem login.
- Frase motivacional zoeira que muda todo dia (30 frases), igual para toda a família.
- Modo demonstração para desenvolvimento local: `VITE_DEMO=true`, senha `treino123`, dados em localStorage, sem Supabase.
- Guardas de navegação no router: redireciona para login se não autenticado, para perfis se não houver perfil selecionado.

### Tela de perfis (estilo Netflix)
- Círculos com avatar (emoji), cor de fundo personalizada e nome.
- 46 emojis em grupos (Esporte, Bichos, Energia e calma) e 12 cores, em `src/lib/perfil.js`.
- Perfil escolhido salvo em localStorage, persiste entre sessões.
- Botão "Adicionar perfil" ao lado dos existentes.
- Ao criar um perfil, escolhe os treinos para começar: **treino sugerido** (padrão; corpo inteiro com halteres de 2 a 4 kg: agachamento, ombro, bíceps, tríceps e abdominal dead bug), **copiar os treinos** de alguém da família, ou **preencher manualmente**. O treino sugerido leva nas observações o aviso de que é só um exemplo e que treinos devem ser indicados por um profissional.
- "✏️ Editar perfis": tocar num perfil abre a janela para mudar nome, emoji e cor. Na mesma janela, "Apagar perfil" pede confirmação (avisa que treinos e histórico vão junto); o botão só aparece para quem administra ou para a pessoa do perfil.
- Botão "Sair" desloga e limpa o perfil salvo.

### Tela de treinos
- Frase motivacional diária logo abaixo do nome do perfil.
- Botões de navegação com ícone SVG (histórico, tema 🎨, trocar perfil).
- Botão de instalar o PWA: verde no Android (abre diálogo nativo), roxo no iPhone (mostra instrução do Safari). Some após instalar.
- **Abas:** uma por treino (A, B, C…). A aba "da vez" tem etiqueta verde. Botão `+` cria novo treino: em branco, o treino sugerido para iniciantes, ou cópia de um treino de outra pessoa da família (a cópia tem ids novos; mudar depois não mexe no original). O escolhido abre no editor e só é salvo ao tocar em Salvar.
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
- **Novidades:** `src/novidades.js` lista o que mudou. A janela "🎉 O que há de novo" aparece uma vez, já dentro do app (não no login, convite, privacidade ou "Criar sua família"), com as entradas mais novas do que a última vista (`planotreino:novidades-vistas` no `localStorage`). Quem acabou de instalar não vê. A página `/novidades` mostra tudo.
- **Versão nova:** cada build grava a versão (commit da Vercel ou hora do build) dentro do app (`__VERSAO__`) e em `/versao.json` (plugin em `vite.config.js`; `vercel.json` manda não guardar esse arquivo em cache). Ao voltar para o app (`visibilitychange`) e a cada meia hora, `src/lib/versao.js` compara as duas; se mudou, aparece a faixa "✨ Nova versão disponível · Atualizar". Só confere no build de produção. Se uma tela não carregar porque a versão mudou (arquivo antigo apagado), o `router.onError` em `main.js` recarrega direto na tela pedida, uma vez só (sem loop).

### Compatibilidade mobile
- `100dvh` para descontar a barra do navegador no celular.
- Área de toque mínima de 44px nos checkboxes.
- Hover e fundo fixo desabilitados em dispositivos sem mouse (`@media (hover: none)`).
- `touch-action: none` na alça de arrastar para não rolar a página ao arrastar.
- `-webkit-tap-highlight-color: transparent` para remover o flash ao tocar.
- Grade do formulário com colunas de 140px mínimo, adaptável a qualquer largura.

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

## Migração para várias famílias (concluída e publicada em 2026-12-06)

Decisões: login com Google e com código de 6 dígitos por e-mail (não link mágico, que no iPhone abre no Safari e não no app instalado); convite por link compartilhável (WhatsApp), válido por 7 dias; só o administrador convida; uma família por pessoa; perfis continuam existindo e podem ou não estar ligados a uma conta.

Etapas, todas ✅:
1. Ambiente de teste (Supabase de teste, variáveis "Preview" na Vercel).
2. Banco por família: `familias`, `membros`, `convites`, regras de acesso, migração dos dados (`migracao_familias.sql` e depois `schema.sql`), testes (`testes_acesso.sql`).
3. Login com Google (a conta antiga foi reconhecida pelo mesmo e-mail).
4. Telas para criar família, gerar link de convite e entrar por convite.
5. Perfis, treinos e histórico filtrados pela família. Perfil ligado à conta: escolhido em Família > Meu perfil ou pela pergunta "Este perfil é seu?"; logo após entrar, o app abre direto nele (uma vez por sessão, `planotreino:perfil-automatico` no `sessionStorage`).
6. Política de privacidade e "Excluir minha conta".
7. Produção migrada e publicada: backup antes, banco migrado sem perda de dados, Google ligado no Supabase de produção (cadastros liberados), tela de consentimento do Google Cloud publicada, endereço novo `planotreino-yasuragi.vercel.app`, senha compartilhada fechada (sessões antigas encerradas) e `VITE_FAMILY_EMAIL` removido da Vercel.

A branch `multi-familia` era a de desenvolvimento dessa migração; hoje está igual à `main`.

## Supabase ativo (plano gratuito)

O Supabase gratuito pausa o projeto depois de uns 7 dias sem uso. Todo dia, às 12h UTC, a Vercel chama `/api/manter-ativo` (`crons` no `vercel.json`, só na produção), que chama a função `public.ping()` do banco (só devolve a hora; liberada sem login). Para conferir: Vercel > projeto > Logs, filtrar por `/api/manter-ativo`, ou Settings > Cron Jobs. O `rewrites` do `vercel.json` não manda `/api/...` para o `index.html`. O projeto de teste não tem visita diária: se pausar, reativar no painel do Supabase.

## Pendências

- **Login com código por e-mail:** configurar um serviço de envio próprio (SMTP; ex.: Gmail com senha de app, ou Resend) em Supabase > Authentication > Emails. O envio padrão do Supabase só manda para a equipe do projeto e tem limite baixo. Depois, trocar o modelo Magic Link para mostrar `{{ .Token }}` (o código) e ligar `VITE_LOGIN_CODIGO=true` na Vercel (Production). Fazer primeiro no projeto de teste.
- **iPhone:** o login com Google no app instalado no iPhone não foi testado (não há iPhone para testar). Se o Google abrir fora do app e não voltar logado, o código por e-mail é a saída.
- **Contato na política de privacidade (opcional):** cadastrar `VITE_EMAIL_CONTATO` na Vercel (Production).
- **Testes do fluxo completo (opcional):** Playwright no modo demonstração.
