<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()
// E-mail de contato vem do ambiente (Vercel), para não ficar no repositório.
const contato = import.meta.env.VITE_EMAIL_CONTATO || ''

function voltar() {
  if (history.length > 1) router.back()
  else router.push('/')
}
</script>

<template>
  <main class="pagina">
    <header class="topo">
      <button class="voltar secundario" aria-label="Voltar" @click="voltar">‹</button>
      <div>
        <p class="rotulo">PlanoTreino</p>
        <h1>Política de privacidade</h1>
      </div>
    </header>

    <p class="data">Atualizada em 6 de dezembro de 2026.</p>

    <section>
      <h2>O que é o PlanoTreino</h2>
      <p>
        Um aplicativo gratuito para famílias organizarem e acompanharem os treinos em casa. Não tem anúncios,
        não vende dados e não usa ferramentas de rastreamento ou estatísticas de uso.
      </p>
    </section>

    <section>
      <h2>Quais dados guardamos</h2>
      <ul>
        <li>
          <strong>Da sua conta:</strong> nome e e-mail, recebidos do Google ou informados por você ao entrar com
          código por e-mail.
        </li>
        <li>
          <strong>Do que você cadastra:</strong> nome da família, perfis (nome, emoji e cor), treinos, exercícios e
          o histórico dos treinos finalizados.
        </li>
        <li>
          <strong>No seu aparelho:</strong> a sessão de login, o perfil escolhido e o horário de início do treino em
          andamento, para o app continuar de onde parou.
        </li>
      </ul>
    </section>

    <section>
      <h2>Para que usamos</h2>
      <p>
        Só para o app funcionar: identificar quem entrou, mostrar os dados da sua família e guardar o seu progresso.
      </p>
    </section>

    <section>
      <h2>Quem vê os seus dados</h2>
      <ul>
        <li>Somente as pessoas da sua família no app. Outras famílias não têm acesso.</li>
        <li>
          Serviços que fazem o app funcionar: <strong>Supabase</strong> (banco de dados e login, servidores nos
          Estados Unidos), <strong>Vercel</strong> (hospedagem do site) e <strong>Google</strong> (apenas se você
          escolher entrar com o Google).
        </li>
      </ul>
    </section>

    <section>
      <h2>Por quanto tempo</h2>
      <p>Enquanto a sua conta existir. Você pode excluí-la a qualquer momento.</p>
    </section>

    <section>
      <h2>Como excluir a sua conta</h2>
      <p>
        No app, abra <strong>Família</strong> e toque em <strong>Excluir minha conta</strong>. A conta é apagada na
        hora. Se você for a única pessoa da família, a família, os perfis, os treinos e o histórico também são
        apagados. Se houver outras pessoas, esses dados continuam com elas.
      </p>
    </section>

    <section>
      <h2>Seus direitos</h2>
      <p>
        Pela Lei Geral de Proteção de Dados (LGPD), você pode pedir acesso, correção ou exclusão dos seus dados.
        A maior parte disso você faz no próprio app.
        <template v-if="contato">
          Para o resto, escreva para <a :href="`mailto:${contato}`">{{ contato }}</a>.
        </template>
      </p>
    </section>

    <section>
      <h2>Mudanças</h2>
      <p>Se esta política mudar, a data no topo da página será atualizada.</p>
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
  line-height: 1.6;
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
h2 {
  margin: 0 0 6px;
  font-size: 1.1rem;
}
p,
ul {
  margin: 0;
  color: var(--texto-suave);
}
ul {
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
strong {
  color: var(--texto);
}
.data {
  font-size: 0.85rem;
}
</style>
