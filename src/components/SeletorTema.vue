<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { definirTema } from '../api/perfis'
import { TEMAS, temaValido } from '../lib/temas'
import { perfilAtual } from '../session'

const emit = defineEmits(['fechar'])
const salvando = ref(false)
const erro = ref('')

function fecharComEsc(e) {
  if (e.key === 'Escape') emit('fechar')
}
onMounted(() => document.addEventListener('keydown', fecharComEsc))
onUnmounted(() => document.removeEventListener('keydown', fecharComEsc))

async function escolher(tema) {
  const perfil = perfilAtual.value
  if (!perfil || salvando.value) return
  const anterior = perfil.tema
  // Troca na hora (o app já muda de cor) e salva em seguida; se falhar, volta.
  perfilAtual.value = { ...perfil, tema: tema.id }
  salvando.value = true
  erro.value = ''
  try {
    await definirTema(perfil.id, tema.id)
  } catch {
    perfilAtual.value = { ...perfilAtual.value, tema: anterior }
    erro.value = 'Não foi possível salvar o tema. Tente de novo.'
  } finally {
    salvando.value = false
  }
}
</script>

<template>
  <div class="fundo" @click.self="emit('fechar')">
    <section class="painel" role="dialog" aria-modal="true" aria-labelledby="titulo-tema">
      <header>
        <h2 id="titulo-tema">Tema de {{ perfilAtual?.nome }}</h2>
        <button class="fechar" aria-label="Fechar" @click="emit('fechar')">✕</button>
      </header>
      <p class="intro">
        <span class="kanji">安らぎ</span> <strong>Yasuragi</strong>: a paz que vem depois do esforço.
        O tema fica salvo neste perfil.
      </p>

      <ul class="temas">
        <li v-for="t in TEMAS" :key="t.id">
          <button
            class="tema"
            :class="{ ativo: temaValido(perfilAtual?.tema) === t.id }"
            :aria-pressed="temaValido(perfilAtual?.tema) === t.id"
            :disabled="salvando"
            @click="escolher(t)"
          >
            <span
              class="amostra"
              :style="{
                background: `radial-gradient(circle at 25% 25%, ${t.amostra.cor1}55, transparent 60%), ${t.amostra.fundo}`,
              }"
              aria-hidden="true"
            >
              <span class="faixa" :style="{ background: `linear-gradient(135deg, ${t.amostra.cor1}, ${t.amostra.cor2})` }" />
            </span>
            <span class="textos">
              <span class="nome">
                {{ t.nome }} <span v-if="t.kanji" class="kanji">{{ t.kanji }}</span>
              </span>
              <span class="significado">{{ t.significado }}</span>
            </span>
            <span v-if="temaValido(perfilAtual?.tema) === t.id" class="marca" aria-hidden="true">✓</span>
          </button>
        </li>
      </ul>
      <p v-if="erro" class="erro">{{ erro }}</p>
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
  background: rgb(var(--preto-rgb) / 0.8);
}
.painel {
  width: min(440px, 100%);
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px;
  border-radius: 20px;
  border: 2px solid transparent;
  background:
    linear-gradient(var(--superficie), var(--superficie)) padding-box,
    var(--gradiente) border-box;
  box-shadow: 0 0 40px rgb(var(--roxo-rgb) / 0.3);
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
.intro {
  margin: 0;
  color: var(--texto-suave);
  font-size: 0.92rem;
  line-height: 1.5;
}
.intro strong {
  color: var(--texto);
}
.kanji {
  color: var(--verde);
  font-weight: 700;
}
.temas {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
button.tema {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px;
  border-radius: 16px;
  background: var(--preto);
  border: 2px solid var(--borda);
  color: var(--texto);
  font-weight: 400;
  text-align: left;
}
button.tema.ativo {
  border-color: var(--verde);
  box-shadow: 0 0 16px rgb(var(--verde-rgb) / 0.25);
}
.amostra {
  width: 64px;
  height: 64px;
  flex-shrink: 0;
  border-radius: 14px;
  border: 1px solid rgb(var(--texto-rgb) / 0.15);
  display: flex;
  align-items: flex-end;
  padding: 8px;
}
.faixa {
  width: 100%;
  height: 14px;
  border-radius: 999px;
}
.textos {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.nome {
  font-weight: 700;
  font-size: 1.05rem;
}
.significado {
  font-size: 0.86rem;
  line-height: 1.4;
  color: var(--texto-suave);
}
.marca {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--verde);
  color: var(--preto);
  font-weight: 900;
}
</style>
