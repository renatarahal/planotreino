<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { listarPerfis } from '../api/perfis'
import { listarTreinos } from '../api/treinos'

// Janela do "+" de novo treino: em branco, treino sugerido ou cópia de um
// treino de outra pessoa da família. Emite 'escolher' com
// { tipo: 'vazio' }, { tipo: 'sugestao' } ou { tipo: 'copia', treino }.
const props = defineProps({
  // Perfil que vai receber o treino (não aparece na lista para copiar).
  perfilId: { type: String, required: true },
})
const emit = defineEmits(['escolher', 'fechar'])

// 'inicio' -> 'pessoas' -> 'treinos'
const passo = ref('inicio')
const perfis = ref([])
const pessoa = ref(null)
const treinosDaPessoa = ref([])
const carregando = ref(false)
const erro = ref('')

async function verPessoas() {
  passo.value = 'pessoas'
  carregando.value = true
  erro.value = ''
  try {
    perfis.value = (await listarPerfis()).filter((p) => p.id !== props.perfilId)
  } catch {
    erro.value = 'Não foi possível carregar a família.'
  } finally {
    carregando.value = false
  }
}

async function verTreinos(p) {
  pessoa.value = p
  passo.value = 'treinos'
  carregando.value = true
  erro.value = ''
  try {
    treinosDaPessoa.value = await listarTreinos(p.id)
  } catch {
    erro.value = 'Não foi possível carregar os treinos.'
  } finally {
    carregando.value = false
  }
}

function fecharComEsc(e) {
  if (e.key === 'Escape') emit('fechar')
}
onMounted(() => document.addEventListener('keydown', fecharComEsc))
onUnmounted(() => document.removeEventListener('keydown', fecharComEsc))
</script>

<template>
  <div class="fundo" @click.self="emit('fechar')">
    <section class="janela" role="dialog" aria-modal="true" aria-labelledby="titulo-novo-treino">
      <header>
        <button v-if="passo !== 'inicio'" type="button" class="voltar" aria-label="Voltar"
          @click="passo = passo === 'treinos' ? 'pessoas' : 'inicio'">‹</button>
        <h2 id="titulo-novo-treino">
          {{ passo === 'inicio' ? 'Novo treino' : passo === 'pessoas' ? 'Copiar de quem?' : `Treinos de ${pessoa.nome}` }}
        </h2>
        <button type="button" class="fechar" aria-label="Fechar" @click="emit('fechar')">✕</button>
      </header>

      <template v-if="passo === 'inicio'">
        <button class="opcao" @click="emit('escolher', { tipo: 'vazio' })">
          <span class="icone">📝</span>
          <span><strong>Em branco</strong><small>Preencher do seu jeito.</small></span>
        </button>
        <button class="opcao" @click="emit('escolher', { tipo: 'sugestao' })">
          <span class="icone">🌱</span>
          <span><strong>Treino sugerido para iniciantes</strong>
            <small>Corpo inteiro com halteres leves (2 a 4 kg). Dá para editar tudo.</small></span>
        </button>
        <button class="opcao" @click="verPessoas">
          <span class="icone">👨‍👩‍👧</span>
          <span><strong>Copiar de alguém da família</strong><small>Uma cópia: mudar depois não mexe no original.</small></span>
        </button>
        <p class="aviso">O treino sugerido é só um exemplo de preenchimento. Treinos devem ser sempre indicados por um profissional de educação física.</p>
      </template>

      <p v-else-if="carregando" class="suave">Carregando...</p>
      <p v-else-if="erro" class="erro">{{ erro }}</p>

      <template v-else-if="passo === 'pessoas'">
        <p v-if="!perfis.length" class="suave">Ainda não há outras pessoas na família.</p>
        <button v-for="p in perfis" :key="p.id" class="opcao" @click="verTreinos(p)">
          <span class="avatar" :style="{ background: p.cor }">{{ p.avatar }}</span>
          <span><strong>{{ p.nome }}</strong></span>
        </button>
      </template>

      <template v-else>
        <p v-if="!treinosDaPessoa.length" class="suave">{{ pessoa.nome }} ainda não tem treinos.</p>
        <button
          v-for="t in treinosDaPessoa"
          :key="t.id"
          class="opcao"
          @click="emit('escolher', { tipo: 'copia', treino: t })"
        >
          <span class="icone">📋</span>
          <span>
            <strong>{{ t.nome }}</strong>
            <small>{{ t.foco ? `${t.foco} · ` : '' }}{{ t.exercicios.length }} exercício(s)</small>
          </span>
        </button>
      </template>
    </section>
  </div>
</template>

<style scoped>
.fundo {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgb(var(--preto-rgb) / 0.82);
}
.janela {
  width: min(420px, 100%);
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 20px;
  border-radius: 20px;
  border: 2px solid transparent;
  background:
    linear-gradient(var(--superficie), var(--superficie)) padding-box,
    var(--gradiente) border-box;
  box-shadow: 0 0 40px rgb(var(--roxo-rgb) / 0.3);
  text-align: left;
}
header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}
h2 {
  flex: 1;
  margin: 0;
  font-size: 1.2rem;
}
button.fechar,
button.voltar {
  width: 40px;
  height: 40px;
  padding: 0;
  flex-shrink: 0;
  background: transparent;
  border: 1px solid var(--borda);
  color: var(--texto-suave);
  font-size: 1.1rem;
}
button.opcao {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 56px;
  padding: 10px 14px;
  border-radius: 14px;
  text-align: left;
  background: var(--preto);
  border: 1px solid var(--borda);
  color: var(--texto);
  font-weight: 400;
}
button.opcao:hover,
button.opcao:focus-visible {
  border-color: var(--verde);
}
button.opcao span:last-child {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
small {
  color: var(--texto-suave);
  font-size: 0.82rem;
}
.icone {
  font-size: 1.5rem;
  flex-shrink: 0;
}
.avatar {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 22px;
}
.aviso {
  margin: 4px 0 0;
  font-size: 0.8rem;
  line-height: 1.45;
  color: var(--texto-suave);
}
.suave {
  margin: 0;
  color: var(--texto-suave);
}
</style>
