import { ref, onMounted, onUnmounted } from 'vue'
import { translationService } from '@/services/translations'

// Expõe uma API reativa de tradução para componentes que precisam atualizar o
// template quando o idioma muda.
export function useTranslations() {
  const currentLanguage = ref(translationService.getLanguage())
  const forceUpdate = ref(0)
  
  // Encaminha a chave ao serviço central, que escolhe a tradução atual.
  const $t = (key) => {
    const result = translationService.t(key)
    return result
  }

  // Sincroniza o estado local e força a atualização de trechos keyed do template.
  const handleLanguageChange = (event) => {
    currentLanguage.value = event.detail
    forceUpdate.value++
    console.log('🌍 Idioma alterado para:', event.detail, 'ForceUpdate:', forceUpdate.value)
  }

  // Escuta apenas durante a vida do componente para não reter instâncias desmontadas.
  onMounted(() => {
    window.addEventListener('languageChanged', handleLanguageChange)
  })

  // Para de escutar o evento global assim que o componente deixa de existir.
  onUnmounted(() => {
    window.removeEventListener('languageChanged', handleLanguageChange)
  })

  return {
    $t,
    currentLanguage,
    forceUpdate
  }
}