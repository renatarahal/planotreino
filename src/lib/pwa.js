import { ref } from 'vue'

// Captura o evento do navegador antes de ele mostrar o banner automático.
// O evento só existe no Chrome/Android e em alguns browsers que suportam PWA.
// No Safari/iOS ele nunca dispara.
let promptSalvo = null
export const podeInstalar = ref(false)
export const jaInstalado = ref(window.matchMedia('(display-mode: standalone)').matches)

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  promptSalvo = e
  if (!jaInstalado.value) podeInstalar.value = true
})

window.addEventListener('appinstalled', () => {
  jaInstalado.value = true
  podeInstalar.value = false
  promptSalvo = null
})

export async function instalar() {
  if (!promptSalvo) return
  promptSalvo.prompt()
  const { outcome } = await promptSalvo.userChoice
  if (outcome === 'accepted') {
    podeInstalar.value = false
    promptSalvo = null
  }
}

// iPhone: detecta Safari sem suporte a beforeinstallprompt
export const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent)
  && !window.navigator.standalone
  && !/chrome|crios|fxios/i.test(navigator.userAgent)
