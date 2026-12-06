-- Copia os dados da PRODUÇÃO para o projeto de teste: PASSO 1 de 2.
--
-- Rode no projeto de PRODUÇÃO: SQL Editor > New query > colar > Run.
-- Só LÊ os dados, não altera nada.
--
-- O resultado é uma célula única com um texto em JSON (perfis, treinos,
-- exercícios e histórico). Clique com o botão direito na célula >
-- "Copy cell content" e cole no lugar indicado do importar_dados.sql.

select jsonb_build_object(
  'perfis', coalesce((
    select jsonb_agg(to_jsonb(p) order by p.criado_em) from public.perfis p
  ), '[]'::jsonb),
  'treinos', coalesce((
    select jsonb_agg(to_jsonb(t) order by t.criado_em) from public.treinos t
  ), '[]'::jsonb),
  'exercicios', coalesce((
    select jsonb_agg(to_jsonb(e) order by e.treino_id, e.ordem) from public.exercicios e
  ), '[]'::jsonb),
  'historico', coalesce((
    select jsonb_agg(to_jsonb(h) order by h.finalizado_em) from public.historico h
  ), '[]'::jsonb)
)::text as dados;
