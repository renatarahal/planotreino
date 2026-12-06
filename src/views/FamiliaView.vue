<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  cancelarConvite,
  criarConvite,
  definirPapel,
  excluirMinhaConta,
  listarConvites,
  listarMembros,
  removerMembro,
  sairDaFamilia,
} from '../api/familia'
import { definirMeuPerfil, listarPerfis } from '../api/perfis'
import { carregarFamilia, esquecerAparelho, familiaAtual, perfilAtual } from '../session'

const router = useRouter()
const membros = ref([])
const convites = ref([])
const perfis = ref([])
const meuPerfilId = ref('')
const erro = ref('')
const aviso = ref('')
const ocupado = ref(false)

// As mensagens ficam no topo; no celular o botão pode estar lá embaixo.
watch([erro, aviso], ([e, a]) => {
  if (e || a) window.scrollTo({ top: 0, behavior: 'smooth' })
})

const souAdmin = computed(() => familiaAtual.value?.papel === 'admin')
const eu = computed(() => membros.value.find((m) => m.eu))
// Perfis que posso escolher como meu: livres ou já meus.
const perfisLivres = computed(() =>
  perfis.value.filter((p) => !p.user_id || p.user_id === eu.value?.user_id),
)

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
    ;[membros.value, perfis.value] = await Promise.all([listarMembros(), listarPerfis()])
    meuPerfilId.value = perfis.value.find((p) => p.user_id && p.user_id === eu.value?.user_id)?.id ?? ''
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

// Mensagem ao lado do convite (no celular, uma mensagem no topo some da tela).
const avisoConvite = ref({ id: null, texto: '' })
function avisarConvite(id, texto) {
  avisoConvite.value = { id, texto }
}

// Celular: abre o "compartilhar" do aparelho (WhatsApp etc.).
// Computador, ou se o compartilhar falhar: copia o link.
// Precisa rodar direto no toque do botão: depois de esperar o banco, o
// navegador não deixa mais abrir o compartilhar nem mexer na área de cópia.
async function compartilhar(convite) {
  const url = linkDoConvite(convite.codigo)
  const texto = `Entre na ${familiaAtual.value.nome} no PlanoTreino:`
  const celular = matchMedia('(pointer: coarse)').matches
  if (celular && navigator.share) {
    try {
      await navigator.share({ title: 'Convite PlanoTreino', text: texto, url })
      return
    } catch (e) {
      if (e?.name === 'AbortError') return
    }
  }
  await copiar(convite)
}

// Copia com a API nova; se o navegador não deixar, usa o jeito antigo
// (selecionar um texto escondido e copiar).
function copiarJeitoAntigo(texto) {
  const campo = document.createElement('textarea')
  campo.value = texto
  campo.setAttribute('readonly', '')
  campo.style.position = 'fixed'
  campo.style.opacity = '0'
  document.body.appendChild(campo)
  campo.select()
  campo.setSelectionRange(0, texto.length)
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  campo.remove()
  return ok
}

async function copiar(convite) {
  const link = linkDoConvite(convite.codigo)
  let ok = false
  try {
    await navigator.clipboard.writeText(link)
    ok = true
  } catch {
    ok = copiarJeitoAntigo(link)
  }
  avisarConvite(
    convite.id,
    ok ? 'Link copiado! Agora é só colar na conversa.' : 'Não deu para copiar. Toque e segure no link acima para copiar.',
  )
}

function convidar() {
  return agir(async () => {
    await criarConvite()
    convites.value = await listarConvites()
    // O convite novo é o primeiro da lista (mais recente).
    if (convites.value[0]) avisarConvite(convites.value[0].id, 'Convite criado! Toque em Enviar ou Copiar.')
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

function escolherMeuPerfil() {
  return agir(async () => {
    await definirMeuPerfil(meuPerfilId.value || null, eu.value.user_id)
    await carregar()
    aviso.value = meuPerfilId.value
      ? 'Pronto! Ao entrar, o app abre direto no seu perfil.'
      : 'Seu perfil foi desligado da sua conta.'
  }, 'Não foi possível salvar o seu perfil.')
}

function excluirConta() {
  const sozinho = membros.value.length <= 1
  const pergunta = sozinho
    ? `Excluir a sua conta? Você é a única pessoa da ${familiaAtual.value.nome}, então a família, os perfis, os treinos e o histórico também serão apagados. Isso não pode ser desfeito.`
    : `Excluir a sua conta? Você sai da ${familiaAtual.value.nome}; os perfis, treinos e histórico continuam com a família. Isso não pode ser desfeito.`
  if (!confirm(pergunta)) return
  return agir(async () => {
    await excluirMinhaConta()
    await esquecerAparelho()
    router.push('/login')
  }, 'Não foi possível excluir a conta.')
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
        <li v-for="c in convites" :key="c.id" class="item convite">
          <div class="info">
            <span class="nome">Convite pendente</span>
            <span class="email">Vence em {{ venceEm(c.expira_em) }}</span>
          </div>
          <input
            class="link"
            :value="linkDoConvite(c.codigo)"
            readonly
            aria-label="Link do convite"
            @focus="$event.target.select()"
          />
          <div class="acoes">
            <button class="pequeno secundario" :disabled="ocupado" @click="compartilhar(c)">Enviar</button>
            <button class="pequeno secundario" :disabled="ocupado" @click="copiar(c)">Copiar</button>
            <button class="pequeno perigo" :disabled="ocupado" @click="cancelar(c)">Cancelar</button>
          </div>
          <p v-if="avisoConvite.id === c.id" class="aviso-convite" role="status">{{ avisoConvite.texto }}</p>
        </li>
      </ul>
    </section>
    <p v-else class="texto">Só quem administra a família pode convidar pessoas.</p>

    <section v-if="eu">
      <h2>Meu perfil</h2>
      <p class="texto">Escolha o perfil que é seu: ao entrar, o app abre direto nele.</p>
      <div class="linha">
        <select v-model="meuPerfilId" :disabled="ocupado" aria-label="Meu perfil" @change="escolherMeuPerfil">
          <option value="">Nenhum</option>
          <option v-for="p in perfisLivres" :key="p.id" :value="p.id">{{ p.avatar }} {{ p.nome }}</option>
        </select>
      </div>
    </section>

    <section class="fim">
      <button class="secundario" :disabled="ocupado" @click="sair">Sair da família</button>
      <button class="perigo" :disabled="ocupado" @click="excluirConta">Excluir minha conta</button>
      <RouterLink to="/privacidade" class="privacidade">Política de privacidade</RouterLink>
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
.convite .link {
  width: 100%;
  min-width: 0;
  font-size: 0.85rem;
  padding: 10px 12px;
  color: var(--texto-suave);
}
.aviso-convite {
  width: 100%;
  margin: 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--verde);
}
button.pequeno {
  min-height: 40px;
  padding: 8px 14px;
  font-size: 0.85rem;
}
button.perigo {
  background: transparent;
  border: 1px solid var(--perigo);
  color: var(--perigo);
  font-weight: 500;
}
.fim {
  align-items: center;
  margin-top: 12px;
}
select {
  width: 100%;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid var(--borda);
  background: var(--superficie);
  color: var(--texto);
  font-size: 1rem;
}
.privacidade {
  font-size: 0.9rem;
}
</style>
