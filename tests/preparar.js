import { afterEach, beforeEach, vi } from 'vitest'

// Cada teste começa com o "navegador" limpo: sem dados do modo demonstração,
// sem perfil escolhido e sem tema.
beforeEach(() => {
  if (typeof localStorage !== 'undefined') localStorage.clear()
  if (typeof sessionStorage !== 'undefined') sessionStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
