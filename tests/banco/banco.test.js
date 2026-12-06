// @vitest-environment node
//
// Testes do banco: roda o schema.sql e o testes_acesso.sql num PostgreSQL de
// verdade que funciona dentro do Node (PGlite), sem tocar em nenhum projeto
// do Supabase. Cada teste começa com um banco novo e vazio.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'

const sql = (arquivo) => readFileSync(`supabase/${arquivo}`, 'utf8')

// Imita o que o Supabase já traz: os papéis anon e authenticated, a tabela de
// contas (auth.users), auth.uid() e as permissões padrão do esquema public.
const AMBIENTE_SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  grant usage on schema public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
  create schema auth;
  grant usage on schema auth to anon, authenticated;
  create table auth.users (
    id uuid primary key, instance_id uuid, aud text, role text, email text, raw_user_meta_data jsonb
  );
  create function auth.uid() returns uuid language sql stable as $$
    select coalesce(
      nullif(current_setting('request.jwt.claim.sub', true), ''),
      (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
    )::uuid
  $$;
  grant execute on function auth.uid() to anon, authenticated;
`

// Age como a pessoa logada, igual ao app.
const como = (userId) => `
  set local role authenticated;
  select set_config('request.jwt.claims', '{"sub":"${userId}","role":"authenticated"}', true);
`

const RENATA = '00000000-0000-0000-0000-00000000aaaa'
const CHRISTIAN = '00000000-0000-0000-0000-00000000bbbb'

let db

async function bancoNovo() {
  const banco = new PGlite()
  await banco.exec(AMBIENTE_SUPABASE)
  await banco.exec(sql('schema.sql'))
  return banco
}

const valor = async (consulta) => Object.values((await db.query(consulta)).rows[0])[0]

describe('Banco (schema.sql)', () => {
  beforeEach(async () => {
    db = await bancoNovo()
  })

  it('pode rodar o schema.sql de novo sem erro (como no dia a dia)', async () => {
    await expect(db.exec(sql('schema.sql'))).resolves.toBeDefined()
  })

  it('passa em todos os testes de acesso entre famílias (testes_acesso.sql)', async () => {
    const resultado = await db.exec(sql('testes_acesso.sql'))
    expect(resultado.at(-1).rows[0].resultado).toBe('Todos os testes de acesso passaram')
    // O arquivo desfaz tudo no final.
    expect(await valor('select count(*)::int from public.familias')).toBe(0)
  })

  it('fluxo do app: criar família, perfil, treino e finalizar', async () => {
    await db.exec(`insert into auth.users (id, email) values ('${RENATA}', 'renata@exemplo.com')`)
    const r = await db.exec(`
      begin;
      ${como(RENATA)}
      select public.criar_familia('Família Teste');
      insert into public.perfis (id, nome) values ('00000000-0000-0000-0000-0000000000f1', 'Renata');
      insert into public.treinos (id, perfil_id, nome)
        values ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000f1', 'Treino A');
      insert into public.exercicios (treino_id, nome, ordem, feito) values
        ('00000000-0000-0000-0000-0000000000f2', 'Agachamento', 0, true),
        ('00000000-0000-0000-0000-0000000000f2', 'Prancha', 1, false);
      select public.finalizar_treino('00000000-0000-0000-0000-0000000000f2', null, 1800, now());
      select
        (select exercicios_feitos from public.historico) as feitos,
        (select exercicios_total from public.historico) as total,
        (select count(*) from public.exercicios where feito)::int as ainda_marcados,
        (select jsonb_array_length(exercicios) from public.historico) as no_snapshot,
        (select tema from public.perfis) as tema;
      commit;
    `)
    expect(r.at(-2).rows[0]).toEqual({ feitos: 1, total: 2, ainda_marcados: 0, no_snapshot: 2, tema: 'neon' })
  })

  it('convite: Christian entra pela família da Renata como membro', async () => {
    await db.exec(`insert into auth.users (id, email) values ('${RENATA}', 'r@exemplo.com'), ('${CHRISTIAN}', 'c@exemplo.com')`)
    const codigo = (
      await db.exec(`begin; ${como(RENATA)} select public.criar_familia('Família Teste'); select public.criar_convite() as codigo; commit;`)
    ).at(-2).rows[0].codigo
    expect(codigo).toMatch(/^[0-9a-f]{32}$/)

    const membros = await db.exec(`
      begin;
      ${como(CHRISTIAN)}
      select public.aceitar_convite('${codigo}');
      select count(*)::int as n, string_agg(papel, ',' order by papel) as papeis from public.membros_da_familia();
      commit;
    `)
    expect(membros.at(-2).rows[0]).toEqual({ n: 2, papeis: 'admin,membro' })
  })

  it('a família nunca fica sem administrador', async () => {
    await db.exec(`insert into auth.users (id, email) values ('${RENATA}', 'r@exemplo.com')`)
    await db.exec(`begin; ${como(RENATA)} select public.criar_familia('Família Teste'); commit;`)
    await expect(
      db.exec(`begin; ${como(RENATA)} select public.sair_da_familia(); commit;`),
    ).rejects.toThrow(/única pessoa administradora/)
  })
})
