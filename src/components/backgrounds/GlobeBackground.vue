<!-- Fundo Three.js da seção Contatos, interativo por mouse/toque e controles. -->
<template>
  <div ref="containerRef" class="globe-container">
    <button class="toggle-controls-btn" @click="toggleControls">
      {{ controlsVisible ? '▲' : '▼' }}
    </button>

    <div class="globe-controls" :class="{ 'controls-hidden': !controlsVisible }">
      
      <div class="controls-content">
        <div class="control-group">
          <div class="color-picker-wrapper">
            <label>🎨 {{ $t('contacts.globebackground.color') }}</label>
            <div class="color-display" id="colorDisplay" style="background: #ff6688"></div>
            <input type="color" id="corSeletor" value="#ff6688" style="position: absolute; opacity: 0; width: 0; height: 0; pointer-events: none;">
          </div>
          <button id="btnAplicarCor">🌈 {{ $t('contacts.globebackground.usecolor') }}</button>
          <button id="btnResetarCores">🛰️ {{ $t('contacts.globebackground.satellitemap') }}</button>
        </div>
        
        <div class="control-group">
          <div class="slider-container">
            <label>🔘 {{ $t('contacts.globebackground.dots') }}:</label>
            <input type="range" id="pontoSlider" min="3000" max="45000" step="500" value="22000">
            <span id="pontoCountValue">22.0k</span>
          </div>
          <button id="btnRegenerar">🔄 {{ $t('contacts.globebackground.reload') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useTranslations } from '@/composables/useTranslations'

const { $t } = useTranslations()

const containerRef = ref(null)
let scene = null
let camera = null
let renderer = null
let earthGroup = null
let animationId = null
let cleanupFunctions = []

let pontosGloboMesh = null
let estrelas = null
let coresOriginaisArray = null
let usandoCoresOriginais = true
let corSolidaAtual = null
let texturaSatelite = null
let texturaCarregada = false

let QUANTIDADE_PONTOS_ATUAL = 22000
const TAMANHO_PONTO = 0.042
const ROTACAO_AUTOMATICA_VEL = 0.0008

let targetRotationY = 0
let currentRotY = 0
let autoRotateAngle = 0
let targetRotationX = 0
let currentRotX = 0
let isDragging = false
let lastMouseX = 0, lastMouseY = 0
let autoRotate = true
const SENSIBILIDADE = 0.006

const controlsVisible = ref(true)

// Alterna a exibição do painel de opções do globo.
const toggleControls = () => {
  controlsVisible.value = !controlsVisible.value
}

// Cria a cena Three.js, globo, estrelas, interações e controles de cor/densidade.
const initThree = () => {
  const container = containerRef.value
  if (!container) return

  const rect = container.getBoundingClientRect()

  const width = rect.width
  const height = rect.height
  
  if (width < 100 || height < 100) {
    setTimeout(() => initThree(), 100)
    return
  }
  
  import('three').then((THREE) => {
    
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030318);
    scene.fog = new THREE.FogExp2(0x030318, 0.0004);
    
    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0.1, 3.5);
    camera.lookAt(0, 0, 0);
    
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    
    earthGroup = new THREE.Group();
    scene.add(earthGroup);
    earthGroup.rotation.y = 0;
    
    const TEXTURA_URL = 'https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg';
    const TEXTURA_FALLBACK = 'https://threejs.org/examples/textures/planets/earth_day_2048x1024.jpg';
    
    // Carrega a textura de superfície usada para colorir os pontos do globo.
    function carregarTexturaSatelite() {
      return new Promise((resolve, reject) => {
        const textureLoader = new THREE.TextureLoader();
        textureLoader.load(TEXTURA_URL, 
          (texture) => {
            texturaSatelite = texture;
            texturaSatelite.wrapS = THREE.RepeatWrapping;
            texturaSatelite.wrapT = THREE.ClampToEdgeWrapping;
            texturaSatelite.needsUpdate = true;
            texturaCarregada = true;
            resolve(texturaSatelite);
          },
          null,
          (error) => {
            console.warn('Erro ao carregar textura principal, tentando fallback...', error);
            textureLoader.load(TEXTURA_FALLBACK, 
              (textureFallback) => {
                texturaSatelite = textureFallback;
                texturaSatelite.wrapS = THREE.RepeatWrapping;
                texturaSatelite.wrapT = THREE.ClampToEdgeWrapping;
                texturaCarregada = true;
                resolve(texturaSatelite);
              },
              null,
              (err2) => {
                reject(err2);
              }
            );
          }
        );
      });
    }
    
    // Gera pontos esféricos e obtém a cor de cada um a partir da textura.
    function gerarGeometriaComTexturaSatelite(qtd, texture) {
      const posicoes = [];
      const cores = [];
      
      const imageCanvas = document.createElement('canvas');
      const imgWidth = texture.image ? texture.image.width : 2048;
      const imgHeight = texture.image ? texture.image.height : 1024;
      imageCanvas.width = imgWidth;
      imageCanvas.height = imgHeight;
      const ctx = imageCanvas.getContext('2d');
      
      if (texture.image) {
        ctx.drawImage(texture.image, 0, 0, imgWidth, imgHeight);
      } else {
        ctx.fillStyle = '#2a7f9f';
        ctx.fillRect(0, 0, imgWidth, imgHeight);
      }
      
      const imgData = ctx.getImageData(0, 0, imgWidth, imgHeight);
      const dados = imgData.data;
      
      // Lê no canvas a cor da textura correspondente às coordenadas UV.
      function obterCorPorUV(u, v) {
        let texX = Math.floor(u * (imgWidth - 1));
        let texY = Math.floor(v * (imgHeight - 1));
        texX = Math.min(Math.max(texX, 0), imgWidth - 1);
        texY = Math.min(Math.max(texY, 0), imgHeight - 1);
        const idx = (texY * imgWidth + texX) * 4;
        let r = dados[idx] / 255;
        let g = dados[idx+1] / 255;
        let b = dados[idx+2] / 255;
        
        const gray = (r + g + b) / 3;
        const satFactor = 3;
        
        r = gray + (r - gray) * satFactor;
        g = gray + (g - gray) * satFactor;
        b = gray + (b - gray) * satFactor;
        
        r = Math.min(Math.max(r, 0), 1);
        g = Math.min(Math.max(g, 0), 1);
        b = Math.min(Math.max(b, 0), 1);
        
        const brilho = 0.25 + Math.random() * 0.15;
        
        return new THREE.Color(r * brilho, g * brilho, b * brilho);
      }
      
      let gerados = 0;
      while (gerados < qtd) {
        let x, y, z, norma;
        do {
          x = Math.random() * 2 - 1;
          y = Math.random() * 2 - 1;
          z = Math.random() * 2 - 1;
          norma = x*x + y*y + z*z;
        } while (norma > 1 || norma < 0.008);
        const invNorm = 1 / Math.sqrt(norma);
        x *= invNorm;
        y *= invNorm;
        z *= invNorm;
        
        const latRad = Math.asin(z);
        let lonRad = Math.atan2(y, x);
        
        const DESLOCAMENTO_LONGITUDE = -Math.PI / 2;
        lonRad += DESLOCAMENTO_LONGITUDE;
        
        if (lonRad > Math.PI) lonRad -= Math.PI * 2;
        if (lonRad < -Math.PI) lonRad += Math.PI * 2;
        
        const latitude = latRad * 180 / Math.PI;
        const longitude = lonRad * 180 / Math.PI;
        const u = (longitude + 180) / 360;
        const v = (90 - latitude) / 180;
        
        let cor = obterCorPorUV(u, v);
        
        posicoes.push(x, y, z);
        cores.push(cor.r, cor.g, cor.b);
        gerados++;
      }
      
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posicoes), 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cores), 3));
      return geometry;
    }
    
    // Substitui as cores texturizadas pela cor sólida escolhida pelo usuário.
    function aplicarCorSolida(corHex) {
      if (!pontosGloboMesh) return;
      const cor = new THREE.Color(corHex);
      const geometry = pontosGloboMesh.geometry;
      const numVertices = geometry.attributes.position.count;
      const novasCores = new Float32Array(numVertices * 3);
      for (let i = 0; i < numVertices; i++) {
        novasCores[i*3] = cor.r;
        novasCores[i*3+1] = cor.g;
        novasCores[i*3+2] = cor.b;
      }
      geometry.setAttribute('color', new THREE.BufferAttribute(novasCores, 3));
      pontosGloboMesh.material.vertexColors = true;
      pontosGloboMesh.material.needsUpdate = true;
    }
    
    // Restaura as cores guardadas da textura e sai do modo de cor sólida.
    function restaurarCoresOriginais() {
      if (!pontosGloboMesh || !coresOriginaisArray) return;
      const geometry = pontosGloboMesh.geometry;
      const copiaCores = new Float32Array(coresOriginaisArray.length);
      copiaCores.set(coresOriginaisArray);
      geometry.setAttribute('color', new THREE.BufferAttribute(copiaCores, 3));
      pontosGloboMesh.material.vertexColors = true;
      pontosGloboMesh.material.needsUpdate = true;
    }
    
    // Reconstrói a geometria para refletir a nova quantidade de pontos.
    async function regenerarGlobo(novaQuantidade) {
      if (!texturaCarregada || !texturaSatelite) {
        console.warn('Textura ainda não carregada, aguarde...');
        return;
      }
      
      await new Promise(resolve => setTimeout(resolve, 30));
      
      const novaGeometria = gerarGeometriaComTexturaSatelite(novaQuantidade, texturaSatelite);
      
      const attrCor = novaGeometria.attributes.color.array;
      coresOriginaisArray = new Float32Array(attrCor.length);
      coresOriginaisArray.set(attrCor);
      
      if (pontosGloboMesh) {
        earthGroup.remove(pontosGloboMesh);
        if (pontosGloboMesh.geometry) pontosGloboMesh.geometry.dispose();
      }
      
      const material = new THREE.PointsMaterial({
        size: TAMANHO_PONTO,
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.94
      });
      
      pontosGloboMesh = new THREE.Points(novaGeometria, material);
      earthGroup.add(pontosGloboMesh);
      
      if (!usandoCoresOriginais) {
        aplicarCorSolida(corSolidaAtual.getHexString());
      }
      
      QUANTIDADE_PONTOS_ATUAL = novaQuantidade;
      const pontoCountSpan = document.getElementById('pontoCountValue');
      if (pontoCountSpan) pontoCountSpan.innerText = (novaQuantidade / 1000).toFixed(1) + 'k';
    }
    
    // Carrega recursos iniciais e cria o globo na primeira montagem.
    async function inicializarGlobo() {
      try {
        await carregarTexturaSatelite();
        
        const geometria = gerarGeometriaComTexturaSatelite(QUANTIDADE_PONTOS_ATUAL, texturaSatelite);
        const attrCor = geometria.attributes.color.array;
        coresOriginaisArray = new Float32Array(attrCor.length);
        coresOriginaisArray.set(attrCor);
        
        const material = new THREE.PointsMaterial({
          size: TAMANHO_PONTO,
          vertexColors: true,
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0.94
        });
        
        pontosGloboMesh = new THREE.Points(geometria, material);
        earthGroup.add(pontosGloboMesh);
        
        const geometriaHalo = new THREE.SphereGeometry(1.08, 96, 96);
        const materialHalo = new THREE.MeshBasicMaterial({
          color: 0x3377aa,
          transparent: true,
          opacity: 0.04,
          side: THREE.BackSide
        });
        const halo = new THREE.Mesh(geometriaHalo, materialHalo);
        earthGroup.add(halo);
        
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 4500;
        const starPositions = [];
        for (let i = 0; i < starCount; i++) {
          starPositions.push((Math.random() - 0.5) * 1000);
          starPositions.push((Math.random() - 0.5) * 800);
          starPositions.push((Math.random() - 0.5) * 600 - 200);
        }
        starGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(starPositions), 3));
        const starMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending });
        estrelas = new THREE.Points(starGeometry, starMaterial);
        scene.add(estrelas);
      } catch (error) {
        console.error('Erro ao inicializar globo:', error);
      }
    }
    
    corSolidaAtual = new THREE.Color(0xff6688);
    
    const corSeletorInput = document.getElementById('corSeletor');
    const btnAplicar = document.getElementById('btnAplicarCor');
    const btnReset = document.getElementById('btnResetarCores');
    const pontoSlider = document.getElementById('pontoSlider');
    const btnRegenerar = document.getElementById('btnRegenerar');
    
    if (btnAplicar) {
      btnAplicar.addEventListener('click', () => {
        if (!pontosGloboMesh) return;
        const corHex = corSeletorInput.value;
        corSolidaAtual = new THREE.Color(corHex);
        aplicarCorSolida(corHex);
        usandoCoresOriginais = false;
      });
    }
    
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        if (!pontosGloboMesh || !coresOriginaisArray) return;
        restaurarCoresOriginais();
        usandoCoresOriginais = true;
      });
    }
    
    if (btnRegenerar) {
      btnRegenerar.addEventListener('click', async () => {
        const novaQtd = parseInt(pontoSlider.value, 10);
        if (novaQtd === QUANTIDADE_PONTOS_ATUAL) {
          return;
        }
        await regenerarGlobo(novaQtd);
        if (!usandoCoresOriginais) {
          aplicarCorSolida(corSolidaAtual.getHexString());
        }
      });
    }
    
    if (pontoSlider) {
      pontoSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        const pontoCountSpan = document.getElementById('pontoCountValue');
        if (pontoCountSpan) pontoCountSpan.innerText = (val / 1000).toFixed(1) + 'k';
      });
    }
    
    if (renderer && renderer.domElement) {
      renderer.domElement.addEventListener('mousedown', (e) => {
        if (e.button === 0) {
          isDragging = true;
          lastMouseX = e.clientX;
          lastMouseY = e.clientY;
          renderer.domElement.style.cursor = 'grabbing';
          autoRotate = false;
          e.preventDefault();
        }
      });
      
      renderer.domElement.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
          isDragging = true;
          lastMouseX = e.touches[0].clientX;
          lastMouseY = e.touches[0].clientY;
          autoRotate = false;
          e.preventDefault();
        }
      });
    }
    
    // Converte arrasto do mouse em rotação-alvo do globo.
    const onMouseMove = (e) => {
      if (!isDragging) return;
      const deltaX = e.clientX - lastMouseX;
      const deltaY = e.clientY - lastMouseY;
      if (deltaX !== 0 || deltaY !== 0) {
        targetRotationY += deltaX * SENSIBILIDADE;
        targetRotationX += deltaY * SENSIBILIDADE;
        targetRotationX = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, targetRotationX));
        autoRotateAngle = targetRotationY;
      }
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    };
    
    // Converte movimento de toque em rotação-alvo do globo.
    const onTouchMove = (e) => {
      if (isDragging && e.touches.length) {
        const deltaX = e.touches[0].clientX - lastMouseX;
        const deltaY = e.touches[0].clientY - lastMouseY;
        targetRotationY += deltaX * SENSIBILIDADE;
        targetRotationX += deltaY * SENSIBILIDADE;
        targetRotationX = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, targetRotationX));
        autoRotateAngle = targetRotationY;
        lastMouseX = e.touches[0].clientX;
        lastMouseY = e.touches[0].clientY;
        e.preventDefault();
      }
    };
    
    // Finaliza o arrasto iniciado com mouse.
    const onMouseUp = () => {
      if (isDragging) {
        isDragging = false;
        if (renderer && renderer.domElement) renderer.domElement.style.cursor = 'default';
        setTimeout(() => { if (!isDragging) autoRotate = true; }, 100);
      }
    };
    
    // Finaliza o arrasto iniciado com toque.
    const onTouchEnd = () => {
      if (isDragging) {
        isDragging = false;
        setTimeout(() => { if (!isDragging) autoRotate = true; }, 100);
      }
    };

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('touchend', onTouchEnd)

    if (corSeletorInput) {
      corSeletorInput.addEventListener('input', (e) => {
        corSeletorInput.style.background = e.target.value;
      });
      corSeletorInput.style.background = corSeletorInput.value;
    }

    const colorDisplay = document.getElementById('colorDisplay');
    if (corSeletorInput && colorDisplay) {
      colorDisplay.addEventListener('click', () => {
        corSeletorInput.click();
      });
      
      corSeletorInput.addEventListener('input', (e) => {
        colorDisplay.style.background = e.target.value;
      });
      
      colorDisplay.style.background = corSeletorInput.value;
    }

    // Interpola rotação, aplica giro automático, renderiza e agenda o frame seguinte.
    function animate() {
      animationId = requestAnimationFrame(animate)

      if (autoRotate && !isDragging) {
        autoRotateAngle += ROTACAO_AUTOMATICA_VEL
        targetRotationY = autoRotateAngle
      }

      currentRotY += (targetRotationY - currentRotY) * 0.12
      currentRotX += (targetRotationX - currentRotX) * 0.12

      if (earthGroup) {
        earthGroup.rotation.order = 'YXZ'
        earthGroup.rotation.x = currentRotX
        earthGroup.rotation.y = currentRotY
        earthGroup.rotation.z = 0
      }

      if (estrelas) {
        estrelas.rotation.y += 0.00008
        estrelas.rotation.x += 0.00004
      }

      if (
        renderer &&
        scene &&
        camera &&
        renderer.domElement.width > 0 &&
        renderer.domElement.height > 0
      ) {
        renderer.render(scene, camera)
      }
    }

    animate()
    
    // Atualiza câmera e renderer para ocupar as novas dimensões do contêiner.
    const handleResize = () => {
      if (!container) return
      const newRect = container.getBoundingClientRect()
      
      if (camera) {
        camera.aspect = newRect.width / newRect.height
        camera.updateProjectionMatrix()
      }

      if (
        renderer &&
        newRect.width > 0 &&
        newRect.height > 0
      ) {
        renderer.setSize(newRect.width, newRect.height)
      }
    }
    
    window.addEventListener('resize', handleResize)
    if (renderer && renderer.domElement) {
      renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    
    inicializarGlobo();
    
    cleanupFunctions.push(() => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      if (renderer && renderer.domElement) {
        renderer.domElement.removeEventListener('contextmenu', (e) => e.preventDefault())
      }
    })
    
  }).catch(err => {
    console.error('Erro ao carregar Three.js para Globe:', err)
  })
}

// Inicializa o globo depois que seu contêiner está disponível no DOM.
onMounted(() => {
  setTimeout(() => {
    initThree()
  }, 100)
})

// Cancela o loop e executa as limpezas registradas durante a inicialização.
onBeforeUnmount(() => {
  if (animationId) cancelAnimationFrame(animationId)

  cleanupFunctions.forEach(fn => fn())

  const canvas = renderer.domElement

  renderer.dispose()

  if (canvas && containerRef.value?.contains(canvas)) {
    containerRef.value.removeChild(canvas)
  }

  renderer = null
  scene = null
  camera = null
  earthGroup = null
})
</script>

<style scoped>
.globe-container {
  position: absolute !important;
  top: 0 !important;
  left: 0 !important;
  width: 100% !important;
  height: 100% !important;
  z-index: 0 !important;
  pointer-events: auto !important;
  overflow: hidden !important;
}

.globe-container canvas {
  display: block !important;
  width: 100% !important;
  height: 100% !important;
}

.globe-controls {
  position: absolute;
  top: 20px;
  left: 20px;
  background: rgba(10, 20, 35, 0.88);
  backdrop-filter: blur(14px);
  border-radius: 24px;
  padding: 14px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  z-index: 20;
  border: 1px solid rgba(255,255,255,0.2);
  box-shadow: 0 6px 20px rgba(0,0,0,0.4);
  font-family: 'Segoe UI', monospace;
  min-width: 220px;
  transform-origin: top left;
}

.globe-controls.controls-hidden {
  transform: translateX(-90%) scale(0.6);
  opacity: 0;
  pointer-events: none;
}

.toggle-controls-btn {
  position: absolute;
  z-index: 50;
  margin-left: 12px;
  right: 1;
  top: 12px;
  background: rgba(255,255,255,0.15);
  border: 1px solid rgba(255,255,255,0.3);
  border-radius: 50%;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  justify-self: left !important;
  font-size: 18px;
  font-weight: bold;
  padding: 0;
  cursor: pointer;
  box-shadow: none;
  background: linear-gradient(135deg, #3a5a7a, #2a3a5a);
}

.toggle-controls-btn:hover {
  transform: scale(1.1);
  background: linear-gradient(135deg, #4a6a8a, #3a4a6a);
}

@media (max-width: 768px) {
  .control-group {
    gap: 6px;
  }
  
  button {
    padding: 4px 10px;
    font-size: 10px;
  }
  
  .slider-container {
    padding: 4px 10px;
  }
  
  .slider-container label {
    font-size: 9px;
  }
  
  #pontoCountValue {
    font-size: 9px;
    min-width: 40px;
    padding: 2px 6px;
  }
  
  .color-picker-wrapper {
    padding: 3px 10px;
  }
  
  .color-picker-wrapper label {
    font-size: 10px;
  }
  
  #corSeletor {
    width: 28px;
    height: 28px;
  }
}

@media (max-width: 480px) {
  .control-group {
    gap: 4px;
    flex-wrap: wrap;
  }
  
  button {
    padding: 3px 8px;
    font-size: 9px;
  }
  
  .slider-container {
    padding: 3px 8px;
    gap: 6px;
  }
  
  .slider-container label {
    font-size: 8px;
  }
  
  #pontoCountValue {
    font-size: 8px;
    min-width: 35px;
    padding: 2px 4px;
  }
  
  .color-picker-wrapper {
    padding: 2px 8px;
    gap: 6px;
  }
  
  .color-picker-wrapper label {
    font-size: 9px;
  }
  
  #corSeletor {
    width: 24px;
    height: 24px;
  }
}

.control-group {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.color-picker-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(0,0,0,0.5);
  padding: 5px 14px;
  border-radius: 40px;
}

.color-picker-wrapper label {
  color: white;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.5px;
}

.color-display {
  width: 38px;
  height: 38px;
  border: 2px solid white;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 0 8px rgba(0,0,0,0.3);
  transition: transform 0.1s ease;
}

.color-display:hover {
  transform: scale(1.05);
}

#corSeletor {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}

#corSeletor:hover {
  transform: scale(1.05);
}

button {
  background: linear-gradient(135deg, #2c3e66, #1a2a44);
  border: none;
  color: white;
  padding: 7px 18px;
  border-radius: 40px;
  font-weight: bold;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: monospace;
  letter-spacing: 0.5px;
  border: 1px solid rgba(255,255,255,0.25);
}

button:hover {
  background: linear-gradient(135deg, #3e5a88, #2a3f64);
  transform: translateY(-2px);
}

button:active {
  transform: translateY(1px);
}

.slider-container {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(0,0,0,0.5);
  padding: 6px 14px;
  border-radius: 40px;
  flex: 1;
}

.slider-container label {
  color: #ddd;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

input[type="range"] {
  flex: 1;
  height: 4px;
  -webkit-appearance: none;
  background: linear-gradient(90deg, #2a7f9f, #88ccff);
  border-radius: 5px;
  outline: none;
  cursor: pointer;
}

input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  background: white;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 0 6px cyan;
  border: 1px solid #88ccff;
}

#pontoCountValue {
  background: #1a2a44;
  padding: 4px 10px;
  border-radius: 30px;
  font-family: monospace;
  font-size: 12px;
  font-weight: bold;
  color: #88ffcc;
  min-width: 55px;
  text-align: center;
}

.globe-info {
  position: absolute;
  bottom: 20px;
  left: 20px;
  color: rgba(255, 255, 255, 0.8);
  background: rgba(0,0,0,0.55);
  backdrop-filter: blur(8px);
  padding: 6px 14px;
  border-radius: 30px;
  font-size: 11px;
  pointer-events: none;
  z-index: 10;
  font-family: monospace;
  border-left: 3px solid #ffaa44;
}

.globe-instrucao {
  position: absolute;
  bottom: 20px;
  right: 20px;
  color: rgba(255,255,240,0.7);
  background: rgba(0,0,0,0.5);
  backdrop-filter: blur(5px);
  padding: 6px 14px;
  border-radius: 30px;
  font-size: 11px;
  font-family: monospace;
  pointer-events: none;
  z-index: 10;
}

.globe-status-badge {
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(0,0,0,0.65);
  backdrop-filter: blur(8px);
  padding: 6px 14px;
  border-radius: 30px;
  font-size: 11px;
  font-family: monospace;
  color: #ffaa88;
  pointer-events: none;
  z-index: 10;
  border-right: 2px solid #ffaa44;
}

@media (max-width: 700px) {
  .control-group { gap: 8px; }
  button { padding: 5px 12px; font-size: 10px; }
  .slider-container label { font-size: 10px; }
  #pontoCountValue { font-size: 10px; min-width: 45px; }
  .globe-info, .globe-instrucao, .globe-status-badge { font-size: 9px; }
  #corSeletor { width: 32px; height: 32px; }
}

.globe-container {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: auto;
}

@media (max-width: 1200px) {
  .globe-controls {
    top: 0;
    margin-top: 65px;
    padding: 4px 10px;
    gap: 3px;
  }

  .toggle-controls-btn {
    margin-left: 12px;
    top: 55px;
  }
}

@media (min-width: 548px) and (max-width: 1042px) {
  .globe-controls {
    top: 0;
    margin-top: 60px;
    padding: 4px 10px;
    gap: 3px;
  }

  .toggle-controls-btn {
    margin-left: 12px;
    top: 50px;
  }
}

@media (min-width: 481px) and (max-width: 547px) {
  .globe-controls {
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    margin-top: 70px;
    padding: 4px 10px;
    gap: 3px;
    min-width: 400px;
  }

  .toggle-controls-btn {
    margin-left: 25px;
    top: 60px;
  }
}

@media (min-width: 423px) and (max-width: 480px) {
  .globe-controls {
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    margin-top: 60px;
    padding: 7px 10px;
    gap: 5px;
    min-width: 400px;
  }

  .toggle-controls-btn {
    margin-left: 8px;
    top: 30px;
    border-radius: 50%;
  }
}

@media (max-width: 422px) {
  .globe-controls{
    top: 0px ;
    left: 50%;
    transform: translateX(-50%);
    margin-top: 50px;
    padding: 14px 10px;
    flex-direction: row;
    min-width: 220px;
  }

  .slider-container {
    width: 150px !important;
    height: 90px !important;
    flex-direction: column;
    align-items: center;
    justify-content: space-evenly;
    background: rgba(0,0,0,0.5);
    padding: 6px 7px;
    border-radius: 40px;
    flex: 1;
  }

  .globe-controls .control-group:first-of-type {
    width: 130px;
  }

  .control-group .slider-container #pontoSlider{
    max-height: 20px !important;
  }

  .control-group {
    flex-direction: column;
    gap: 10px;
  }

  .controls-content{
    display: flex;
  }

  .toggle-controls-btn {
    margin-left: 6px;
    top: 25px;
    font-size: 22px;
    border-radius: 50%;
  }
}
</style>