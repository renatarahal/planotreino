import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// Versão desta publicação: o commit na Vercel, ou a hora do build. Vai dentro
// do app (__VERSAO__) e no arquivo /versao.json. O app aberto compara as duas
// para saber se já existe uma versão nova (ver src/lib/versao.js).
const VERSAO = process.env.VERCEL_GIT_COMMIT_SHA || `build-${Date.now()}`

function arquivoDeVersao() {
  return {
    name: 'arquivo-de-versao',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'versao.json', source: JSON.stringify({ versao: VERSAO }) })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), arquivoDeVersao()],
  define: {
    __VERSAO__: JSON.stringify(VERSAO),
  },

  // Testes automatizados (npm test). Ver a seção "Testes" no CLAUDE.md.
  test: {
    include: ['tests/**/*.test.js'],
    // Navegador simulado: as telas usam localStorage, document e window.
    // Os testes do banco escolhem o ambiente "node" no próprio arquivo.
    environment: 'happy-dom',
    // Os testes nunca falam com o Supabase: o app roda no modo demonstração,
    // com os dados no localStorage simulado.
    // Endereço e chave falsos: mesmo com o .env.local, nenhum teste alcança
    // um projeto do Supabase de verdade.
    env: {
      VITE_DEMO: 'true',
      VITE_SUPABASE_URL: 'http://127.0.0.1:1',
      VITE_SUPABASE_ANON_KEY: 'chave-falsa-dos-testes',
      VITE_LOGIN_CODIGO: 'false',
    },
    setupFiles: ['tests/preparar.js'],
    // O banco (PGlite) demora uns segundos para subir.
    testTimeout: 30000,
  },
})
