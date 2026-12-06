<script setup>
import { nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import { confirmarCodigo, convitePendente, entrarComGoogle, entrarDemo, enviarCodigo } from '../session'
import { fraseDoDia } from '../frases'
import { MODO_DEMO, SENHA_DEMO } from '../lib/demo'

const frase = fraseDoDia()
// Código por e-mail só aparece com VITE_LOGIN_CODIGO=true (precisa de SMTP próprio no Supabase).
const LOGIN_CODIGO = import.meta.env.VITE_LOGIN_CODIGO === 'true'
const convite = convitePendente()
const router = useRouter()
const erro = ref('')
const aviso = ref('')
const carregando = ref(false)

// Código por e-mail: primeiro o e-mail, depois o código que chegou.
const email = ref('')
const codigo = ref('')
const codigoEnviado = ref(false)
const campoCodigo = ref(null)

// Modo demonstração
const senha = ref('')

function mensagemDeErro(e) {
  const tipo = e?.code ?? ''
  if (e?.status === 429 || tipo.includes('rate_limit')) {
    return 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.'
  }
  if (tipo === 'otp_expired' || tipo === 'invalid_credentials') {
    return 'Código errado ou vencido. Confira o número ou peça um novo.'
  }
  if (tipo === 'email_address_invalid' || tipo === 'validation_failed') {
    return 'Confira o e-mail digitado.'
  }
  if (tipo === 'signup_disabled' || tipo === 'otp_disabled') {
    return 'No momento não é possível criar contas novas.'
  }
  if (e?.name === 'AuthRetryableFetchError' || !navigator.onLine) {
    return 'Sem conexão. Confira a internet e tente de novo.'
  }
  return 'Não foi possível entrar. Tente de novo.'
}

async function tentar(acao) {
  erro.value = ''
  aviso.value = ''
  carregando.value = true
  try {
    await acao()
  } catch (e) {
    erro.value = mensagemDeErro(e)
  } finally {
    carregando.value = false
  }
}

function google() {
  // Se der certo, a página sai para o Google e volta já logada.
  return tentar(entrarComGoogle)
}

function pedirCodigo() {
  return tentar(async () => {
    await enviarCodigo(email.value)
    codigoEnviado.value = true
    aviso.value = `Enviamos um código para ${email.value.trim()}. Confira também o spam.`
    await nextTick()
    campoCodigo.value?.focus()
  })
}

function entrarComCodigo() {
  return tentar(async () => {
    await confirmarCodigo(email.value, codigo.value)
    router.push('/')
  })
}

function outroEmail() {
  codigoEnviado.value = false
  codigo.value = ''
  erro.value = ''
  aviso.value = ''
}

async function entrarNoDemo() {
  erro.value = ''
  try {
    await entrarDemo(senha.value)
    router.push('/')
  } catch {
    erro.value = 'Senha incorreta.'
  }
}
</script>

<template>
  <main class="tela">
    <div>
      <h1 class="logo" aria-label="Plano Treino Yasuragi">
        Plano Treino
        <span class="yasuragi" aria-hidden="true">Yasuragi <span class="kanji">安らぎ</span></span>
      </h1>
      <p class="chamada">{{ frase }}</p>
    </div>

    <p v-if="convite" class="convite">
      Entre para aceitar o convite da <strong>{{ convite.familiaNome }}</strong>.
    </p>

    <form v-if="MODO_DEMO" class="cartao" @submit.prevent="entrarNoDemo">
      <label for="senha">Senha do modo demonstração</label>
      <input id="senha" v-model="senha" type="password" required autofocus />
      <p v-if="erro" class="erro">{{ erro }}</p>
      <p class="demo">A senha é <strong>{{ SENHA_DEMO }}</strong></p>
      <button type="submit">Entrar</button>
    </form>

    <div v-else class="cartao">
      <button type="button" class="google" :disabled="carregando" @click="google">
        <svg class="g" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
        Entrar com Google
      </button>

      <template v-if="LOGIN_CODIGO">
      <p class="ou"><span>ou</span></p>

      <form v-if="!codigoEnviado" class="passo" @submit.prevent="pedirCodigo">
        <label for="email">Entrar com código por e-mail</label>
        <input
          id="email"
          v-model="email"
          type="email"
          inputmode="email"
          autocomplete="email"
          placeholder="seu@email.com"
          required
        />
        <button type="submit" class="secundario" :disabled="carregando">
          {{ carregando ? 'Enviando...' : 'Enviar código' }}
        </button>
      </form>

      <form v-else class="passo" @submit.prevent="entrarComCodigo">
        <label for="codigo">Código que chegou no e-mail</label>
        <input
          id="codigo"
          ref="campoCodigo"
          v-model="codigo"
          class="campo-codigo"
          inputmode="numeric"
          autocomplete="one-time-code"
          pattern="[0-9 ]*"
          maxlength="12"
          placeholder="000000"
          required
        />
        <button type="submit" :disabled="carregando">{{ carregando ? 'Entrando...' : 'Entrar' }}</button>
        <div class="links">
          <button type="button" class="link" :disabled="carregando" @click="pedirCodigo">Reenviar código</button>
          <button type="button" class="link" :disabled="carregando" @click="outroEmail">Usar outro e-mail</button>
        </div>
      </form>
      </template>

      <p v-if="aviso" class="aviso">{{ aviso }}</p>
      <p v-if="erro" class="erro">{{ erro }}</p>
    </div>

    <RouterLink to="/privacidade" class="privacidade">Política de privacidade</RouterLink>
  </main>
</template>

<style scoped>
.logo {
  line-height: 1.05;
}
.yasuragi {
  display: block;
  margin-top: 8px;
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: 0.55em;
  /* O espaço depois da última letra deslocaria o texto para a esquerda. */
  margin-right: -0.55em;
}
.kanji {
  letter-spacing: 0.15em;
  font-weight: 600;
}
.chamada {
  max-width: 36ch;
  margin: 12px auto 0;
  font-style: italic;
  color: var(--texto-suave);
  font-size: 1.1rem;
}
.convite {
  margin: -12px 0 0;
  color: var(--texto-suave);
}
.convite strong {
  color: var(--verde);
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
.passo {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.google {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}
.g {
  width: 22px;
  height: 22px;
  padding: 3px;
  border-radius: 50%;
  background: #fff;
}
.ou {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 2px 0;
  color: var(--texto-suave);
  font-size: 0.85rem;
}
.ou::before,
.ou::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--borda);
}
.campo-codigo {
  font-size: 1.4rem;
  letter-spacing: 0.3em;
  text-align: center;
}
.links {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}
button.link {
  padding: 8px 0;
  background: none;
  color: var(--verde);
  font-size: 0.9rem;
  font-weight: 500;
  box-shadow: none;
  transform: none;
}
.aviso {
  margin: 0;
  font-size: 0.9rem;
  color: var(--texto-suave);
}
.privacidade {
  margin-top: -12px;
  font-size: 0.85rem;
  color: var(--texto-suave);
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
</style>
