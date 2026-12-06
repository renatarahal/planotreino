<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import PerfilFormulario from '../components/PerfilFormulario.vue'
import { atualizarPerfil, criarPerfil, definirMeuPerfil, excluirPerfil, listarPerfis } from '../api/perfis'
import { listarTreinos, salvarTreino } from '../api/treinos'
import { copiarTreino, treinoSugerido } from '../lib/treinoInicial'
import { familiaAtual, meuUserId, perfilAtual, sair } from '../session'

const router = useRouter()
const perfis = ref([])
const meuId = ref(null)
const erro = ref('')

// Modo "Editar perfis": tocar num perfil abre o formulário em vez dos treinos.
const modoEdicao = ref(false)
// Formulário aberto: { perfil: null } para criar, { perfil } para editar.
const formulario = ref(null)
const salvandoPerfil = ref(false)
const erroFormulario = ref('')

// Apagar: quem administra a família, ou a própria pessoa do perfil.
function podeApagar(perfil) {
  return familiaAtual.value?.papel === 'admin' || (!!meuId.value && perfil.user_id === meuId.value)
}

function abrirFormulario(perfil = null) {
  erroFormulario.value = ''
  formulario.value = { perfil }
}

async function salvarPerfil(dados) {
  salvandoPerfil.value = true
  erroFormulario.value = ''
  const perfil = formulario.value.perfil
  const { inicio, ...campos } = dados
  let idCriado = null
  try {
    if (perfil) await atualizarPerfil(perfil.id, campos)
    else idCriado = await criarPerfil(campos)
  } catch {
    erroFormulario.value = perfil ? 'Não foi possível salvar o perfil.' : 'Não foi possível criar o perfil.'
    salvandoPerfil.value = false
    return
  }
  if (idCriado) {
    try {
      await prepararTreinos(idCriado, inicio)
    } catch {
      erro.value = `${campos.nome} foi criado, mas não foi possível preparar os treinos. Dá para criar pelo botão + nos treinos.`
    }
  }
  salvandoPerfil.value = false
  // O perfil aberto neste aparelho também muda (nome e avatar na tela de treinos).
  if (perfil && perfilAtual.value?.id === perfil.id) perfilAtual.value = { ...perfilAtual.value, ...campos }
  formulario.value = null
  await carregar()
}

// Perfil novo: treino sugerido, cópia dos treinos de outro perfil ou nada.
async function prepararTreinos(perfilId, inicio) {
  if (inicio?.tipo === 'sugestao') return salvarTreino(perfilId, treinoSugerido())
  if (inicio?.tipo === 'copia' && inicio.perfilId) {
    for (const t of await listarTreinos(inicio.perfilId)) await salvarTreino(perfilId, copiarTreino(t))
  }
}

async function apagarPerfil() {
  const perfil = formulario.value.perfil
  salvandoPerfil.value = true
  erroFormulario.value = ''
  try {
    await excluirPerfil(perfil.id)
  } catch {
    erroFormulario.value = 'Não foi possível apagar o perfil.'
    return
  } finally {
    salvandoPerfil.value = false
  }
  if (perfilAtual.value?.id === perfil.id) perfilAtual.value = null
  formulario.value = null
  await carregar()
}

function tocarPerfil(perfil) {
  if (modoEdicao.value) abrirFormulario(perfil)
  else escolher(perfil)
}

// Logo depois de entrar, quem tem perfil ligado à conta vai direto para ele
// (uma vez por sessão do navegador; "Trocar perfil" volta para cá normalmente).
const CHAVE_AUTO = 'planotreino:perfil-automatico'

async function carregar() {
  try {
    ;[perfis.value, meuId.value] = await Promise.all([listarPerfis(), meuUserId()])
  } catch {
    erro.value = 'Não foi possível carregar os perfis.'
    return
  }
  const meu = perfis.value.find((p) => meuId.value && p.user_id === meuId.value)
  if (meu && !perfilAtual.value && !sessionStorage.getItem(CHAVE_AUTO)) {
    sessionStorage.setItem(CHAVE_AUTO, '1')
    escolher(meu)
  }
}

// Quem ainda não tem perfil ligado à conta: ao tocar num perfil livre, o app
// pergunta uma vez "Este perfil é seu?". "Não" fica lembrado neste aparelho.
const perguntando = ref(null)
const salvandoMeu = ref(false)
const chaveNaoPerguntar = () => `planotreino:nao-perguntar-perfil:${meuId.value}`

function escolher(perfil) {
  const jaTenhoPerfil = perfis.value.some((p) => meuId.value && p.user_id === meuId.value)
  if (meuId.value && !perfil.user_id && !jaTenhoPerfil && !localStorage.getItem(chaveNaoPerguntar())) {
    perguntando.value = perfil
    return
  }
  abrir(perfil)
}

function abrir(perfil) {
  perfilAtual.value = perfil
  router.push('/treinos')
}

async function souEu() {
  const perfil = perguntando.value
  salvandoMeu.value = true
  try {
    await definirMeuPerfil(perfil.id, meuId.value)
    sessionStorage.setItem(CHAVE_AUTO, '1')
  } catch {
    // Não conseguiu ligar: segue para o treino mesmo assim; dá para ligar depois em Família.
  } finally {
    salvandoMeu.value = false
  }
  perguntando.value = null
  abrir({ ...perfil, user_id: meuId.value })
}

function soUsando() {
  localStorage.setItem(chaveNaoPerguntar(), '1')
  const perfil = perguntando.value
  perguntando.value = null
  abrir(perfil)
}

async function sairDaConta() {
  await sair()
  router.push('/login')
}

onMounted(carregar)
</script>

<template>
  <main class="tela">
    <div>
      <p v-if="familiaAtual" class="familia">{{ familiaAtual.nome }}</p>
      <h1>{{ modoEdicao ? 'Editar perfis' : 'Quem vai treinar?' }}</h1>
      <p v-if="modoEdicao" class="dica">Toque no perfil que quer mudar.</p>
    </div>
    <p v-if="erro" class="erro">{{ erro }}</p>

    <ul class="perfis" :class="{ editando: modoEdicao }">
      <li v-for="p in perfis" :key="p.id">
        <button
          class="perfil"
          :aria-label="modoEdicao ? `Editar ${p.nome}` : undefined"
          @click="tocarPerfil(p)"
        >
          <span class="avatar" :style="{ background: p.cor }">
            {{ p.avatar }}
            <span v-if="modoEdicao" class="lapis" aria-hidden="true">✏️</span>
          </span>
          <span class="nome">{{ p.nome }}</span>
          <span v-if="meuId && p.user_id === meuId" class="voce">você</span>
        </button>
      </li>
      <li v-if="!modoEdicao">
        <button class="perfil" @click="abrirFormulario()">
          <span class="avatar adicionar">+</span>
          <span class="nome">Adicionar perfil</span>
        </button>
      </li>
    </ul>

    <PerfilFormulario
      v-if="formulario"
      :key="formulario.perfil?.id ?? 'novo'"
      :perfil="formulario.perfil"
      :pode-apagar="!!formulario.perfil && podeApagar(formulario.perfil)"
      :outros-perfis="perfis"
      :salvando="salvandoPerfil"
      :erro="erroFormulario"
      @salvar="salvarPerfil"
      @apagar="apagarPerfil"
      @fechar="formulario = null"
    />

    <div v-if="perguntando" class="fundo" @click.self="perguntando = null">
      <div class="pergunta" role="dialog" aria-modal="true" aria-labelledby="titulo-pergunta">
        <span class="avatar pequeno" :style="{ background: perguntando.cor }">{{ perguntando.avatar }}</span>
        <h2 id="titulo-pergunta">Este perfil é seu?</h2>
        <p>Se for, o app abre direto em <strong>{{ perguntando.nome }}</strong> quando você entrar.</p>
        <button :disabled="salvandoMeu" @click="souEu">{{ salvandoMeu ? 'Salvando...' : 'Sim, sou eu' }}</button>
        <button class="secundario" :disabled="salvandoMeu" @click="soUsando">Não, só estou usando</button>
      </div>
    </div>

    <div class="rodape">
      <template v-if="modoEdicao">
        <button @click="modoEdicao = false">Pronto</button>
      </template>
      <template v-else>
        <button v-if="perfis.length" class="secundario" @click="modoEdicao = true">✏️ Editar perfis</button>
        <button class="secundario" @click="router.push('/familia')">👨‍👩‍👧 Família</button>
        <button class="secundario" @click="router.push('/novidades')">✨ Novidades</button>
        <button class="secundario" @click="sairDaConta">Sair</button>
      </template>
    </div>
  </main>
</template>

<style scoped>
.familia {
  margin: 0 0 6px;
  font-size: 0.85rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--verde);
}
.perfis {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 28px;
}
.perfil {
  background: none;
  border: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--texto-suave);
  cursor: pointer;
  font-weight: 600;
}
.perfil:hover,
.perfil:focus-visible {
  transform: none;
  box-shadow: none;
  outline: none;
}
.perfil:hover .nome,
.perfil:focus-visible .nome {
  color: var(--verde);
}
.avatar {
  position: relative;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 56px;
  border: 4px solid var(--preto);
  box-shadow: 0 0 0 2px transparent;
  transition: transform 0.2s, box-shadow 0.2s;
}
.perfil:hover .avatar,
.perfil:focus-visible .avatar {
  transform: scale(1.08);
  box-shadow: 0 0 0 3px var(--verde), 0 0 32px rgb(var(--verde-rgb) / 0.5);
}
@media (max-width: 560px) {
  .perfis {
    gap: 20px;
  }
  .avatar {
    width: 96px;
    height: 96px;
    font-size: 44px;
  }
}
.voce {
  margin-top: -6px;
  font-size: 0.75rem;
  color: var(--verde);
}
.fundo {
  position: fixed;
  inset: 0;
  z-index: 10;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgb(var(--preto-rgb) / 0.8);
}
.pergunta {
  width: min(340px, 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 28px 24px;
  border-radius: 20px;
  border: 2px solid transparent;
  background:
    linear-gradient(var(--superficie), var(--superficie)) padding-box,
    var(--gradiente) border-box;
  box-shadow: 0 0 40px rgb(var(--roxo-rgb) / 0.35);
}
.pergunta h2 {
  margin: 0;
  font-size: 1.3rem;
}
.pergunta p {
  margin: 0 0 6px;
  color: var(--texto-suave);
}
.pergunta strong {
  color: var(--verde);
}
.pergunta button {
  width: 100%;
}
.avatar.pequeno {
  width: 72px;
  height: 72px;
  font-size: 34px;
}
.adicionar {
  background: var(--superficie);
  color: var(--roxo);
  border: 2px dashed var(--roxo);
}
.rodape {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}
.dica {
  margin: 0;
  color: var(--texto-suave);
}
/* Modo edição: lápis no canto de cada avatar */
.lapis {
  position: absolute;
  right: -2px;
  bottom: -2px;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 18px;
  background: var(--superficie);
  border: 2px solid var(--verde);
}
.perfis.editando .avatar {
  box-shadow: 0 0 0 2px rgb(var(--verde-rgb) / 0.6);
}
</style>
