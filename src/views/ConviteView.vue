<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { aceitarConvite, verConvite } from '../api/familia'
import { carregarFamilia, esquecerConvite, estaLogado, guardarConvite } from '../session'

const route = useRoute()
const router = useRouter()
const codigo = String(route.params.codigo || '')

// carregando | invalido | vencido | entrar | aceitar | ja-participa | mesma-familia | erro
const estado = ref('carregando')
const familiaNome = ref('')
const familiaAtualNome = ref('')
const erro = ref('')
const enviando = ref(false)

const titulo = computed(() => ({
  invalido: 'Convite não encontrado',
  vencido: 'Convite vencido',
  erro: 'Não foi possível abrir o convite',
}[estado.value] ?? 'Você foi convidado!'))

onMounted(async () => {
  let convite
  try {
    convite = await verConvite(codigo)
  } catch {
    estado.value = 'erro'
    return
  }
  if (!convite) {
    esquecerConvite()
    estado.value = 'invalido'
    return
  }
  familiaNome.value = convite.familiaNome
  if (!convite.valido) {
    esquecerConvite()
    estado.value = 'vencido'
    return
  }

  if (!(await estaLogado())) {
    estado.value = 'entrar'
    return
  }

  let familia
  try {
    familia = await carregarFamilia({ forcar: true })
  } catch {
    estado.value = 'erro'
    return
  }
  if (!familia) {
    estado.value = 'aceitar'
    return
  }
  esquecerConvite()
  familiaAtualNome.value = familia.nome
  estado.value = familia.nome === convite.familiaNome ? 'mesma-familia' : 'ja-participa'
})

function entrarParaAceitar() {
  guardarConvite(codigo, familiaNome.value)
  router.push('/login')
}

async function aceitar() {
  erro.value = ''
  enviando.value = true
  try {
    await aceitarConvite(codigo)
    esquecerConvite()
    await carregarFamilia({ forcar: true })
    router.push('/perfis')
  } catch (e) {
    erro.value = e?.message?.includes('vencido')
      ? 'Este convite venceu ou foi cancelado. Peça um novo.'
      : 'Não foi possível entrar na família. Tente de novo.'
  } finally {
    enviando.value = false
  }
}

function agoraNao() {
  esquecerConvite()
  router.push('/')
}
</script>

<template>
  <main class="tela">
    <div>
      <h1 class="logo">PlanoTreino</h1>
    </div>

    <div class="cartao">
      <p v-if="estado === 'carregando'" class="texto">Abrindo o convite...</p>

      <template v-else>
        <h2>{{ titulo }}</h2>

        <template v-if="estado === 'invalido'">
          <p class="texto">Este link não existe ou o convite foi cancelado. Peça um novo para quem te convidou.</p>
          <button class="secundario" @click="agoraNao">Ir para o início</button>
        </template>

        <template v-else-if="estado === 'vencido'">
          <p class="texto">
            O convite para a <strong>{{ familiaNome }}</strong> passou dos 7 dias. Peça um novo para quem te convidou.
          </p>
          <button class="secundario" @click="agoraNao">Ir para o início</button>
        </template>

        <template v-else-if="estado === 'erro'">
          <p class="texto">Confira a internet e abra o link de novo.</p>
        </template>

        <template v-else-if="estado === 'entrar'">
          <p class="texto">Para treinar com a <strong>{{ familiaNome }}</strong>, entre com a sua conta.</p>
          <button @click="entrarParaAceitar">Entrar para aceitar</button>
        </template>

        <template v-else-if="estado === 'aceitar'">
          <p class="texto">Entrar na <strong>{{ familiaNome }}</strong>?</p>
          <p v-if="erro" class="erro">{{ erro }}</p>
          <button :disabled="enviando" @click="aceitar">
            {{ enviando ? 'Entrando...' : 'Entrar na família' }}
          </button>
          <button class="secundario" :disabled="enviando" @click="agoraNao">Agora não</button>
        </template>

        <template v-else-if="estado === 'mesma-familia'">
          <p class="texto">Você já faz parte da <strong>{{ familiaNome }}</strong>.</p>
          <button @click="router.push('/perfis')">Continuar</button>
        </template>

        <template v-else-if="estado === 'ja-participa'">
          <p class="texto">
            Você já participa da <strong>{{ familiaAtualNome }}</strong>, e cada pessoa participa de uma família só.
            Para entrar na <strong>{{ familiaNome }}</strong>, primeiro saia da sua na tela Família.
          </p>
          <button class="secundario" @click="router.push('/perfis')">Voltar</button>
        </template>
      </template>
    </div>
  </main>
</template>

<style scoped>
.cartao {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: min(360px, 90vw);
  padding: 28px;
  border-radius: 20px;
  border: 2px solid transparent;
  background:
    linear-gradient(var(--superficie), var(--superficie)) padding-box,
    var(--gradiente) border-box;
  box-shadow: 0 0 40px rgb(var(--roxo-rgb) / 0.25);
}
h2 {
  margin: 0;
  font-size: 1.3rem;
}
.texto {
  margin: 0;
  color: var(--texto-suave);
  line-height: 1.5;
}
.texto strong {
  color: var(--verde);
}
</style>
