import { translationService } from '@/services/translations'

export default {
  // Registra a função de tradução nos templates e permite injetar o serviço.
  install: (app) => {
    app.config.globalProperties.$t = (key) => translationService.t(key)
    
    // Fornecer o serviço de tradução via provide/inject
    app.provide('translationService', translationService)
  }
}