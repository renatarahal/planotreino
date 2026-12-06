-- Copia os dados da PRODUÇÃO para o projeto de teste: PASSO 2 de 2.
--
-- ⚠️ Rode SÓ no projeto de TESTE, nunca no de produção.
--
-- Antes: no projeto de teste, rode o schema.sql ANTIGO (o da branch main),
-- para o banco ficar igual ao de produção. Este import é feito antes da
-- migração para famílias, justamente para testar a migração com dados reais.
--
-- Como usar:
--   1. Rode o exportar_dados.sql na produção e copie a célula do resultado.
--   2. Mais abaixo, apague a palavra que está entre os dois $dados_producao$
--      e cole no lugar dela o texto copiado.
--   3. Rode no projeto de teste: SQL Editor > New query > colar > Run.
--
-- Os IDs são mantidos iguais aos da produção. Se o banco de teste já tiver
-- perfis, o script para sem mexer em nada. Se der erro, nada é gravado.

do $importar$
declare
  d jsonb := $dados_producao$COLE_AQUI$dados_producao$;
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'perfis' and column_name = 'familia_id'
  ) then
    raise exception 'Este banco já foi migrado para famílias. Rode o import num banco com o schema.sql antigo (da branch main).';
  end if;

  if exists (select 1 from public.perfis) then
    raise exception 'O banco já tem perfis. O import é só para um banco de teste vazio.';
  end if;

  -- Perfis primeiro sem o "treino da vez", porque os treinos ainda não existem.
  insert into public.perfis (id, nome, avatar, cor, criado_em)
  select id, nome, avatar, cor, criado_em
  from jsonb_populate_recordset(null::public.perfis, d->'perfis');

  insert into public.treinos (id, perfil_id, nome, foco, observacoes, ordem, criado_em)
  select id, perfil_id, nome, foco, observacoes, ordem, criado_em
  from jsonb_populate_recordset(null::public.treinos, d->'treinos');

  insert into public.exercicios
    (id, treino_id, ordem, bloco, nome, grupo_muscular, equipamento, series, repeticoes,
     carga, descanso_segundos, metodo, observacoes, video_url, feito, criado_em)
  select id, treino_id, ordem, bloco, nome, grupo_muscular, equipamento, series, repeticoes,
     carga, descanso_segundos, metodo, observacoes, video_url, feito, criado_em
  from jsonb_populate_recordset(null::public.exercicios, d->'exercicios');

  update public.perfis p
  set treino_atual_id = origem.treino_atual_id
  from jsonb_populate_recordset(null::public.perfis, d->'perfis') as origem
  where p.id = origem.id and origem.treino_atual_id is not null;

  insert into public.historico
    (id, perfil_id, treino_id, treino_nome, iniciado_em, finalizado_em, duracao_segundos,
     exercicios_feitos, exercicios_total, exercicios)
  select id, perfil_id, treino_id, treino_nome, iniciado_em, finalizado_em, duracao_segundos,
     exercicios_feitos, exercicios_total, exercicios
  from jsonb_populate_recordset(null::public.historico, d->'historico');

  raise notice 'Importados: % perfis, % treinos, % exercícios, % registros de histórico',
    jsonb_array_length(d->'perfis'), jsonb_array_length(d->'treinos'),
    jsonb_array_length(d->'exercicios'), jsonb_array_length(d->'historico');
end;
$importar$;

-- Conferência: deve bater com a produção.
select
  (select count(*) from public.perfis) as perfis,
  (select count(*) from public.treinos) as treinos,
  (select count(*) from public.exercicios) as exercicios,
  (select count(*) from public.historico) as historico;
