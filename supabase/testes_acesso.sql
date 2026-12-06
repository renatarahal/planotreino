-- Testes das regras de acesso entre famílias.
--
-- ⚠️ Rode SÓ no projeto de TESTE do Supabase, nunca no de produção.
-- Rode depois do schema.sql: SQL Editor > New query > colar > Run.
--
-- Cria contas, famílias e treinos de mentira, simula cada pessoa logada e
-- confere o que ela consegue ou não ver e alterar. No final, desfaz tudo
-- (rollback): o banco fica exatamente como estava.
--
-- Resultado esperado: a mensagem "Todos os testes de acesso passaram".
-- Se algum teste falhar, aparece um erro começando com "FALHOU:".
--
-- Personagens:
--   Ana   (a1) cria a Família 1 e é administradora
--   Bruno (a2) cria a Família 2
--   Caio  (a3) entra na Família 1 por convite, como membro comum
--   Dora  (a4) ainda não tem família

begin;

-- ---------------------------------------------------------------------------
-- Ferramentas dos testes (somem no rollback do final)
-- ---------------------------------------------------------------------------

-- Passa a agir como a pessoa indicada, igual ao app logado com a conta dela.
create function public._teste_como(p_user uuid)
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;

-- O comando precisa dar erro.
create function public._teste_deve_falhar(p_sql text, p_descricao text)
returns void
language plpgsql
as $$
begin
  begin
    execute p_sql;
  exception when others then
    return;
  end;
  raise exception 'FALHOU: %', p_descricao;
end;
$$;

-- A consulta precisa devolver o número esperado.
create function public._teste_igual(p_sql text, p_esperado bigint, p_descricao text)
returns void
language plpgsql
as $$
declare
  v_resultado bigint;
begin
  execute p_sql into v_resultado;
  if v_resultado is distinct from p_esperado then
    raise exception 'FALHOU: % (esperado %, veio %)', p_descricao, p_esperado, v_resultado;
  end if;
end;
$$;

grant execute on function public._teste_como(uuid), public._teste_deve_falhar(text, text),
  public._teste_igual(text, bigint, text) to authenticated, anon;

-- Contas de mentira
insert into auth.users (id, instance_id, aud, role, email)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@teste.invalid'),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bruno@teste.invalid'),
  ('00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'caio@teste.invalid'),
  ('00000000-0000-0000-0000-0000000000a4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'dora@teste.invalid');

-- ---------------------------------------------------------------------------
-- Ana monta a Família 1
-- ---------------------------------------------------------------------------
select public._teste_como('00000000-0000-0000-0000-0000000000a1');

select set_config('teste.familia1', public.criar_familia('Família 1')::text, true);
select public._teste_deve_falhar($$ select public.criar_familia('Outra') $$,
  'Ana criou uma segunda família');

-- Perfil sem informar a família: entra na família de quem está logado.
insert into public.perfis (id, nome) values ('00000000-0000-0000-0000-0000000000b1', 'Perfil da Ana');
insert into public.treinos (id, perfil_id, nome) values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1', 'Treino A');
insert into public.treinos (id, perfil_id, nome) values ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-0000000000b1', 'Treino B');
insert into public.exercicios (treino_id, nome, feito) values ('00000000-0000-0000-0000-0000000000c1', 'Agachamento', true);

select public._teste_igual($$ select count(*) from public.perfis where familia_id = current_setting('teste.familia1')::uuid $$, 1,
  'perfil da Ana não entrou na Família 1');

-- Fluxo normal do app continua funcionando
select public.finalizar_treino('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c3');
select public._teste_igual($$ select count(*) from public.historico $$, 1, 'Ana não vê o próprio histórico');
select public._teste_igual($$ select count(*) from public.exercicios where feito $$, 0, 'finalizar não desmarcou os exercícios');

select set_config('teste.convite', public.criar_convite(), true);
select public._teste_igual($$ select count(*) from public.convites $$, 1, 'Ana (admin) não vê o convite');

-- ---------------------------------------------------------------------------
-- Bruno monta a Família 2 e tenta mexer na Família 1
-- ---------------------------------------------------------------------------
select public._teste_como('00000000-0000-0000-0000-0000000000a2');

select public.criar_familia('Família 2');
insert into public.perfis (id, nome) values ('00000000-0000-0000-0000-0000000000b2', 'Perfil do Bruno');
insert into public.treinos (id, perfil_id, nome) values ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000b2', 'Treino A');

-- Não enxerga nada da Família 1
select public._teste_igual($$ select count(*) from public.familias $$, 1, 'Bruno vê outra família');
select public._teste_igual($$ select count(*) from public.membros $$, 1, 'Bruno vê membros de outra família');
select public._teste_igual($$ select count(*) from public.perfis $$, 1, 'Bruno vê perfis de outra família');
select public._teste_igual($$ select count(*) from public.treinos $$, 1, 'Bruno vê treinos de outra família');
select public._teste_igual($$ select count(*) from public.exercicios $$, 0, 'Bruno vê exercícios de outra família');
select public._teste_igual($$ select count(*) from public.historico $$, 0, 'Bruno vê histórico de outra família');
select public._teste_igual($$ select count(*) from public.convites $$, 0, 'Bruno vê convites de outra família');
select public._teste_igual($$ select count(*) from public.membros_da_familia() $$, 1, 'Bruno lista pessoas de outra família');

-- Não altera nem apaga nada da Família 1
select public._teste_igual($$ with x as (update public.perfis set nome = 'Invadido' where id = '00000000-0000-0000-0000-0000000000b1' returning 1) select count(*) from x $$, 0,
  'Bruno alterou perfil de outra família');
select public._teste_igual($$ with x as (delete from public.perfis where id = '00000000-0000-0000-0000-0000000000b1' returning 1) select count(*) from x $$, 0,
  'Bruno (admin da família dele) apagou perfil de outra família');
select public._teste_igual($$ with x as (delete from public.treinos where id = '00000000-0000-0000-0000-0000000000c1' returning 1) select count(*) from x $$, 0,
  'Bruno apagou treino de outra família');
select public._teste_igual($$ with x as (update public.familias set nome = 'Invadida' where id = current_setting('teste.familia1')::uuid returning 1) select count(*) from x $$, 0,
  'Bruno renomeou outra família');

-- Não cria nada na Família 1
select public._teste_deve_falhar($$ insert into public.perfis (nome, familia_id) values ('Intruso', current_setting('teste.familia1')::uuid) $$,
  'Bruno criou perfil em outra família');
select public._teste_deve_falhar($$ insert into public.treinos (perfil_id, nome) values ('00000000-0000-0000-0000-0000000000b1', 'Intruso') $$,
  'Bruno criou treino em perfil de outra família');
select public._teste_deve_falhar($$ insert into public.exercicios (treino_id, nome) values ('00000000-0000-0000-0000-0000000000c1', 'Intruso') $$,
  'Bruno criou exercício em treino de outra família');
select public._teste_deve_falhar($$ insert into public.historico (perfil_id, treino_nome) values ('00000000-0000-0000-0000-0000000000b1', 'Intruso') $$,
  'Bruno gravou histórico em perfil de outra família');
select public._teste_deve_falhar($$ update public.treinos set perfil_id = '00000000-0000-0000-0000-0000000000b1' where id = '00000000-0000-0000-0000-0000000000c2' $$,
  'Bruno moveu o próprio treino para perfil de outra família');
select public._teste_deve_falhar($$ update public.perfis set treino_atual_id = '00000000-0000-0000-0000-0000000000c1' where id = '00000000-0000-0000-0000-0000000000b2' $$,
  'Bruno apontou o treino da vez para treino de outra família');
select public._teste_deve_falhar($$ update public.perfis set user_id = '00000000-0000-0000-0000-0000000000a1' where id = '00000000-0000-0000-0000-0000000000b2' $$,
  'Bruno ligou o próprio perfil à conta de alguém de outra família');
select public._teste_deve_falhar($$ select public.finalizar_treino('00000000-0000-0000-0000-0000000000c1', null) $$,
  'Bruno finalizou treino de outra família');

-- Mexer direto nas tabelas de família não é permitido
select public._teste_deve_falhar($$ insert into public.membros (familia_id, user_id) values (current_setting('teste.familia1')::uuid, '00000000-0000-0000-0000-0000000000a2') $$,
  'Bruno se colocou como membro de outra família direto na tabela');
select public._teste_deve_falhar($$ insert into public.convites (familia_id, codigo) values (current_setting('teste.familia1')::uuid, 'falso') $$,
  'Bruno criou convite direto na tabela');

-- Convite: pode ver o nome da família, mas não entrar (já tem família)
select public._teste_igual($$ select count(*) from public.ver_convite(current_setting('teste.convite')) $$, 1,
  'ver_convite não achou o convite');
select public._teste_deve_falhar($$ select public.aceitar_convite(current_setting('teste.convite')) $$,
  'Bruno entrou em uma segunda família');

-- ---------------------------------------------------------------------------
-- Caio entra na Família 1 como membro comum
-- ---------------------------------------------------------------------------
select public._teste_como('00000000-0000-0000-0000-0000000000a3');

select public._teste_igual($$ select count(*) from public.perfis $$, 0, 'Caio vê perfis antes de entrar numa família');
select public.aceitar_convite(current_setting('teste.convite'));
select public.aceitar_convite(current_setting('teste.convite'));  -- abrir o link de novo não dá erro
select public._teste_igual($$ select count(*) from public.perfis $$, 1, 'Caio não vê o perfil da família');
select public._teste_igual($$ select count(*) from public.membros $$, 2, 'Caio não vê os membros da família');
select public._teste_igual($$ select count(*) from public.membros_da_familia() $$, 2, 'Caio não lista as pessoas da família');

-- Membro comum treina normalmente
insert into public.perfis (id, nome, user_id) values ('00000000-0000-0000-0000-0000000000b3', 'Perfil do Caio', '00000000-0000-0000-0000-0000000000a3');
select public._teste_igual($$ with x as (update public.exercicios set feito = true returning 1) select count(*) from x $$, 1,
  'Caio não marca exercício da família');

-- Tema do perfil: qualquer pessoa da família troca; só os temas que existem.
select public._teste_igual($$ select count(*) from public.perfis where id = '00000000-0000-0000-0000-0000000000b3' and tema = 'neon' $$, 1,
  'perfil novo não começou no tema neon');
select public._teste_igual($$ with x as (update public.perfis set tema = 'bambu' where id = '00000000-0000-0000-0000-0000000000b1' returning 1) select count(*) from x $$, 1,
  'Caio não trocou o tema de um perfil da família');
select public._teste_deve_falhar($$ update public.perfis set tema = 'rosa' where id = '00000000-0000-0000-0000-0000000000b3' $$,
  'aceitou um tema que não existe');

-- Editar perfil (nome, emoji, cor): qualquer pessoa da família.
select public._teste_igual($$ with x as (update public.perfis set nome = 'Ana', avatar = '🦊', cor = '#4d7cff' where id = '00000000-0000-0000-0000-0000000000b1' returning 1) select count(*) from x $$, 1,
  'Caio não editou um perfil da família');

-- Apagar perfil: só administrador ou a própria pessoa do perfil.
select public._teste_igual($$ with x as (delete from public.perfis where id = '00000000-0000-0000-0000-0000000000b1' returning 1) select count(*) from x $$, 0,
  'Caio (membro) apagou o perfil de outra pessoa');
insert into public.perfis (id, nome) values ('00000000-0000-0000-0000-0000000000b4', 'Perfil livre');
select public._teste_igual($$ with x as (delete from public.perfis where id = '00000000-0000-0000-0000-0000000000b4' returning 1) select count(*) from x $$, 0,
  'Caio (membro) apagou um perfil que não é dele');
-- Caio troca para o perfil livre, apaga e volta para o dele.
update public.perfis set user_id = null where id = '00000000-0000-0000-0000-0000000000b3';
update public.perfis set user_id = '00000000-0000-0000-0000-0000000000a3' where id = '00000000-0000-0000-0000-0000000000b4';
select public._teste_igual($$ with x as (delete from public.perfis where id = '00000000-0000-0000-0000-0000000000b4' returning 1) select count(*) from x $$, 1,
  'Caio não apagou o próprio perfil');
update public.perfis set user_id = '00000000-0000-0000-0000-0000000000a3' where id = '00000000-0000-0000-0000-0000000000b3';

-- Administradora apaga qualquer perfil da família, com os treinos junto.
insert into public.perfis (id, nome) values ('00000000-0000-0000-0000-0000000000b5', 'Perfil para apagar');
insert into public.treinos (id, perfil_id, nome) values ('00000000-0000-0000-0000-0000000000c5', '00000000-0000-0000-0000-0000000000b5', 'Treino X');
select public._teste_como('00000000-0000-0000-0000-0000000000a1');
select public._teste_igual($$ with x as (delete from public.perfis where id = '00000000-0000-0000-0000-0000000000b5' returning 1) select count(*) from x $$, 1,
  'Ana (admin) não apagou um perfil da família');
select public._teste_igual($$ select count(*) from public.treinos where perfil_id = '00000000-0000-0000-0000-0000000000b5' $$, 0,
  'os treinos do perfil apagado sobraram');
select public._teste_como('00000000-0000-0000-0000-0000000000a3');

-- ...mas não administra
select public._teste_igual($$ select count(*) from public.convites $$, 0, 'membro comum vê convites');
select public._teste_deve_falhar($$ select public.criar_convite() $$, 'membro comum gerou convite');
select public._teste_deve_falhar($$ select public.definir_papel('00000000-0000-0000-0000-0000000000a3', 'admin') $$,
  'membro comum se promoveu a administrador');
select public._teste_deve_falhar($$ select public.remover_membro('00000000-0000-0000-0000-0000000000a1') $$,
  'membro comum removeu alguém');
select public._teste_igual($$ with x as (update public.familias set nome = 'Renomeada' returning 1) select count(*) from x $$, 0,
  'membro comum renomeou a família');

-- ---------------------------------------------------------------------------
-- Dora: convites vencidos e cancelados não funcionam
-- ---------------------------------------------------------------------------
reset role;
insert into public.convites (familia_id, codigo, expira_em)
values (current_setting('teste.familia1')::uuid, 'convite-vencido', now() - interval '1 minute');

select public._teste_como('00000000-0000-0000-0000-0000000000a4');
select public._teste_deve_falhar($$ select public.aceitar_convite('convite-vencido') $$, 'Dora entrou com convite vencido');
select public._teste_deve_falhar($$ select public.aceitar_convite('nao-existe') $$, 'Dora entrou com convite inexistente');

select public._teste_como('00000000-0000-0000-0000-0000000000a1');
select public.cancelar_convite(id) from public.convites where codigo = current_setting('teste.convite');

select public._teste_como('00000000-0000-0000-0000-0000000000a4');
select public._teste_deve_falhar($$ select public.aceitar_convite(current_setting('teste.convite')) $$, 'Dora entrou com convite cancelado');
select public._teste_igual($$ select count(*) from public.perfis $$, 0, 'Dora vê perfis sem ter família');
select public._teste_deve_falhar($$ insert into public.perfis (nome) values ('Sem família') $$, 'Dora criou perfil sem ter família');

-- ---------------------------------------------------------------------------
-- Administração: papéis, remover e sair
-- ---------------------------------------------------------------------------
select public._teste_como('00000000-0000-0000-0000-0000000000a1');

select public._teste_deve_falhar($$ select public.sair_da_familia() $$, 'a única administradora saiu da família');
select public._teste_deve_falhar($$ select public.definir_papel('00000000-0000-0000-0000-0000000000a1', 'membro') $$,
  'a família ficou sem administrador');
select public._teste_deve_falhar($$ select public.remover_membro('00000000-0000-0000-0000-0000000000a2') $$,
  'Ana removeu alguém de outra família');
select public._teste_igual($$ with x as (update public.familias set nome = 'Família 1 renomeada' returning 1) select count(*) from x $$, 1,
  'admin não conseguiu renomear a família');

select public.remover_membro('00000000-0000-0000-0000-0000000000a3');
select public._teste_igual($$ select count(*) from public.perfis where user_id is not null $$, 0,
  'perfil continuou ligado a quem saiu da família');

select public._teste_como('00000000-0000-0000-0000-0000000000a3');
select public._teste_igual($$ select count(*) from public.perfis $$, 0, 'Caio ainda vê a família depois de removido');

-- ---------------------------------------------------------------------------
-- Visitante sem login
-- ---------------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select public._teste_deve_falhar($$ select public.criar_familia('Anônima') $$, 'visitante criou família');
select public._teste_deve_falhar($$ select * from public.membros_da_familia() $$, 'visitante listou pessoas');
select public._teste_deve_falhar($$ select public.excluir_minha_conta() $$, 'visitante chamou excluir conta');
select public._teste_igual($$ select count(*) from public.ver_convite('convite-vencido') $$, 1, 'visitante não consegue ver convite');
-- A visita diária da Vercel (api/manter-ativo.js) entra sem login.
select public._teste_igual($$ select count(*) from (select public.ping() as agora) x where agora is not null $$, 1,
  'visitante não consegue chamar ping');
-- Tabelas: ou dá erro de permissão ou não devolve nada; as duas coisas servem.
do $$
declare
  v_tabela text;
  v_total bigint;
begin
  foreach v_tabela in array array['familias', 'membros', 'convites', 'perfis', 'treinos', 'exercicios', 'historico'] loop
    begin
      execute format('select count(*) from public.%I', v_tabela) into v_total;
    exception when insufficient_privilege then
      v_total := 0;
    end;
    if v_total <> 0 then
      raise exception 'FALHOU: visitante sem login vê a tabela %', v_tabela;
    end if;
  end loop;
end;
$$;


-- ---------------------------------------------------------------------------
-- Excluir a própria conta (por último: apaga as famílias de teste)
-- ---------------------------------------------------------------------------
reset role;
-- Bruno é o único da Família 2: a família vai junto, com perfis e treinos.
select public._teste_como('00000000-0000-0000-0000-0000000000a2');
select set_config('teste.familia2', public.minha_familia()::text, true);
select public.excluir_minha_conta();
reset role;
select public._teste_igual($$ select count(*) from auth.users where id = '00000000-0000-0000-0000-0000000000a2' $$, 0,
  'a conta do Bruno não foi apagada');
select public._teste_igual($$ select count(*) from public.familias where id = current_setting('teste.familia2')::uuid $$, 0,
  'a família do Bruno sobrou sem ninguém');
select public._teste_igual($$ select count(*) from public.perfis where familia_id = current_setting('teste.familia2')::uuid $$, 0,
  'perfis da família do Bruno sobraram');
select public._teste_igual($$ select count(*) from public.familias where id = current_setting('teste.familia1')::uuid $$, 1,
  'excluir a conta do Bruno apagou a família da Ana');

-- Dora entra na Família 1 como membro.
insert into public.membros (familia_id, user_id, papel)
values (current_setting('teste.familia1')::uuid, '00000000-0000-0000-0000-0000000000a4', 'membro');

-- Ana é a única administradora e há outra pessoa: precisa passar o cargo antes.
select public._teste_como('00000000-0000-0000-0000-0000000000a1');
select public._teste_deve_falhar($$ select public.excluir_minha_conta() $$,
  'a única administradora excluiu a conta deixando a família sem admin');

-- Dora (membro) exclui a conta: a família continua.
select public._teste_como('00000000-0000-0000-0000-0000000000a4');
select public.excluir_minha_conta();
reset role;
select public._teste_igual($$ select count(*) from public.membros where familia_id = current_setting('teste.familia1')::uuid $$, 1,
  'excluir a conta de um membro mexeu nos outros membros');
select public._teste_igual($$ select count(*) from public.perfis where familia_id = current_setting('teste.familia1')::uuid $$, 2,
  'excluir a conta de um membro apagou perfis da família');

-- Agora sozinha, Ana exclui a conta e a família vai junto.
select public._teste_como('00000000-0000-0000-0000-0000000000a1');
select public.excluir_minha_conta();
reset role;
select public._teste_igual($$ select count(*) from public.familias where id = current_setting('teste.familia1')::uuid $$, 0,
  'a família da Ana sobrou sem ninguém');
select public._teste_igual($$ select count(*) from public.treinos where perfil_id in ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b3') $$, 0,
  'treinos da família da Ana sobraram');

rollback;

select 'Todos os testes de acesso passaram' as resultado;
