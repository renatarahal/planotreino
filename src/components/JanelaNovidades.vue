<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import ListaNovidades from './ListaNovidades.vue'
import { marcarComoVistas, novidadesNaoVistas } from '../lib/novidades'

// "O que há de novo": aparece uma vez depois de atualizar, já dentro do app
// (não no login, convite, privacidade ou "Criar sua família").
const route = useRoute()
const pendentes = ref([])
let conferido = false

function dentroDoApp(meta) {
  return !meta.publica && !meta.aberta && !meta.convite && !meta.semFamilia
}

watch(
  () => route.fullPath,
  () => {
    if (conferido || !route.matched.length || !dentroDoApp(route.meta)) return
    conferido = true
    pendentes.value = novidadesNaoVistas()
  },
  { immediate: true },
)

function fechar() {
  marcarComoVistas()
  pendentes.value = []
}
</script>

<template>
  <div v-if="pendentes.length" class="fundo" @click.self="fechar">
    <section class="janela" role="dialog" aria-modal="true" aria-labelledby="titulo-novidades">
      <h2 id="titulo-novidades">🎉 O que há de novo</h2>
      <div class="conteudo">
        <ListaNovidades :novidades="pendentes" />
      </div>
      <button @click="fechar">Legal!</button>
    </section>
  </div>
</template>

<style scoped>
.fundo {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgb(var(--preto-rgb) / 0.82);
}
.janela {
  width: min(440px, 100%);
  max-height: calc(100dvh - 32px);
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 22px 20px 20px;
  border-radius: 20px;
  border: 2px solid transparent;
  background:
    linear-gradient(var(--superficie), var(--superficie)) padding-box,
    var(--gradiente) border-box;
  box-shadow: 0 0 40px rgb(var(--roxo-rgb) / 0.35);
  text-align: left;
}
h2 {
  margin: 0;
  font-size: 1.3rem;
}
.conteudo {
  overflow-y: auto;
  min-height: 0;
}
</style>
