<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { CORES, GRUPOS_AVATAR, perfilVazio } from '../lib/perfil'

// Janela para criar ou editar um perfil (nome, emoji e cor) e, na edição,
// apagar. Quem chama faz o salvar e o apagar de verdade.
const props = defineProps({
  // null: perfil novo. Senão, o perfil sendo editado.
  perfil: { type: Object, default: null },
  // Na edição: se esta pessoa pode apagar o perfil.
  podeApagar: { type: Boolean, default: false },
  salvando: { type: Boolean, default: false },
  erro: { type: String, default: '' },
  // Perfil novo: os outros perfis da família, para copiar os treinos.
  outrosPerfis: { type: Array, default: () => [] },
})
const emit = defineEmits(['salvar', 'apagar', 'fechar'])

const editando = !!props.perfil
const dados = ref(
  editando ? { nome: props.perfil.nome, avatar: props.perfil.avatar, cor: props.perfil.cor } : perfilVazio(),
)
const confirmandoApagar = ref(false)

// Perfil novo: como começar os treinos.
// 'sugestao' (treino para iniciantes), 'copia' (de outro perfil) ou 'vazio'.
const inicio = ref('sugestao')
const copiarDe = ref(props.outrosPerfis[0]?.id ?? '')

function salvar() {
  const nome = dados.value.nome.trim()
  if (!nome) return
  if (editando) return emit('salvar', { ...dados.value, nome })
  emit('salvar', {
    ...dados.value,
    nome,
    inicio: inicio.value === 'copia' ? { tipo: 'copia', perfilId: copiarDe.value } : { tipo: inicio.value },
  })
}

function fecharComEsc(e) {
  if (e.key === 'Escape') emit('fechar')
}
onMounted(() => document.addEventListener('keydown', fecharComEsc))
onUnmounted(() => document.removeEventListener('keydown', fecharComEsc))
</script>

<template>
  <div class="fundo" @click.self="emit('fechar')">
    <section class="janela" role="dialog" aria-modal="true" aria-labelledby="titulo-perfil">
      <!-- Confirmação de apagar: troca o conteúdo da janela -->
      <template v-if="confirmandoApagar">
        <span class="avatar-previa" :style="{ background: perfil.cor }">{{ perfil.avatar }}</span>
        <h2 id="titulo-perfil">Apagar {{ perfil.nome }}?</h2>
        <p class="alerta">
          Os <strong>treinos</strong> e o <strong>histórico</strong> de {{ perfil.nome }} também serão apagados,
          para toda a família. Não dá para desfazer.
        </p>
        <p v-if="erro" class="erro">{{ erro }}</p>
        <button class="perigo-cheio" :disabled="salvando" @click="emit('apagar')">
          {{ salvando ? 'Apagando...' : 'Sim, apagar para sempre' }}
        </button>
        <button class="secundario" :disabled="salvando" @click="confirmandoApagar = false">Não, voltar</button>
      </template>

      <form v-else class="formulario" @submit.prevent="salvar">
        <header>
          <h2 id="titulo-perfil">{{ editando ? 'Editar perfil' : 'Novo perfil' }}</h2>
          <button type="button" class="fechar" aria-label="Fechar" @click="emit('fechar')">✕</button>
        </header>

        <div class="previa">
          <span class="avatar-previa" :style="{ background: dados.cor }">{{ dados.avatar }}</span>
          <input
            v-model="dados.nome"
            aria-label="Nome"
            placeholder="Nome"
            maxlength="40"
            required
            :autofocus="!editando"
          />
        </div>

        <fieldset>
          <legend>Cor</legend>
          <div class="opcoes">
            <button
              v-for="c in CORES"
              :key="c"
              type="button"
              class="opcao cor"
              :class="{ ativa: dados.cor === c }"
              :style="{ background: c }"
              :aria-label="`Cor ${c}`"
              :aria-pressed="dados.cor === c"
              @click="dados.cor = c"
            />
          </div>
        </fieldset>

        <fieldset v-for="g in GRUPOS_AVATAR" :key="g.nome">
          <legend>{{ g.nome }}</legend>
          <div class="opcoes">
            <button
              v-for="a in g.emojis"
              :key="a"
              type="button"
              class="opcao"
              :class="{ ativa: dados.avatar === a }"
              :aria-label="`Emoji ${a}`"
              :aria-pressed="dados.avatar === a"
              @click="dados.avatar = a"
            >{{ a }}</button>
          </div>
        </fieldset>

        <fieldset v-if="!editando" class="inicio">
          <legend>Treinos para começar</legend>
          <label class="escolha">
            <input v-model="inicio" type="radio" value="sugestao" />
            <span><strong>🌱 Incluir o treino sugerido</strong>
              <small>Para quem está começando: agachamento, ombro, bíceps, tríceps e abdominal dead bug, com halteres de 2 a 4 kg. Dá para editar tudo depois.</small></span>
          </label>
          <label v-if="outrosPerfis.length" class="escolha">
            <input v-model="inicio" type="radio" value="copia" />
            <span><strong>👨‍👩‍👧 Copiar os treinos de alguém da família</strong>
              <small>Uma cópia: mudar depois não mexe no original.</small></span>
          </label>
          <select v-if="inicio === 'copia'" v-model="copiarDe" aria-label="Copiar os treinos de">
            <option v-for="p in outrosPerfis" :key="p.id" :value="p.id">{{ p.avatar }} {{ p.nome }}</option>
          </select>
          <label class="escolha">
            <input v-model="inicio" type="radio" value="vazio" />
            <span><strong>📝 Preencher manualmente</strong><small>Começa sem treino.</small></span>
          </label>
          <p v-if="inicio === 'sugestao'" class="nota">
            O treino sugerido é só um exemplo de preenchimento. Treinos devem ser sempre indicados por um profissional de educação física.
          </p>
        </fieldset>

        <p v-if="erro" class="erro">{{ erro }}</p>

        <div class="acoes">
          <button type="button" class="secundario" :disabled="salvando" @click="emit('fechar')">Cancelar</button>
          <button type="submit" :disabled="salvando">{{ salvando ? 'Salvando...' : 'Salvar' }}</button>
        </div>

        <template v-if="editando">
          <button
            v-if="podeApagar"
            type="button"
            class="apagar"
            :disabled="salvando"
            @click="confirmandoApagar = true"
          >Apagar perfil</button>
          <p v-else class="nota">Só quem administra a família, ou a própria pessoa do perfil, pode apagá-lo.</p>
        </template>
      </form>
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
  width: min(440px, 100%);
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 20px;
  border-radius: 20px;
  border: 2px solid transparent;
  background:
    linear-gradient(var(--superficie), var(--superficie)) padding-box,
    var(--gradiente) border-box;
  box-shadow: 0 0 40px rgb(var(--roxo-rgb) / 0.3);
  text-align: left;
}
.formulario {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
h2 {
  margin: 0;
  font-size: 1.2rem;
}
button.fechar {
  width: 40px;
  height: 40px;
  padding: 0;
  flex-shrink: 0;
  background: transparent;
  border: 1px solid var(--borda);
  color: var(--texto-suave);
}
.previa {
  display: flex;
  align-items: center;
  gap: 14px;
}
.previa input {
  flex: 1;
  min-width: 0;
}
.avatar-previa {
  width: 72px;
  height: 72px;
  flex-shrink: 0;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 36px;
  border: 3px solid var(--preto);
  box-shadow: 0 0 0 2px var(--verde);
}
fieldset {
  border: none;
  margin: 0;
  padding: 0;
}
legend {
  padding: 0;
  margin-bottom: 8px;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--texto-suave);
}
.opcoes {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
button.opcao {
  width: 44px;
  height: 44px;
  padding: 0;
  border-radius: 50%;
  font-size: 22px;
  font-weight: 400;
  background: var(--preto);
  border: 2px solid transparent;
}
button.opcao.ativa {
  border-color: var(--verde);
  box-shadow: 0 0 12px rgb(var(--verde-rgb) / 0.5);
}
button.opcao.cor.ativa {
  border-color: var(--texto);
}
.inicio {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.escolha {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--borda);
  background: var(--preto);
  cursor: pointer;
}
.escolha:has(input:checked) {
  border-color: var(--verde);
}
.escolha input {
  width: 20px;
  height: 20px;
  margin: 2px 0 0;
  padding: 0;
  flex-shrink: 0;
  accent-color: var(--verde);
  box-shadow: none;
}
.inicio select {
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid var(--borda);
  background: var(--superficie);
  color: var(--texto);
  font-size: 1rem;
}
.escolha span {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.escolha small {
  color: var(--texto-suave);
  font-size: 0.82rem;
  line-height: 1.4;
}
.acoes {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
button.apagar {
  align-self: center;
  background: transparent;
  border: 1px solid var(--perigo);
  color: var(--perigo);
  font-weight: 600;
}
.nota {
  margin: 0;
  line-height: 1.4;
  font-size: 0.85rem;
  color: var(--texto-suave);
  text-align: center;
}
.alerta {
  margin: 0;
  color: var(--texto-suave);
  line-height: 1.5;
  text-align: center;
}
.alerta strong {
  color: var(--texto);
}
.janela > button {
  width: 100%;
}
button.perigo-cheio {
  background: var(--perigo);
  color: var(--preto);
}
</style>
