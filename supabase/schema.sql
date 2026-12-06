-- Rode este script no Supabase: SQL Editor > New query > colar > Run.
--
-- Serve para as duas situações:
--   • Banco novo: cria tudo do zero.
--   • Banco que já existia antes das famílias: rode ANTES o
--     migracao_familias.sql e depois este arquivo.
-- Pode rodar de novo sempre que este arquivo mudar. Se der erro, nada é gravado.
--
-- Modelo de acesso: cada pessoa entra com a própria conta e participa de UMA
-- família (tabela membros). Quem está logado vê e edita só os perfis, treinos,
-- exercícios e histórico da própria família. Visitantes sem login (anon) não
-- acessam nada, exceto ver o nome da família de um convite (ver_convite).

begin;

-- ---------------------------------------------------------------------------
-- Famílias, membros e convites
-- ---------------------------------------------------------------------------
create table if not exists public.familias (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 60),
  criado_em timestamptz not null default now()
);

-- user_id único: cada pessoa participa de uma família só.
-- Para permitir várias no futuro, basta remover esse "unique".
create table if not exists public.membros (
  familia_id uuid not null references public.familias(id) on delete cascade,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  papel text not null default 'membro' check (papel in ('admin', 'membro')),
  criado_em timestamptz not null default now(),
  primary key (familia_id, user_id)
);

-- Link de convite: quem abre e entra com a própria conta vira membro.
-- O código é aleatório (122 bits), impossível de adivinhar.
create table if not exists public.convites (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid not null references public.familias(id) on delete cascade,
  codigo text not null unique,
  criado_por uuid references auth.users(id) on delete set null,
  expira_em timestamptz not null default now() + interval '7 days',
  criado_em timestamptz not null default now()
);

create index if not exists convites_familia_idx on public.convites (familia_id);

alter table public.familias enable row level security;
alter table public.membros enable row level security;
alter table public.convites enable row level security;

-- Família, membros e convites só mudam pelas funções lá embaixo. Direto na
-- tabela, dá só para ler (e o admin renomear a família).
revoke all on public.familias, public.membros, public.convites from anon, authenticated;
grant select on public.familias, public.membros, public.convites to authenticated;
grant update (nome) on public.familias to authenticated;

-- Família de quem está logado (null se ainda não tem).
-- security definer: lê membros sem passar pelas regras de acesso, o que evita
-- que a regra de membros dependa dela mesma.
create or replace function public.minha_familia()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select familia_id from public.membros where user_id = auth.uid();
$$;

create or replace function public.sou_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.membros where user_id = auth.uid() and papel = 'admin');
$$;

drop policy if exists "membros veem a familia" on public.familias;
create policy "membros veem a familia"
on public.familias for select
to authenticated
using (id = (select public.minha_familia()));

drop policy if exists "admin renomeia a familia" on public.familias;
create policy "admin renomeia a familia"
on public.familias for update
to authenticated
using (id = (select public.minha_familia()) and (select public.sou_admin()))
with check (id = (select public.minha_familia()));

drop policy if exists "membros veem os membros" on public.membros;
create policy "membros veem os membros"
on public.membros for select
to authenticated
using (familia_id = (select public.minha_familia()));

drop policy if exists "admin ve os convites" on public.convites;
create policy "admin ve os convites"
on public.convites for select
to authenticated
using (familia_id = (select public.minha_familia()) and (select public.sou_admin()));

-- ---------------------------------------------------------------------------
-- Perfis ("Quem vai treinar?") de cada família
-- ---------------------------------------------------------------------------
create table if not exists public.perfis (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid not null default public.minha_familia() references public.familias(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 40),
  avatar text not null default '🏋️',
  cor text not null default '#9d4dff' check (cor ~ '^#[0-9a-fA-F]{6}$'),
  criado_em timestamptz not null default now()
);

-- Para bancos criados antes das famílias (o migracao_familias.sql já preencheu).
alter table public.perfis
  add column if not exists familia_id uuid references public.familias(id) on delete cascade;

do $$
begin
  if exists (select 1 from public.perfis where familia_id is null) then
    raise exception 'Há perfis sem família. Rode antes o supabase/migracao_familias.sql.';
  end if;
end;
$$;

-- Ao criar um perfil pelo app, ele entra na família de quem está logado.
alter table public.perfis alter column familia_id set not null;
alter table public.perfis alter column familia_id set default public.minha_familia();

-- Conta ligada ao perfil (opcional): quem tem conta própria cai direto no seu
-- perfil. Crianças ou quem não tem e-mail continuam com perfil sem conta.
alter table public.perfis
  add column if not exists user_id uuid unique references auth.users(id) on delete set null;

-- Tema do app escolhido por cada perfil (lista em src/lib/temas.js).
alter table public.perfis
  add column if not exists tema text not null default 'neon'
  check (tema in ('neon', 'bambu', 'sol'));

create index if not exists perfis_familia_idx on public.perfis (familia_id, criado_em);

alter table public.perfis enable row level security;

grant select, insert, update, delete on public.perfis to authenticated;

-- Ver, criar e editar: qualquer pessoa da família. Apagar (leva junto os
-- treinos e o histórico): só quem administra ou a própria pessoa do perfil.
drop policy if exists "familia acessa perfis" on public.perfis;
drop policy if exists "familia ve perfis" on public.perfis;
drop policy if exists "familia cria perfis" on public.perfis;
drop policy if exists "familia edita perfis" on public.perfis;
drop policy if exists "admin ou dono apaga perfil" on public.perfis;

create policy "familia ve perfis"
on public.perfis for select
to authenticated
using (familia_id = (select public.minha_familia()));

create policy "familia cria perfis"
on public.perfis for insert
to authenticated
with check (familia_id = (select public.minha_familia()));

create policy "familia edita perfis"
on public.perfis for update
to authenticated
using (familia_id = (select public.minha_familia()))
with check (familia_id = (select public.minha_familia()));

create policy "admin ou dono apaga perfil"
on public.perfis for delete
to authenticated
using (
  familia_id = (select public.minha_familia())
  and ((select public.sou_admin()) or user_id = (select auth.uid()))
);

-- ---------------------------------------------------------------------------
-- Treinos (A, B, C...) de cada perfil
-- ---------------------------------------------------------------------------
create table if not exists public.treinos (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 40),        -- ex.: Treino A
  foco text check (char_length(foco) <= 80),                             -- ex.: Peito e tríceps
  observacoes text check (char_length(observacoes) <= 1000),             -- aquecimento, dicas gerais
  ordem int not null default 0,
  criado_em timestamptz not null default now()
);

create index if not exists treinos_perfil_idx on public.treinos (perfil_id, ordem);

-- Qual treino é "o da vez" para cada perfil (muda ao finalizar um treino)
alter table public.perfis
  add column if not exists treino_atual_id uuid references public.treinos(id) on delete set null;

-- ---------------------------------------------------------------------------
-- Exercícios de cada treino
-- ---------------------------------------------------------------------------
create table if not exists public.exercicios (
  id uuid primary key default gen_random_uuid(),
  treino_id uuid not null references public.treinos(id) on delete cascade,
  ordem int not null default 0,
  bloco text check (char_length(bloco) <= 60),                           -- ex.: Aquecimento (~8 min)
  nome text not null check (char_length(nome) between 1 and 80),
  grupo_muscular text check (char_length(grupo_muscular) <= 40),
  equipamento text check (char_length(equipamento) <= 40),
  series int check (series between 1 and 50),
  repeticoes text check (char_length(repeticoes) <= 30),                 -- ex.: 12 | 10-12 | 30s | até a falha
  carga text check (char_length(carga) <= 30),                           -- ex.: 10 kg | elástico vermelho
  descanso_segundos int check (descanso_segundos between 0 and 3600),
  metodo text check (char_length(metodo) <= 40),                         -- ex.: bi-set, drop-set
  observacoes text check (char_length(observacoes) <= 500),
  video_url text check (video_url ~* '^https?://' and char_length(video_url) <= 500),
  feito boolean not null default false,                                  -- checkbox do dia
  criado_em timestamptz not null default now()
);

-- Para quem já tinha criado a tabela antes do campo "bloco" existir
alter table public.exercicios
  add column if not exists bloco text check (char_length(bloco) <= 60);

create index if not exists exercicios_treino_idx on public.exercicios (treino_id, ordem);

-- ---------------------------------------------------------------------------
-- Histórico: um registro por treino finalizado
-- ---------------------------------------------------------------------------
-- Guarda uma cópia dos exercícios do dia, para o histórico continuar certo
-- mesmo se o treino for editado ou apagado depois.
create table if not exists public.historico (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  treino_id uuid references public.treinos(id) on delete set null,
  treino_nome text not null check (char_length(treino_nome) between 1 and 40),
  iniciado_em timestamptz,
  finalizado_em timestamptz not null default now(),
  duracao_segundos int check (duracao_segundos between 0 and 86400),
  exercicios_feitos int not null default 0 check (exercicios_feitos >= 0),
  exercicios_total int not null default 0 check (exercicios_total >= 0),
  exercicios jsonb not null default '[]'::jsonb  -- [{ nome, bloco, series, repeticoes, carga, feito }]
);

create index if not exists historico_perfil_idx on public.historico (perfil_id, finalizado_em desc);

-- ---------------------------------------------------------------------------
-- Regras de acesso de treinos, exercícios e histórico: chegam à família pelo
-- perfil (exercício → treino → perfil → família).
-- ---------------------------------------------------------------------------
create or replace function public.perfil_da_minha_familia(p_perfil uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfis
    where id = p_perfil and familia_id = public.minha_familia()
  );
$$;

create or replace function public.treino_da_minha_familia(p_treino uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.treinos t
    join public.perfis p on p.id = t.perfil_id
    where t.id = p_treino and p.familia_id = public.minha_familia()
  );
$$;

alter table public.treinos enable row level security;
alter table public.exercicios enable row level security;
alter table public.historico enable row level security;

grant select, insert, update, delete on public.treinos to authenticated;
grant select, insert, update, delete on public.exercicios to authenticated;
grant select, insert, delete on public.historico to authenticated;

drop policy if exists "familia acessa treinos" on public.treinos;
create policy "familia acessa treinos"
on public.treinos for all
to authenticated
using (public.perfil_da_minha_familia(perfil_id))
with check (public.perfil_da_minha_familia(perfil_id));

drop policy if exists "familia acessa exercicios" on public.exercicios;
create policy "familia acessa exercicios"
on public.exercicios for all
to authenticated
using (public.treino_da_minha_familia(treino_id))
with check (public.treino_da_minha_familia(treino_id));

drop policy if exists "familia acessa historico" on public.historico;
create policy "familia acessa historico"
on public.historico for all
to authenticated
using (public.perfil_da_minha_familia(perfil_id))
with check (public.perfil_da_minha_familia(perfil_id));

-- Confere o que as chaves estrangeiras sozinhas não garantem:
--   • o treino "da vez" precisa ser do próprio perfil;
--   • a conta ligada ao perfil precisa ser de alguém da mesma família.
create or replace function public.checar_perfil()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.treino_atual_id is not null and not exists (
    select 1 from public.treinos where id = new.treino_atual_id and perfil_id = new.id
  ) then
    raise exception 'O treino da vez precisa ser do próprio perfil';
  end if;

  if new.user_id is not null and not exists (
    select 1 from public.membros where user_id = new.user_id and familia_id = new.familia_id
  ) then
    raise exception 'A conta ligada ao perfil precisa ser de alguém da mesma família';
  end if;

  return new;
end;
$$;

drop trigger if exists checar_perfil on public.perfis;
create trigger checar_perfil
before insert or update of treino_atual_id, user_id, familia_id on public.perfis
for each row execute function public.checar_perfil();

-- ---------------------------------------------------------------------------
-- Finalizar treino
-- ---------------------------------------------------------------------------
-- Finaliza um treino de uma vez só: grava no histórico, desmarca os
-- checkboxes e define o próximo treino "da vez". Se uma parte falhar, nada
-- é gravado. Roda com as permissões de quem chamou (security invoker), então
-- um treino de outra família simplesmente não é encontrado.
create or replace function public.finalizar_treino(
  p_treino uuid,
  p_proximo uuid,
  p_duracao_segundos int default null,
  p_iniciado_em timestamptz default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_perfil uuid;
  v_nome text;
  v_registro uuid;
begin
  select perfil_id, nome into v_perfil, v_nome from public.treinos where id = p_treino;
  if v_perfil is null then
    raise exception 'Treino não encontrado';
  end if;
  if p_proximo is not null
     and not exists (select 1 from public.treinos where id = p_proximo and perfil_id = v_perfil) then
    raise exception 'O próximo treino precisa ser do mesmo perfil';
  end if;

  insert into public.historico
    (perfil_id, treino_id, treino_nome, iniciado_em, duracao_segundos, exercicios_feitos, exercicios_total, exercicios)
  select
    v_perfil,
    p_treino,
    v_nome,
    p_iniciado_em,
    -- Cronômetro esquecido ligado por mais de 24h: guarda sem duração.
    case when p_duracao_segundos between 0 and 86400 then p_duracao_segundos end,
    count(*) filter (where e.feito),
    count(e.id),
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'nome', e.nome, 'bloco', e.bloco, 'series', e.series,
          'repeticoes', e.repeticoes, 'carga', e.carga, 'feito', e.feito
        ) order by e.ordem
      ) filter (where e.id is not null),
      '[]'::jsonb
    )
  from (select 1) as um
  left join public.exercicios e on e.treino_id = p_treino
  returning id into v_registro;

  update public.exercicios set feito = false where treino_id = p_treino and feito;
  update public.perfis set treino_atual_id = coalesce(p_proximo, p_treino) where id = v_perfil;

  return v_registro;
end;
$$;

-- ---------------------------------------------------------------------------
-- Funções de família (o app chama com supabase.rpc)
-- ---------------------------------------------------------------------------

-- Cria a família e coloca quem está logado como administrador.
create or replace function public.criar_familia(p_nome text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_familia uuid;
begin
  if auth.uid() is null then
    raise exception 'Faça login primeiro';
  end if;
  if exists (select 1 from public.membros where user_id = auth.uid()) then
    raise exception 'Você já participa de uma família';
  end if;

  insert into public.familias (nome) values (trim(p_nome)) returning id into v_familia;
  insert into public.membros (familia_id, user_id, papel) values (v_familia, auth.uid(), 'admin');
  return v_familia;
end;
$$;

-- Gera um código de convite válido por 7 dias. Só o administrador.
create or replace function public.criar_convite()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_codigo text := replace(gen_random_uuid()::text, '-', '');
begin
  if not public.sou_admin() then
    raise exception 'Só quem administra a família pode convidar';
  end if;

  insert into public.convites (familia_id, codigo, criado_por)
  values (public.minha_familia(), v_codigo, auth.uid());
  return v_codigo;
end;
$$;

create or replace function public.cancelar_convite(p_convite uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.sou_admin() then
    raise exception 'Só quem administra a família pode cancelar convites';
  end if;
  delete from public.convites where id = p_convite and familia_id = public.minha_familia();
end;
$$;

-- Nome da família de um convite, para a tela "Você foi convidado para...".
-- Liberada também para quem ainda não entrou (anon). Sem linhas = código inválido.
create or replace function public.ver_convite(p_codigo text)
returns table (familia_nome text, valido boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select f.nome, c.expira_em > now()
  from public.convites c
  join public.familias f on f.id = c.familia_id
  where c.codigo = p_codigo;
$$;

-- Entra na família do convite. Aceitar de novo um convite da própria família
-- não dá erro (útil se a pessoa abrir o link duas vezes).
create or replace function public.aceitar_convite(p_codigo text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_familia uuid;
  v_atual uuid;
begin
  if auth.uid() is null then
    raise exception 'Faça login primeiro';
  end if;

  select familia_id into v_familia
  from public.convites
  where codigo = p_codigo and expira_em > now();
  if v_familia is null then
    raise exception 'Convite inválido ou vencido';
  end if;

  select familia_id into v_atual from public.membros where user_id = auth.uid();
  if v_atual = v_familia then
    return v_familia;
  elsif v_atual is not null then
    raise exception 'Você já participa de outra família';
  end if;

  insert into public.membros (familia_id, user_id, papel) values (v_familia, auth.uid(), 'membro');
  return v_familia;
end;
$$;

-- Torna alguém da família administrador ou membro comum. Só o administrador.
-- A família nunca fica sem administrador.
create or replace function public.definir_papel(p_user uuid, p_papel text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_familia uuid := public.minha_familia();
begin
  if not public.sou_admin() then
    raise exception 'Só quem administra a família pode mudar papéis';
  end if;
  if p_papel not in ('admin', 'membro') then
    raise exception 'Papel inválido';
  end if;
  if not exists (select 1 from public.membros where user_id = p_user and familia_id = v_familia) then
    raise exception 'Essa pessoa não é da sua família';
  end if;
  if p_papel = 'membro' and not exists (
    select 1 from public.membros
    where familia_id = v_familia and papel = 'admin' and user_id <> p_user
  ) then
    raise exception 'A família precisa de pelo menos uma pessoa administradora';
  end if;

  update public.membros set papel = p_papel where user_id = p_user;
end;
$$;

-- Tira alguém da família. Só o administrador; para sair você mesmo, use
-- sair_da_familia. Os perfis e treinos continuam na família.
create or replace function public.remover_membro(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_familia uuid := public.minha_familia();
begin
  if not public.sou_admin() then
    raise exception 'Só quem administra a família pode remover pessoas';
  end if;
  if p_user = auth.uid() then
    raise exception 'Para sair da família, use a opção Sair da família';
  end if;
  if not exists (select 1 from public.membros where user_id = p_user and familia_id = v_familia) then
    raise exception 'Essa pessoa não é da sua família';
  end if;

  update public.perfis set user_id = null where user_id = p_user;
  delete from public.membros where user_id = p_user;
end;
$$;

-- Sai da família. A última pessoa administradora não pode sair (a família
-- ficaria sem ninguém para administrá-la).
create or replace function public.sair_da_familia()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_familia uuid := public.minha_familia();
begin
  if v_familia is null then
    raise exception 'Você não participa de nenhuma família';
  end if;
  if public.sou_admin() and not exists (
    select 1 from public.membros
    where familia_id = v_familia and papel = 'admin' and user_id <> auth.uid()
  ) then
    raise exception 'Você é a única pessoa administradora. Torne outra pessoa administradora antes de sair';
  end if;

  update public.perfis set user_id = null where user_id = auth.uid();
  delete from public.membros where user_id = auth.uid();
end;
$$;

-- Pessoas da minha família, com nome e e-mail da conta (a tabela membros só
-- tem o id). security definer para ler auth.users, que o app não enxerga.
create or replace function public.membros_da_familia()
returns table (user_id uuid, papel text, nome text, email text, eu boolean, criado_em timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, m.papel,
         coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', split_part(u.email, '@', 1)),
         u.email::text,
         m.user_id = auth.uid(),
         m.criado_em
  from public.membros m
  join auth.users u on u.id = m.user_id
  where m.familia_id = public.minha_familia()
  order by m.papel, m.criado_em;
$$;

-- Exclui a conta de quem está logado (pedido da política de privacidade).
-- Se a pessoa é a única da família, a família vai junto, com perfis, treinos
-- e histórico. Se há outras pessoas, a família continua; mas a última pessoa
-- administradora precisa antes passar a administração para alguém.
create or replace function public.excluir_minha_conta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_familia uuid := public.minha_familia();
begin
  if auth.uid() is null then
    raise exception 'Faça login primeiro';
  end if;

  if v_familia is not null then
    if not exists (select 1 from public.membros where familia_id = v_familia and user_id <> auth.uid()) then
      delete from public.familias where id = v_familia;
    elsif public.sou_admin() and not exists (
      select 1 from public.membros
      where familia_id = v_familia and papel = 'admin' and user_id <> auth.uid()
    ) then
      raise exception 'Você é a única pessoa administradora. Torne outra pessoa administradora antes de excluir a conta';
    end if;
  end if;

  -- Apaga também membros (cascade); perfis ligados e convites ficam sem a conta.
  delete from auth.users where id = auth.uid();
end;
$$;

-- ---------------------------------------------------------------------------
-- Quem pode chamar cada função
-- ---------------------------------------------------------------------------
revoke execute on function
  public.minha_familia(),
  public.sou_admin(),
  public.perfil_da_minha_familia(uuid),
  public.treino_da_minha_familia(uuid),
  public.finalizar_treino(uuid, uuid, int, timestamptz),
  public.criar_familia(text),
  public.criar_convite(),
  public.cancelar_convite(uuid),
  public.ver_convite(text),
  public.aceitar_convite(text),
  public.definir_papel(uuid, text),
  public.remover_membro(uuid),
  public.sair_da_familia(),
  public.membros_da_familia(),
  public.excluir_minha_conta()
from public, anon;

grant execute on function
  public.minha_familia(),
  public.sou_admin(),
  public.perfil_da_minha_familia(uuid),
  public.treino_da_minha_familia(uuid),
  public.finalizar_treino(uuid, uuid, int, timestamptz),
  public.criar_familia(text),
  public.criar_convite(),
  public.cancelar_convite(uuid),
  public.ver_convite(text),
  public.aceitar_convite(text),
  public.definir_papel(uuid, text),
  public.remover_membro(uuid),
  public.sair_da_familia(),
  public.membros_da_familia(),
  public.excluir_minha_conta()
to authenticated;

grant execute on function public.ver_convite(text) to anon;

-- ---------------------------------------------------------------------------
-- Manter o projeto ativo
-- ---------------------------------------------------------------------------
-- No plano gratuito o Supabase pausa o projeto depois de uns dias sem uso.
-- Todo dia a Vercel chama esta função (api/manter-ativo.js, agendada no
-- vercel.json). Ela não lê nem grava nenhum dado: só devolve a hora do banco.
create or replace function public.ping()
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select now();
$$;

revoke all on function public.ping() from public;
grant execute on function public.ping() to anon, authenticated;

commit;
