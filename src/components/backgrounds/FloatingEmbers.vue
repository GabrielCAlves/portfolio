<!-- Fundo da seção Projetos que mantém brasas animadas dentro do contêiner. -->
<template>
  <div class="embers-container">
    <div v-for="ember in embers" 
         :key="ember.id" 
         class="ember"
         :style="ember.style"
         @animationend="removeEmber(ember.id)">
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'

const embers = ref([])
let nextId = 0
let animationFrameId = null
let isActive = true

// Cria uma brasa com id e valores aleatórios usados pelos estilos CSS.
const createEmber = () => {
  const size = Math.random() * 8 + 8
  const duration = Math.random() * 30 + 5
  const delay = Math.random() * 3
  
  const ember = {
    id: nextId++,
    style: {
      left: `${Math.random() * 100}%`,
      width: `${size}px`,
      height: `${size}px`,
      animationDuration: `${duration}s`,
      animationDelay: `${delay}s`
    }
  }
  
  embers.value.push(ember)
}

// Remove a brasa que terminou a animação e repõe outra enquanto ativo.
const removeEmber = (id) => {
  const index = embers.value.findIndex(e => e.id === id)
  if (index !== -1) {
    embers.value.splice(index, 1)
    if (isActive) {
      createEmber()
    }
  }
}

// Mantém a quantidade-alvo de brasas sem continuar o ciclo quando inativo.
const maintainEmberCount = () => {
  if (!isActive) return
  
  const targetCount = 80
  const currentCount = embers.value.length
  
  if (currentCount < targetCount) {
    const toAdd = Math.min(targetCount - currentCount, 10)
    for (let i = 0; i < toAdd; i++) {
      createEmber()
    }
  }
  
  animationFrameId = requestAnimationFrame(maintainEmberCount)
}

// Pausa visualmente fora da tela e repõe partículas quando o fundo reaparece.
const setupVisibilityObserver = () => {
  const container = document.querySelector('.embers-container')
  if (!container) return
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      isActive = entry.isIntersecting
      
      if (!isActive) {
        container.style.opacity = '0'
      } else {
        container.style.opacity = '1'
        if (embers.value.length < 50) {
          for (let i = 0; i < 50; i++) {
            createEmber()
          }
        }
      }
    })
  }, { threshold: 0.1 })
  
  observer.observe(container)
  return observer
}

// Cria partículas iniciais, inicia manutenção e observa visibilidade/tamanho.
onMounted(() => {
  for (let i = 0; i < 40; i++) {
    createEmber()
  }
  
  animationFrameId = requestAnimationFrame(maintainEmberCount)
  
  const observer = setupVisibilityObserver()
  
  nextTick(() => {
    const container = document.querySelector('.embers-container')
    if (container) {
      const parent = container.parentElement
      if (parent) {
        // Ajusta a posição e as dimensões do fundo conforme o elemento pai.
        const updateSize = () => {
          const rect = parent.getBoundingClientRect()
          container.style.position = 'absolute'
          container.style.top = '0'
          container.style.left = '0'
          container.style.width = `${rect.width}px`
          container.style.height = `${rect.height}px`
        }
        
        updateSize()
        
        const resizeObserver = new ResizeObserver(updateSize)
        resizeObserver.observe(parent)
        
        // Desconecta o observador de tamanho antes de liberar o componente.
        onBeforeUnmount(() => {
          resizeObserver.disconnect()
        })
      }
    }
  })
  
  // Para a manutenção e desconecta observadores ao desmontar a seção.
  onBeforeUnmount(() => {
    isActive = false
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId)
    }
    if (observer) {
      observer.disconnect()
    }
  })
})
</script>

<style scoped>
.embers-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100% !important;
  pointer-events: none;
  background: #080c16;
  z-index: 1;
}

.ember {
  position: absolute;
  bottom: -20px;
  width: 12px;
  height: 12px;
  background: radial-gradient(circle, rgba(255, 140, 0, 1) 0%, rgba(255, 69, 0, 0.9) 60%, rgba(0, 0, 0, 0) 100%);
  border-radius: 50%;
  pointer-events: none;
  animation: rise linear infinite, drift ease-in-out infinite;
  opacity: 0.8;
  will-change: transform, opacity;
}

@keyframes rise {
  0% {
    transform: translateY(0) scale(0.3);
    opacity: 0;
    bottom: -20px;
  }
  10% {
    opacity: 0.8;
  }
  50% {
    opacity: 1;
    transform: translateY(-50vh) scale(0.8);
  }
  90% {
    opacity: 0.5;
  }
  100% {
    transform: translateY(-110vh) scale(1.1);
    opacity: 0;
    bottom: 100%;
  }
}

@keyframes drift {
  0%, 100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(15px);
  }
  75% {
    transform: translateX(-15px);
  }
}
</style>