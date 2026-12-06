import { createClient } from '@supabase/supabase-js'

// trim: ignora espaços ou tabulações coladas sem querer no Vercel / .env
const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

if (!url || !anonKey) {
  throw new Error(
    'Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env.local (veja .env.example).',
  )
}

// pkce: na volta do login com Google, a URL traz um código que o próprio
// cliente troca pela sessão ao carregar a página (detectSessionInUrl).
export const supabase = createClient(url, anonKey, {
  auth: { flowType: 'pkce' },
})
