import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'
// Logo no início: o navegador avisa uma vez só, ao carregar a página, que o
// app pode ser instalado. Se o aviso chegar antes da tela de treinos abrir,
// o botão "Instalar app" não apareceria.
import './lib/pwa'
import { ehErroDeVersao, recarregarParaVersaoNova, vigiarVersao } from './lib/versao'

// Versão nova publicada: avisa ao voltar para o app (no npm run dev não há
// /versao.json, então não confere).
if (import.meta.env.PROD) vigiarVersao()

// O app antigo aberto não acha mais uma tela da versão anterior: recarrega
// direto na tela que a pessoa tentou abrir, já com a versão nova. (Só as telas
// do router são carregadas sob demanda; o erro chega aqui.)
router.onError((erro, destino) => {
  if (ehErroDeVersao(erro)) recarregarParaVersaoNova(destino?.fullPath)
})

createApp(App).use(router).mount('#app')
