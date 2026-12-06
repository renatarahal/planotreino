import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'
// Logo no início: o navegador avisa uma vez só, ao carregar a página, que o
// app pode ser instalado. Se o aviso chegar antes da tela de treinos abrir,
// o botão "Instalar app" não apareceria.
import './lib/pwa'

createApp(App).use(router).mount('#app')
