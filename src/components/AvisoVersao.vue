<script setup>
import { ref } from 'vue'
import { novaVersao, pagina } from '../lib/versao'

// Faixa no rodapé quando há uma versão nova publicada. "Depois" esconde até a
// próxima vez que o app for aberto.
const escondido = ref(false)
</script>

<template>
  <div v-if="novaVersao && !escondido" class="aviso-versao" role="status">
    <span>✨ Nova versão disponível</span>
    <button class="atualizar" @click="pagina.recarregar()">Atualizar</button>
    <button class="depois" aria-label="Lembrar depois" @click="escondido = true">✕</button>
  </div>
</template>

<style scoped>
.aviso-versao {
  position: fixed;
  left: 50%;
  bottom: calc(16px + env(safe-area-inset-bottom));
  transform: translateX(-50%);
  z-index: 30;
  width: min(420px, calc(100% - 24px));
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 8px 8px 16px;
  border-radius: 999px;
  border: 2px solid transparent;
  background:
    linear-gradient(var(--superficie), var(--superficie)) padding-box,
    var(--gradiente) border-box;
  box-shadow: 0 8px 32px rgb(var(--preto-rgb) / 0.6), 0 0 24px rgb(var(--roxo-rgb) / 0.3);
  color: var(--texto);
  font-weight: 600;
  font-size: 0.95rem;
}
.aviso-versao span {
  flex: 1;
}
button.atualizar {
  padding: 10px 18px;
}
button.depois {
  width: 40px;
  height: 40px;
  padding: 0;
  flex-shrink: 0;
  background: transparent;
  border: 1px solid var(--borda);
  color: var(--texto-suave);
}
</style>
