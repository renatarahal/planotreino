<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import ListaNovidades from '../components/ListaNovidades.vue'
import { NOVIDADES } from '../novidades'
import { marcarComoVistas } from '../lib/novidades'

// Todas as novidades, da mais nova para a mais antiga (botão na tela de perfis).
const router = useRouter()

function voltar() {
  if (history.length > 1) router.back()
  else router.push('/perfis')
}

// Quem leu tudo aqui não precisa ver a janela depois.
onMounted(() => marcarComoVistas())
</script>

<template>
  <main class="pagina">
    <header class="topo">
      <button class="voltar secundario" aria-label="Voltar" @click="voltar">‹</button>
      <div>
        <p class="rotulo">Plano Treino Yasuragi</p>
        <h1>✨ Novidades</h1>
      </div>
    </header>
    <section class="cartao">
      <ListaNovidades :novidades="NOVIDADES" />
    </section>
  </main>
</template>

<style scoped>
.pagina {
  max-width: 640px;
  margin: 0 auto;
  padding: 24px 16px 48px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.topo {
  display: flex;
  align-items: center;
  gap: 14px;
}
.voltar {
  width: 44px;
  height: 44px;
  padding: 0;
  font-size: 1.6rem;
  line-height: 1;
  flex-shrink: 0;
}
.rotulo {
  margin: 0 0 2px;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--verde);
}
h1 {
  font-size: 1.6rem;
}
.cartao {
  padding: 20px;
  border-radius: 18px;
  border: 1px solid var(--borda);
  background: var(--superficie);
}
</style>
