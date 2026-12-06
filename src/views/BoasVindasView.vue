<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { criarFamilia } from '../api/familia'
import { carregarFamilia, sair } from '../session'

const router = useRouter()
const nome = ref('')
const erro = ref('')
const carregando = ref(false)

async function criar() {
  const nomeLimpo = nome.value.trim()
  if (!nomeLimpo) return
  erro.value = ''
  carregando.value = true
  try {
    await criarFamilia(nomeLimpo)
    await carregarFamilia({ forcar: true })
    router.push('/perfis')
  } catch (e) {
    erro.value = e?.message?.includes('já participa')
      ? 'Você já participa de uma família.'
      : 'Não foi possível criar a família. Tente de novo.'
  } finally {
    carregando.value = false
  }
}

async function sairDaConta() {
  await sair()
  router.push('/login')
}
</script>

<template>
  <main class="tela">
    <div>
      <h1>Bem-vindo ao <span class="marca">PlanoTreino</span>!</h1>
      <p class="texto">Crie a sua família para começar. Depois você convida o resto do pessoal.</p>
    </div>

    <form class="cartao" @submit.prevent="criar">
      <label for="nome">Nome da família</label>
      <input id="nome" v-model="nome" placeholder="Ex.: Família Silva" maxlength="60" required autofocus />
      <p v-if="erro" class="erro">{{ erro }}</p>
      <button type="submit" :disabled="carregando">{{ carregando ? 'Criando...' : 'Criar família' }}</button>
    </form>

    <p class="texto pequeno">Recebeu um convite? Abra o link que te mandaram.</p>
    <button class="secundario" @click="sairDaConta">Sair</button>
  </main>
</template>

<style scoped>
.marca {
  background: var(--gradiente);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.texto {
  max-width: 36ch;
  margin: 12px auto 0;
  color: var(--texto-suave);
}
.pequeno {
  margin: 0;
  font-size: 0.9rem;
}
.cartao {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: min(340px, 90vw);
  padding: 28px;
  text-align: left;
  border-radius: 20px;
  border: 2px solid transparent;
  background:
    linear-gradient(var(--superficie), var(--superficie)) padding-box,
    var(--gradiente) border-box;
  box-shadow: 0 0 40px rgb(var(--roxo-rgb) / 0.25);
}
label {
  font-weight: 600;
  color: var(--texto-suave);
}
</style>
