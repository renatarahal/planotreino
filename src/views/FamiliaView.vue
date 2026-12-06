<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  cancelarConvite,
  criarConvite,
  definirPapel,
  listarConvites,
  listarMembros,
  removerMembro,
  sairDaFamilia,
} from '../api/familia'
import { carregarFamilia, familiaAtual, perfilAtual } from '../session'

const router = useRouter()
const membros = ref([])
const convites = ref([])
const erro = ref('')
const aviso = ref('')
const ocupado = ref(false)

const souAdmin = computed(() => familiaAtual.value?.papel === 'admin')

function linkDoConvite(codigo) {
  return `${location.origin}/convite/${codigo}`
}

function venceEm(data) {
  return new Date(data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

// Mostra a mensagem do banco quando ela já é clara para a pessoa.
function mensagem(e, padrao) {
  const texto = e?.message ?? ''
  return /administrador|família|Só quem/.test(texto) ? texto : padrao
}

async function carregar() {
  erro.value = ''
  try {
    membros.value = await listarMembros()
    convites.value = souAdmin.value ? await listarConvites() : []
  } catch {
    erro.value = 'Não foi possível carregar a família.'
  }
}

async function agir(acao, padrao) {
  erro.value = ''
  aviso.value = ''
  ocupado.value = true
  try {
    await acao()
  } catch (e) {
    erro.value = mensagem(e, padrao)
  } finally {
    ocupado.value = false
  }
}

// Celular: abre o "compartilhar" do aparelho (WhatsApp etc.).
// Computador, ou se o compartilhar não existir: copia o link.
async function compartilhar(codigo) {
  const url = linkDoConvite(codigo)
  const texto = `Entre na ${familiaAtual.value.nome} no PlanoTreino:`
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Convite PlanoTreino', text: texto, url })
      return
    } catch (e) {
      if (e?.name === 'AbortError') return
    }
  }
  await copiar(codigo)
}

async function copiar(codigo) {
  try {
    await navigator.clipboard.writeText(linkDoConvite(codigo))
    aviso.value = 'Link copiado. Agora é só colar na conversa.'
  } catch {
    aviso.value = `Copie o link: ${linkDoConvite(codigo)}`
  }
}

function convidar() {
  return agir(async () => {
    const codigo = await criarConvite()
    convites.value = await listarConvites()
    await compartilhar(codigo)
  }, 'Não foi possível criar o convite.')
}

function cancelar(convite) {
  if (!confirm('Cancelar este convite? O link para de funcionar.')) return
  return agir(async () => {
    await cancelarConvite(convite.id)
    convites.value = await listarConvites()
  }, 'Não foi possível cancelar o convite.')
}

function mudarPapel(membro) {
  const novo = membro.papel === 'admin' ? 'membro' : 'admin'
  const pergunta = novo === 'admin'
    ? `Dar acesso de admin para ${membro.nome}? Poderá convidar e remover pessoas.`
    : `Tirar ${membro.nome} da administração?`
  if (!confirm(pergunta)) return
  return agir(async () => {
    await definirPapel(membro.user_id, novo)
    await carregar()
  }, 'Não foi possível mudar o papel.')
}

function remover(membro) {
  if (!confirm(`Remover ${membro.nome} da família? Os perfis e treinos continuam na família.`)) return
  return agir(async () => {
    await removerMembro(membro.user_id)
    await carregar()
  }, 'Não foi possível remover a pessoa.')
}

function sair() {
  if (!confirm(`Sair da ${familiaAtual.value.nome}? Você deixa de ver os perfis e treinos dela.`)) return
  return agir(async () => {
    await sairDaFamilia()
    perfilAtual.value = null
    await carregarFamilia({ forcar: true })
    router.push('/bem-vindo')
  }, 'Não foi possível sair da família.')
}

onMounted(carregar)
</script>

<template>
  <main class="pagina">
    <header class="topo">
      <button class="voltar secundario" aria-label="Voltar para os perfis" @click="router.push('/perfis')">‹</button>
      <div>
        <p class="rotulo">Família</p>
        <h1>{{ familiaAtual?.nome }}</h1>
      </div>
    </header>

    <p v-if="erro" class="erro">{{ erro }}</p>
    <p v-if="aviso" class="aviso">{{ aviso }}</p>

    <section>
      <h2>Pessoas</h2>
      <ul class="lista">
        <li v-for="m in membros" :key="m.user_id" class="item">
          <div class="info">
            <span class="nome">
              {{ m.nome }}<span v-if="m.eu" class="voce"> (você)</span>
            </span>
            <span class="email">{{ m.email }}</span>
          </div>
          <span class="papel" :class="m.papel">{{ m.papel === 'admin' ? 'Admin' : 'Membro' }}</span>
          <div v-if="souAdmin && !m.eu" class="acoes">
            <button class="pequeno secundario" :disabled="ocupado" @click="mudarPapel(m)">
              {{ m.papel === 'admin' ? 'Tirar admin' : 'Tornar admin' }}
            </button>
            <button class="pequeno perigo" :disabled="ocupado" @click="remover(m)">Remover</button>
          </div>
        </li>
      </ul>
    </section>

    <section v-if="souAdmin">
      <h2>Convites</h2>
      <p class="texto">O link vale por 7 dias. Quem abrir e entrar com a própria conta passa a fazer parte da família.</p>
      <button :disabled="ocupado" @click="convidar">Convidar pessoa</button>
      <ul v-if="convites.length" class="lista">
        <li v-for="c in convites" :key="c.id" class="item">
          <div class="info">
            <span class="nome">Convite pendente</span>
            <span class="email">Vence em {{ venceEm(c.expira_em) }}</span>
          </div>
          <div class="acoes">
            <button class="pequeno secundario" :disabled="ocupado" @click="compartilhar(c.codigo)">Enviar</button>
            <button class="pequeno secundario" :disabled="ocupado" @click="copiar(c.codigo)">Copiar</button>
            <button class="pequeno perigo" :disabled="ocupado" @click="cancelar(c)">Cancelar</button>
          </div>
        </li>
      </ul>
    </section>
    <p v-else class="texto">Só quem administra a família pode convidar pessoas.</p>

    <section>
      <button class="secundario sair" :disabled="ocupado" @click="sair">Sair da família</button>
    </section>
  </main>
</template>

<style scoped>
.pagina {
  max-width: 560px;
  margin: 0 auto;
  padding: 24px 16px 48px;
  display: flex;
  flex-direction: column;
  gap: 24px;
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
section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
h2 {
  margin: 0;
  font-size: 1.1rem;
}
.texto,
.aviso {
  margin: 0;
  color: var(--texto-suave);
  font-size: 0.95rem;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.lista {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 12px;
  padding: 14px;
  border-radius: 14px;
  background: var(--superficie);
  border: 1px solid var(--borda);
}
.info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.nome {
  font-weight: 600;
}
.voce {
  color: var(--texto-suave);
  font-weight: 400;
}
.email {
  font-size: 0.85rem;
  color: var(--texto-suave);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.papel {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--borda);
  color: var(--texto-suave);
}
.papel.admin {
  border-color: var(--verde);
  color: var(--verde);
}
.acoes {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
button.pequeno {
  min-height: 40px;
  padding: 8px 14px;
  font-size: 0.85rem;
}
button.perigo {
  background: transparent;
  border: 1px solid #ff7ab8;
  color: #ff7ab8;
  font-weight: 500;
}
.sair {
  align-self: center;
}
</style>
