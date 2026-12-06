<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { criarPerfil, definirMeuPerfil, listarPerfis } from '../api/perfis'
import { familiaAtual, meuUserId, perfilAtual, sair } from '../session'

const AVATARES = ['🏋️', '💪', '🏃', '🚴', '🧘', '🤸', '🥊', '⚽', '🦁', '🐯', '🦊', '🐼']
const CORES = ['#2bff88', '#9d4dff', '#00e5ff', '#ff3df2', '#c6ff00', '#ff9f1c']

const router = useRouter()
const perfis = ref([])
const meuId = ref(null)
const erro = ref('')
const adicionando = ref(false)
const novo = ref({ nome: '', avatar: AVATARES[0], cor: CORES[0] })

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

async function salvarNovo() {
  const nome = novo.value.nome.trim()
  if (!nome) return
  try {
    await criarPerfil({ ...novo.value, nome })
  } catch {
    erro.value = 'Não foi possível criar o perfil.'
    return
  }
  adicionando.value = false
  novo.value = { nome: '', avatar: AVATARES[0], cor: CORES[0] }
  await carregar()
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
      <h1>Quem vai treinar?</h1>
    </div>
    <p v-if="erro" class="erro">{{ erro }}</p>

    <ul class="perfis">
      <li v-for="p in perfis" :key="p.id">
        <button class="perfil" @click="escolher(p)">
          <span class="avatar" :style="{ background: p.cor }">{{ p.avatar }}</span>
          <span class="nome">{{ p.nome }}</span>
          <span v-if="meuId && p.user_id === meuId" class="voce">você</span>
        </button>
      </li>
      <li>
        <button class="perfil" @click="adicionando = true">
          <span class="avatar adicionar">+</span>
          <span class="nome">Adicionar perfil</span>
        </button>
      </li>
    </ul>

    <form v-if="adicionando" class="novo" @submit.prevent="salvarNovo">
      <input v-model="novo.nome" placeholder="Nome" maxlength="40" required autofocus />
      <div class="opcoes">
        <button
          v-for="a in AVATARES"
          :key="a"
          type="button"
          class="opcao"
          :class="{ ativa: novo.avatar === a }"
          @click="novo.avatar = a"
        >{{ a }}</button>
      </div>
      <div class="opcoes">
        <button
          v-for="c in CORES"
          :key="c"
          type="button"
          class="opcao cor"
          :class="{ ativa: novo.cor === c }"
          :style="{ background: c }"
          :aria-label="`Cor ${c}`"
          @click="novo.cor = c"
        />
      </div>
      <div class="acoes">
        <button type="button" class="secundario" @click="adicionando = false">Cancelar</button>
        <button type="submit">Salvar</button>
      </div>
    </form>

    <div class="rodape">
      <div v-if="perguntando" class="fundo" @click.self="perguntando = null">
      <div class="pergunta" role="dialog" aria-modal="true" aria-labelledby="titulo-pergunta">
        <span class="avatar pequeno" :style="{ background: perguntando.cor }">{{ perguntando.avatar }}</span>
        <h2 id="titulo-pergunta">Este perfil é seu?</h2>
        <p>Se for, o app abre direto em <strong>{{ perguntando.nome }}</strong> quando você entrar.</p>
        <button :disabled="salvandoMeu" @click="souEu">{{ salvandoMeu ? 'Salvando...' : 'Sim, sou eu' }}</button>
        <button class="secundario" :disabled="salvandoMeu" @click="soUsando">Não, só estou usando</button>
      </div>
    </div>

    <button class="secundario" @click="router.push('/familia')">👨‍👩‍👧 Família</button>
      <button class="secundario" @click="sairDaConta">Sair</button>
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
.novo {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: min(360px, 90vw);
}
.opcoes {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.opcao {
  width: 40px;
  height: 40px;
  padding: 0;
  border-radius: 50%;
  font-size: 20px;
  background: var(--superficie);
  border: 2px solid transparent;
}
.opcao.ativa {
  border-color: var(--verde);
  box-shadow: 0 0 12px rgb(var(--verde-rgb) / 0.5);
}
.rodape {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}
.acoes {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
