<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { entrar } from '../session'
import { fraseDoDia } from '../frases'
import { MODO_DEMO, SENHA_DEMO } from '../lib/demo'
import { podeInstalar, instalar, ehIOS, jaInstalado } from '../lib/pwa'

const frase = fraseDoDia()
const router = useRouter()
const senha = ref('')
const erro = ref('')
const carregando = ref(false)
const dicaIOS = ref(false)

async function enviar() {
  erro.value = ''
  carregando.value = true
  try {
    await entrar(senha.value)
    router.push('/perfis')
  } catch {
    erro.value = 'Senha incorreta.'
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <main class="tela">
    <div>
      <h1 class="logo">PlanoTreino</h1>
      <p class="chamada">{{ frase }}</p>
    </div>
    <form class="cartao" @submit.prevent="enviar">
      <label for="senha">Senha da família</label>
      <input id="senha" v-model="senha" type="password" autocomplete="current-password" required autofocus />
      <p v-if="erro" class="erro">{{ erro }}</p>
      <p v-if="MODO_DEMO" class="demo">Modo demonstração: a senha é <strong>{{ SENHA_DEMO }}</strong></p>
      <button type="submit" :disabled="carregando">{{ carregando ? 'Entrando...' : 'Entrar' }}</button>
    </form>

    <div v-if="podeInstalar && !jaInstalado" class="instalar">
      <button class="btn-instalar" @click="instalar">
        <svg class="icone-instalar" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M12 3v13M6 11l6 6 6-6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M3 19h18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
        Instalar app
      </button>
    </div>

    <div v-if="ehIOS && !jaInstalado" class="instalar">
      <button class="btn-instalar ios" @click="dicaIOS = !dicaIOS">
        <svg class="icone-instalar" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M12 3v13M6 11l6 6 6-6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M3 19h18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
        Instalar app
      </button>
      <div v-if="dicaIOS" class="dica-ios">
        No Safari, toque em <strong>⬆</strong> e escolha <strong>Adicionar à Tela de Início</strong>.
      </div>
    </div>
  </main>
</template>

<style scoped>
.chamada {
  max-width: 36ch;
  margin: 12px auto 0;
  font-style: italic;
  color: var(--texto-suave);
  font-size: 1.1rem;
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
  box-shadow: 0 0 40px rgb(157 77 255 / 0.25);
}
.demo {
  margin: 0;
  font-size: 0.85rem;
  color: var(--texto-suave);
}
.demo strong {
  color: var(--verde);
}
label {
  font-weight: 600;
  color: var(--texto-suave);
}
.instalar {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.btn-instalar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  border-radius: 999px;
  border: 2px solid var(--verde);
  background: transparent;
  color: var(--verde);
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s, box-shadow 0.15s;
}
.btn-instalar:hover {
  background: rgb(43 255 136 / 0.1);
  box-shadow: 0 0 20px rgb(43 255 136 / 0.3);
  transform: none;
}
.btn-instalar.ios {
  border-color: var(--roxo);
  color: var(--roxo);
}
.btn-instalar.ios:hover {
  background: rgb(157 77 255 / 0.1);
  box-shadow: 0 0 20px rgb(157 77 255 / 0.3);
}
.icone-instalar {
  width: 22px;
  height: 22px;
  flex: none;
}
.dica-ios {
  max-width: 28ch;
  text-align: center;
  font-size: 0.9rem;
  color: var(--texto-suave);
  padding: 12px 16px;
  border-radius: 12px;
  background: var(--superficie);
  border: 1px solid var(--borda);
}
.dica-ios strong {
  color: var(--texto);
}
</style>
