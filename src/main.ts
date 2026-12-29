// Ponto de entrada: registra os serviços globais antes de montar a interface.
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import store from './store'

// O plugin instala $t globalmente e disponibiliza o serviço de tradução via provide.
const translationPlugin = require('./plugins/translations').default

// O Vuex é registrado mesmo sem estado atual; router escolhe a página e o
// plugin de tradução habilita os textos localizados nos componentes.
createApp(App)
  .use(store)
  .use(router)
  .use(translationPlugin)
  .mount('#app')