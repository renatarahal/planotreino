-- Migração para várias famílias: PASSO 1 de 2.
--
-- Use só em um banco que já existia antes das famílias (o de produção e o de
-- teste montado igual a ele). Em um banco novo, rode apenas o schema.sql.
--
-- Ordem:
--   1. Este arquivo: cria a "Família Rahal", coloca nela todos os perfis que
--      já existem e torna a conta compartilhada a administradora.
--   2. Depois, o schema.sql: cria as funções, aplica as regras de acesso por
--      família e torna a família obrigatória em cada perfil.
--
-- Rode no Supabase: SQL Editor > New query > colar > Run.
-- Pode rodar mais de uma vez: se os perfis já têm família, não faz nada.
-- Se der erro, nada é gravado.

begin;

create table if not exists public.familias (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 60),
  criado_em timestamptz not null default now()
);

-- user_id único: cada pessoa participa de uma família só.
create table if not exists public.membros (
  familia_id uuid not null references public.familias(id) on delete cascade,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  papel text not null default 'membro' check (papel in ('admin', 'membro')),
  criado_em timestamptz not null default now(),
  primary key (familia_id, user_id)
);

alter table public.familias enable row level security;
alter table public.membros enable row level security;

alter table public.perfis
  add column if not exists familia_id uuid references public.familias(id) on delete cascade;

do $$
declare
  v_usuarios int;
  v_user uuid;
  v_familia uuid;
begin
  if not exists (select 1 from public.perfis where familia_id is null) then
    raise notice 'Nenhum perfil sem família: nada a migrar.';
    return;
  end if;

  -- Hoje só existe a conta compartilhada. Se houver outra, é melhor parar do
  -- que adivinhar quem deve virar administrador.
  select count(*) into v_usuarios from auth.users;
  if v_usuarios <> 1 then
    raise exception 'Esperava exatamente 1 conta em Authentication > Users (a conta compartilhada), mas há %.', v_usuarios;
  end if;
  select id into v_user from auth.users;

  select familia_id into v_familia from public.membros where user_id = v_user;
  if v_familia is null then
    insert into public.familias (nome) values ('Família Rahal') returning id into v_familia;
    insert into public.membros (familia_id, user_id, papel) values (v_familia, v_user, 'admin');
  end if;

  update public.perfis set familia_id = v_familia where familia_id is null;
end;
$$;

commit;
