<script setup>
import { formatarData } from '../lib/novidades'

// Lista de entradas de novidades (usada na janela e na página /novidades).
defineProps({
  novidades: { type: Array, required: true },
})
</script>

<template>
  <article v-for="n in novidades" :key="n.id" class="novidade">
    <h3>{{ n.titulo }}</h3>
    <p class="data">{{ formatarData(n.data) }}</p>
    <ul>
      <li v-for="(item, i) in n.itens" :key="i">{{ item }}</li>
    </ul>
  </article>
</template>

<style scoped>
.novidade + .novidade {
  margin-top: 18px;
  padding-top: 18px;
  border-top: 1px solid var(--borda);
}
h3 {
  margin: 0;
  font-size: 1.05rem;
  color: var(--verde);
}
.data {
  margin: 2px 0 10px;
  font-size: 0.8rem;
  color: var(--texto-suave);
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
li {
  line-height: 1.45;
}
</style>
