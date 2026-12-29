<!-- Página agregadora: coordena o hero, navegação, seções e fundos visuais. -->
<template>
  <div class="homePage">
    <!-- A navegação recebe currentSection como prop e devolve cliques por evento. -->
    <NavigationBar
      class="navigationbar"
      :active-section="currentSection"
      @section-change="changeSection"
    />
    <!-- Seção 1: Hero com Carousel 3D -->
    <section class="hero-section">
      <!-- Primeira imagem de fundo -->
      <div class="background-image back-layer"></div>

      <!-- Headline -->
      <div class="hero-headline">
        <h1 :data-text="$t('headline')">
          <strong>{{ $t("headline") }}</strong>
        </h1>
        <!-- <p><strong>{{ $t('subtitle') }}</strong></p> -->
      </div>

      <!-- Carousel 3D com contexto 3D no wrapper -->
      <div class="carousel-3d-wrapper">
        <!-- CAROUSEL STAGE - SÓ OS CARDS GIAM -->
        <div
          ref="carouselStage"
          class="carousel-stage"
          :class="{ paused: isRotationPaused }"
          :style="{
            transform: `rotateX(-15deg) rotateY(${currentRotation}deg)`,
          }"
        >
          <!-- Cards do carousel (O translateZ(400px) é para o espaço entre os cards, para mexer na profundidade do carousel é preciso mexer em .carousel-3d-wrapper, perspective) -->
          <div
            v-for="(image, index) in carouselImages"
            :key="image.id"
            :ref="(el) => (carouselItems[index] = el)"
            class="carousel-3d-item"
            :style="{
              transform: `rotateY(${getCardPosition(
                index,
              )}deg) translateZ(400px)`,
            }"
            @mouseenter="pauseRotation"
            @mouseleave="resumeRotation"
            @click="setActiveImage(index)"
          >
            <div
              class="image-3d-wrapper"
              :class="{ 'front-layer': isItemInFront(index) }"
            >
              <img :src="image.url" :alt="image.alt" loading="lazy" decoding="async" />
            </div>
          </div>
        </div>

        <!-- PESSOA CENTRAL - FORA DO CAROUSEL STAGE MAS NO MESMO CONTEXTO 3D -->
        <div class="center-person-3d" v-if="showCenterPerson"></div>

        <!-- Controles -->
        <button class="carousel-3d-control prev" @click="rotateManual(-60)">
          ‹
        </button>
        <button class="carousel-3d-control next" @click="rotateManual(60)">
          ›
        </button>
      </div>
    </section>

    <section class="main-section section-transition">
      <!-- <NavigationBar class="navigationbar" :active-section="currentSection" @section-change="changeSection" /> -->

      <div class="sections-container">
        <!-- About Section -->
        <div class="section-content" :class="{ active: currentSection === 0 }">
          <!-- Fundos são montados somente quando a seção correspondente está ativa. -->
          <CompassFieldFlow v-if="currentSection === 0" />
          <AboutSection />
        </div>

        <!-- Personal Work -->
        <div class="section-content" :class="{ active: currentSection === 1 }">
          <ParticleGalaxyAnimation v-if="currentSection === 1" />
          <!-- <PersonalWork /> -->
          <GamesSection />
        </div>

        <!-- Professional Work -->
        <div
          class="section-content projects-wrapper"
          :class="{ active: currentSection === 2 }"
        >
          <FloatingEmbers v-if="currentSection === 2" />

          <ProjectsSection />
        </div>

        <!-- Web Section -->
        <div class="section-content" :class="{ active: currentSection === 3 }">
          <MatrixFallingCodeAnimation v-if="currentSection === 3" />
          <WebSection />
        </div>

        <div v-if="currentSection === 4" class="section-content active">
          <BlackholeBackground v-if="currentSection === 4" />
          <MobileSection />
        </div>

        <div v-if="currentSection === 5" class="section-content active">
          <GlobeBackground v-if="currentSection === 5" />
          <ContactsSection />
        </div>
      </div>
    </section>

    <FooterSection />
  </div>
</template>

<script setup>
import { ref, /*computed,*/ onMounted, onUnmounted, nextTick } from "vue";
import NavigationBar from "@/components/NavigationBar.vue";
import AboutSection from "@/components/AboutSection.vue";
// import PersonalWork from '@/components/PersonalWork.vue'
// import ProfessionalWork from '@/components/ProfessionalWork.vue'
import GamesSection from "@/components/GamesSection.vue";
import ProjectsSection from "@/components/ProjectsSection.vue";
import WebSection from "@/components/WebSection.vue";
import MobileSection from "@/components/MobileSection.vue";
import ContactsSection from "@/components/ContactsSection.vue";
import FooterSection from "@/components/FooterSection.vue";

import CompassFieldFlow from "@/components/backgrounds/CompassFieldFlow.vue";
import ParticleGalaxyAnimation from "@/components/backgrounds/ParticleGalaxyAnimation.vue";
import GaltonPegboards from "@/components/backgrounds/GaltonPegboards.vue";
import FloatingEmbers from "@/components/backgrounds/FloatingEmbers.vue";
import MatrixFallingCodeAnimation from "@/components/backgrounds/MatrixFallingCodeAnimation.vue";
import BlackholeBackground from "@/components/backgrounds/BlackholeBackground.vue";
import GlobeBackground from "@/components/backgrounds/GlobeBackground.vue";

import { cloudinaryUrls } from "@/services/cloudinary";

const currentSection = ref(0);
const isRotationPaused = ref(false);
const rotationSpeed = ref(20);
const showCenterPerson = ref(true);

const currentRotation = ref(0);
const animationId = ref(null);
const lastTimestamp = ref(0);

const carouselStage = ref(null);
const carouselItems = ref([]);

const aboutRef = ref(null);
// const personalRef = ref(null)
// const professionalRef = ref(null)
const gamesRef = ref(null);
const projectsRef = ref(null);
const webRef = ref(null);
const mobileRef = ref(null);
const contactsRef = ref(null);

// Imagens do carousel 3D
const carouselImages = ref([
  {
    id: "carousel-1",
    url: cloudinaryUrls.slider[0] || "",
    alt: "Project 1",
  },
  {
    id: "carousel-2",
    url: cloudinaryUrls.slider[1] || "",
    alt: "Project 2",
  },
  {
    id: "carousel-3",
    url: cloudinaryUrls.slider[2] || "",
    alt: "Project 3",
  },
  {
    id: "carousel-4",
    url: cloudinaryUrls.slider[3] || "",
    alt: "Project 4",
  },
  {
    id: "carousel-5",
    url: cloudinaryUrls.slider[4] || "",
    alt: "Project 5",
  },
  {
    id: "carousel-6",
    url: cloudinaryUrls.slider[5] || "",
    alt: "Project 6",
  },
  {
    id: "carousel-7",
    url: cloudinaryUrls.slider[6] || "",
    alt: "Project 7",
  },
]);

// POSIÇÃO FIXA DE CADA CARD NO CAROUSEL
const cardBasePositions = [0, 51.43, 102.86, 154.29, 205.71, 257.14, 308.6];

// POSIÇÃO 3D DO CARD
// Retorna o ângulo fixo que distribui cada card ao redor do carrossel 3D.
const getCardPosition = (index) => {
  return cardBasePositions[index];
};

// ÂNGULO GLOBAL DO CARD EM RELAÇÃO AO OBSERVADOR
// Soma a posição do card à rotação atual e normaliza o resultado para 0–359°.
const getGlobalAngle = (index) => {
  const globalAngle = (cardBasePositions[index] + currentRotation.value) % 360;
  return globalAngle < 0 ? globalAngle + 360 : globalAngle;
};

// VERIFICAR SE ITEM ESTÁ NA FRENTE
// Indica se o card está na faixa frontal, usada para aplicar o destaque visual.
const isItemInFront = (index) => {
  const globalAngle = getGlobalAngle(index);
  const frontThreshold = 90;
  return globalAngle <= frontThreshold || globalAngle >= 360 - frontThreshold;
};

// ANIMAÇÃO
// Atualiza a rotação com base no tempo entre frames e agenda o próximo frame.
const animateRotation = (timestamp) => {
  if (!lastTimestamp.value) {
    lastTimestamp.value = timestamp;
  }

  const delta = timestamp - lastTimestamp.value;
  lastTimestamp.value = timestamp;

  if (!isRotationPaused.value) {
    const rotationIncrement = (delta / 1000) * (360 / rotationSpeed.value);
    currentRotation.value += rotationIncrement;

    if (currentRotation.value >= 360) {
      currentRotation.value -= 360;
    }
  }

  animationId.value = requestAnimationFrame(animateRotation);
};

// Controles de rotação
// Pausa o giro automático sem encerrar o ciclo de requestAnimationFrame.
const pauseRotation = () => {
  isRotationPaused.value = true;
};

// Permite que animateRotation volte a alterar o ângulo do carrossel.
const resumeRotation = () => {
  isRotationPaused.value = false;
};

const MANUAL_ROTATION_ANGLE = 60;

// Aplica o giro pedido pelos botões e retoma a rotação automática após a pausa.
const rotateManual = (angleChange) => {
  currentRotation.value = (currentRotation.value + angleChange) % 360;
  if (currentRotation.value < 0) currentRotation.value += 360;
  pauseRotation();
  setTimeout(() => {
    resumeRotation();
  }, 2000);
};

// MAPEAMENTO DOS CARDS
const carouselToProjectMap = {
  0: "(Não) Foi o Ham!", // Card 1 -> Não Foi O Ham
  1: "Astro Adventure 3D", // Card 2 -> Astro Adventure 3D
  2: "Cook & Conquer", // Card 3 -> Cook & Conquer
  3: "Astro Obstacle", // Card 4 -> Astro Obstacle
  4: "Lost In The Stars", // Card 5 -> Lost In The Stars
  5: "MyPong", // Card 6 -> MyPong
  6: "4Kingdoms", // Card 7 -> 4Kingdoms
};

// Mapeia o card clicado para o projeto de jogos, muda de seção e solicita rolagem.
const setActiveImage = (index) => {
  pauseRotation();

  const projectTitle = carouselToProjectMap[index];
  if (projectTitle) {
    console.log(`Clicou no card ${index}, procurando projeto: ${projectTitle}`);

    currentSection.value = 1;

    // Aguardar a mudança de seção e rolar para o projeto
    setTimeout(() => {
      scrollToProjectByTitle(projectTitle);
    }, 150);
  }

  setTimeout(() => {
    resumeRotation();
  }, 3000);
};

// Aguarda a seção e o DOM, localiza o título, rola até o cartão e o destaca.
const scrollToProjectByTitle = async (projectTitle) => {
  // Aguardar a seção ser renderizada
  await new Promise((resolve) => setTimeout(resolve, 500));

  // Forçar Vue a atualizar o DOM
  await nextTick();

  // Tentar múltiplas vezes encontrar o projeto
  let attempts = 0;
  const maxAttempts = 15;

  const findAndScroll = () => {
    // Procurar por todos os títulos de projeto
    const projectTitles = document.querySelectorAll(".project-title");
    console.log(`Tentativa ${attempts + 1}: Procurando por "${projectTitle}"`);

    let targetProject = null;
    let targetIndex = -1;

    projectTitles.forEach((title, idx) => {
      if (title.textContent.trim() === projectTitle) {
        targetProject = title.closest(".project");
        targetIndex = idx;
        console.log(`Encontrado! Índice ${idx}, título: ${title.textContent}`);
      }
    });

    if (targetProject) {
      const navbarHeight = 80;
      const elementPosition = targetProject.getBoundingClientRect().top;
      const offsetPosition =
        elementPosition + window.pageYOffset - navbarHeight;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });

      // Destacar o projeto
      targetProject.style.transition = "all 0.5s ease";
      targetProject.style.boxShadow = "0 0 0 3px rgba(255, 215, 0, 0.8)";
      targetProject.style.border = "3px solid gold";

      setTimeout(() => {
        targetProject.style.boxShadow = "";
        targetProject.style.border = "";
      }, 2000);

      return true;
    }

    attempts++;
    if (attempts < maxAttempts) {
      setTimeout(findAndScroll, 200);
    } else {
      console.error(
        `Projeto "${projectTitle}" não encontrado após ${maxAttempts} tentativas`,
      );
      console.log(
        "Títulos disponíveis:",
        Array.from(projectTitles).map((t) => t.textContent),
      );
    }
    return false;
  };

  findAndScroll();
};

// Centraliza a navegação: atualiza a seção ativa e rola até o conteúdo dela.
const changeSection = (index) => {
  currentSection.value = index;

  // ROLAR PARA O TOPO DA SEÇÃO COM OFFSET PARA A NAVBAR
  setTimeout(() => {
    const sectionsContainer = document.querySelector(".sections-container");
    if (sectionsContainer) {
      const navbarHeight = 80;
      const elementPosition = sectionsContainer.getBoundingClientRect().top;
      const offsetPosition =
        elementPosition + window.pageYOffset - navbarHeight;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
    }
  }, 50);
};

// Avança uma seção, retornando à primeira depois da última.
const nextSection = () => {
  currentSection.value = (currentSection.value + 1) % 6;
};

// Volta uma seção, retornando à última quando a atual é a primeira.
const prevSection = () => {
  currentSection.value = (currentSection.value - 1 + 6) % 6;
};

// Converte as setas do teclado em navegação entre as seções.
const handleKeydown = (event) => {
  if (event.key === "ArrowLeft") {
    prevSection();
  } else if (event.key === "ArrowRight") {
    nextSection();
  }
};

// Trata eventos globais change-section lendo o índice em event.detail.
const handleSectionChange = (event) => {
  currentSection.value = event.detail.sectionIndex;
};

// Inicia o carrossel e conecta atalhos globais enquanto a página está montada.
onMounted(() => {
  animationId.value = requestAnimationFrame(animateRotation);

  window.addEventListener("keydown", handleKeydown);
  window.addEventListener("change-section", handleSectionChange);
});

// Interrompe a animação e remove listeners para não deixar efeitos órfãos.
onUnmounted(() => {
  if (animationId.value) {
    cancelAnimationFrame(animationId.value);
  }

  window.removeEventListener("keydown", handleKeydown);
  window.removeEventListener("change-section", handleSectionChange);
});

// Escala a imagem central do hero proporcionalmente ao viewport sem deformá-la.
const updatePersonScale = () => {
  const centerPerson = document.querySelector(".center-person-3d");

  if (!centerPerson) return;

  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;

  // resolução base da arte
  const baseWidth = 2560;
  const baseHeight = 1440;

  // escala proporcional
  const scaleX = windowWidth / baseWidth;
  const scaleY = windowHeight / baseHeight;

  // usa a menor escala para manter proporção
  const scale = Math.min(scaleX, scaleY);

  centerPerson.style.setProperty("--person-scale", scale);
};

// Aplica a escala inicial e acompanha redimensionamentos da janela.
onMounted(() => {
  window.addEventListener("resize", updatePersonScale);
  updatePersonScale(); // Chamada inicial
});

// Remove o listener de resize ao desmontar a página.
onUnmounted(() => {
  window.removeEventListener("resize", updatePersonScale);
});
</script>

<style scoped>
.home {
  overflow-x: hidden;
}

.hero-section {
  height: 700px;
  position: relative;
  background: #000;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 5px solid;
  border-image: linear-gradient(90deg, red 0%, #05f 100%) 1;
}

.background-image.back-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-image: url("https://res.cloudinary.com/dimsi9muz/image/upload/v1762207771/dreamina-2025-11-03-1921-Place_the_person_from_the_image_in_the_c..._v5a3ia.jpg");
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  z-index: 1 !important;
  filter: brightness(1);
}

/* WRAPPER COM CONTEXTO 3D - PAI DE TUDO */
.carousel-3d-wrapper {
  position: relative;
  width: 100%;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  perspective: 10000px;
  perspective-origin: 50% 50%;
  z-index: 1000 !important;
  transform-style: preserve-3d;
}

.carousel-stage {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000 !important;
}

.carousel-3d-item {
  position: absolute;
  width: 180px;
  height: 320px;
  transform-style: preserve-3d;
  transition: transform 0.5s ease;
  cursor: pointer;
  border-radius: 10px;
  overflow: visible;
  top: 50%;
  left: 50%;
  margin-top: -160px;
  margin-left: -90px;
}

.image-3d-wrapper {
  width: 100%;
  height: 100%;
  position: relative;
  transform-style: preserve-3d;
  border-radius: 10px;
  overflow: hidden;
  transition: all 0.5s ease;
  border: 3px solid transparent;
  position: relative;
  z-index: inherit;
}

.image-3d-wrapper.front-layer {
  filter: brightness(1) !important;
  z-index: 10000 !important;
}

.image-3d-wrapper:not(.front-layer) {
  filter: brightness(0.7) !important;
  z-index: 10 !important;
}

.carousel-3d-item:hover .image-3d-wrapper {
  transform: scale(1.1) translateZ(30px);
  filter: brightness(1.2);
  transition: all 0.3s ease;
}

.carousel-3d-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 10px;
}

/* PESSOA CENTRAL - FORA DO CAROUSEL STAGE MAS NO MESMO CONTEXTO 3D */
.center-person-3d {
  position: absolute;

  width: 100%;
  height: 100%;

  background-image: url("https://res.cloudinary.com/dimsi9muz/image/upload/v1762210369/Adobe_Express_-_file_xcviof.png");
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;

  transform-style: preserve-3d;
  pointer-events: none;
  transform: translateZ(0px);

  z-index: 500000 !important;

  inset: 0;
  margin: auto;
}

.carousel-3d-control {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(255, 255, 255, 0.15);
  border: none;
  color: white;
  font-size: 3rem;
  width: 70px;
  height: 70px;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.3s ease;
  z-index: 100000 !important;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.carousel-3d-control:hover {
  background: rgba(255, 255, 255, 0.25);
  transform: translateY(-50%) scale(1.1);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
}

.carousel-3d-control.prev {
  left: 5%;
  padding-bottom: 6px;
  padding-right: 2px;
}

.carousel-3d-control.next {
  right: 5%;
  padding-bottom: 6px;
  padding-left: 2px;
}

.main-section {
  position: relative;
  width: 100%;
  min-height: 400px;
}

.sections-container {
  width: 100%;
  position: relative;
  min-height: 400px;
}

.section-content {
  display: none;
  width: 100%;
  min-height: 400px;
}

.section-content.active {
  display: block;
  animation: fadeIn 0.5s ease-in-out;
}

.projects-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.projects-wrapper .background-layer {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
}

.projects-wrapper .background-layer {
  position: absolute;
  inset: 0;
  height: 100%;
  z-index: 0;
}

.content-layer {
  position: relative;
  z-index: 2;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.hero-section {
  height: 700px;
  position: relative;
  background: #000;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.hero-headline {
  position: absolute;
  display: inline-block;
  top: 1.5%;
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
  color: white;
  z-index: 100;
  width: 75%;
  pointer-events: none;
  padding: 0 20px;
}

.hero-headline h1::before {
  content: attr(data-text);
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent,
    transparent 20%,
    white 50%,
    transparent 80%,
    transparent
  );
  background-size: 200% 100%;
  background-position: -100% 0;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: text-shine 3s ease-in-out infinite;
  pointer-events: none;
}

@keyframes text-shine {
  0% {
    background-position: -100% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

.hero-headline h1::after {
  content: "";
  position: absolute;
  top: -50%;
  left: -100px;
  width: 20px;
  height: 200%;
  background: white;
  z-index: 9997;
  animation: slide-shine 3s ease-in-out infinite;
  pointer-events: none;
  opacity: 0.7;
  transform: rotate(-45deg);
  transform-origin: center;
  -webkit-mask: linear-gradient(#fff, #fff) content-box,
    linear-gradient(#fff, #fff);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff, #fff) content-box, linear-gradient(#fff, #fff);
  mask-composite: exclude;
}

.hero-headline h1 {
  font-size: 2.5rem;
  font-weight: 800;
  margin-bottom: 0.2rem;
  background: linear-gradient(
    135deg,
    #ffd700 0%,
    /* Ouro brilhante */ #fff8dc 25%,
    /* Dourado muito claro */ #ffec8b 50%,
    /* Dourado claro */ #ffd700 75%,
    /* Ouro */ #f0e68c 100% /* Dourado khaki claro */
  );
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  background-size: 200% 200%;
  text-shadow: 0 0.5px 1px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0, 0, 0, 0.1),
    /* Brilho dourado intenso */ 0 0 2.5px rgba(255, 215, 0, 0.4),
    0 0 5px rgba(255, 215, 0, 0.3), 0 0 7.5px rgba(255, 215, 0, 0.2),
    0 0 10px rgba(255, 215, 0, 0.1);
  line-height: 1.1;
  letter-spacing: 0.5px;
  position: relative;
  white-space: normal;
  word-wrap: break-word;
  overflow-wrap: break-word;
  font-family: "Georgia", "Times New Roman", serif;
  text-transform: uppercase;
  -webkit-text-stroke: 0.35px #000;
  animation: gold-gradient-flow 1.5s ease-in infinite;
  overflow: hidden;
  position: relative;
  display: inline-block;
}

.hero-headline p {
  font-size: 1.7rem;
  font-weight: 600;
  background: linear-gradient(
    135deg,
    #ffd700 0%,
    /* Ouro brilhante */ #fff8dc 25%,
    /* Dourado muito claro */ #ffec8b 50%,
    /* Dourado claro */ #ffd700 75%,
    /* Ouro */ #f0e68c 100% /* Dourado khaki claro */
  );
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  background-size: 200% 200%;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2), 0 2px 4px rgba(0, 0, 0, 0.15),
    0 0 8px rgba(255, 215, 0, 0.3), 0 0 16px rgba(255, 215, 0, 0.2),
    0 0 24px rgba(255, 215, 0, 0.1);
  line-height: 1.4;
  max-width: 800px;
  margin: 0 auto;
  white-space: normal;
  word-wrap: break-word;
  overflow-wrap: break-word;
  font-family: "Georgia", "Times New Roman", serif;
  letter-spacing: 0.3px;
  -webkit-text-stroke: 0.65px #000;
}

/* Animação do gradiente dourado */
@keyframes gold-gradient-flow {
  0% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0% 50%;
  }
}

.hero-headline p {
  animation: gold-gradient-flow 10s ease-in infinite;
}

/* Efeito de brilho intensificado no hover */
.hero-headline:hover h1 {
  animation-duration: 1.5s;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.4), 0 2px 6px rgba(0, 0, 0, 0.3),
    0 0 15px rgba(255, 215, 0, 0.6), 0 0 30px rgba(255, 215, 0, 0.4),
    0 0 45px rgba(255, 215, 0, 0.3), 0 0 60px rgba(255, 215, 0, 0.2);
}

.hero-headline:hover h1::before {
  animation-duration: 2s;
}

@media (max-width: 1250px) {
  .center-person-3d {
    height: 697px !important;
  }
}

@media (max-width: 1024px) {
  .hero-headline {
    max-width: 95%;
  }

  .hero-headline h1 {
    font-size: 2.2rem;
    white-space: normal;
    font-weight: 700;
  }

  .hero-headline p {
    font-size: 1.3rem;
    white-space: normal;
    font-weight: 500;
  }

  .carousel-3d-item {
    width: 150px;
    height: 267px;
    margin-top: -133.5px;
    margin-left: -75px;
  }

  .carousel-3d-control {
    width: 60px;
    height: 60px;
    font-size: 2.5rem;
  }

  .carousel-3d-wrapper {
    perspective: 2000px;
  }
}

@media (max-width: 768px) {
  .hero-headline {
    top: 12%;
    max-width: 95%;
  }

  .hero-headline h1 {
    font-size: 2rem;
    margin-bottom: 0.8rem;
    white-space: normal;
    letter-spacing: 0.3px;
  }

  .hero-headline p {
    font-size: 1.2rem;
    max-width: 95%;
    white-space: normal;
    letter-spacing: 0.2px;
  }

  .carousel-3d-item {
    width: 120px;
    height: 213px;
    margin-top: -106.5px;
    margin-left: -60px;
  }

  .carousel-3d-control {
    width: 50px;
    height: 50px;
    font-size: 2rem;
  }

  .carousel-3d-control.prev {
    left: 2%;
  }

  .carousel-3d-control.next {
    right: 2%;
  }

  .carousel-3d-wrapper {
    height: 100vh;
    perspective: 1500px;
  }

  .sections-container {
    min-height: 300px;
  }

  .section-content {
    min-height: 300px;
  }
}

@media (max-width: 480px) {
  .hero-headline {
    top: 6%;
    max-width: 95%;
    padding: 0 15px;
  }

  .hero-headline h1 {
    font-size: 1.6rem;
    margin-bottom: 0.5rem;
    white-space: normal;
    letter-spacing: 0.2px;
    text-transform: none;
  }

  .hero-headline p {
    font-size: 1rem;
    white-space: normal;
    letter-spacing: 0.1px;
  }

  .carousel-3d-item {
    width: 100px;
    height: 178px;
    margin-top: -89px;
    margin-left: -50px;
  }

  .carousel-3d-wrapper {
    height: 100vh;
    perspective: 1200px;
  }

  .sections-container {
    min-height: 250px;
  }

  .section-content {
    min-height: 250px;
  }
}

@media (max-width: 1024px) {
  .hero-section {
    height: 600px;
  }

  .carousel-3d-item {
    width: 150px;
    height: 267px;
    margin-top: -133.5px;
    margin-left: -75px;
  }

  .carousel-3d-wrapper {
    perspective: 2000px;
  }

  .center-person-3d {
    height: 599.8px !important;
  }
}

@media (max-width: 768px) {
  .hero-section {
    height: 500px;
  }

  .hero-headline {
    top: 1%;
  }

  .hero-headline h1 {
    font-size: 1.8rem;
    line-height: 1.2;
  }

  .carousel-3d-item {
    width: 120px;
    height: 213px;
    margin-top: -106.5px;
    margin-left: -60px;
  }

  .carousel-3d-control {
    width: 50px;
    height: 50px;
    font-size: 2rem;
  }

  .carousel-3d-control.prev {
    left: 2%;
  }

  .carousel-3d-control.next {
    right: 2%;
  }

  .carousel-3d-wrapper {
    perspective: 1500px;
  }

  .center-person-3d {
    height: 499px !important;
  }
}

@media (max-width: 480px) {
  .hero-section {
    height: 450px;
  }

  .hero-headline {
    top: 0.5%;
    width: 90%;
  }

  .hero-headline h1 {
    font-size: 1.3rem !important;
    -webkit-text-stroke: 0.2px #000;
    text-transform: none;
  }

  .carousel-3d-item {
    width: 100px;
    height: 178px;
    margin-top: -89px;
    margin-left: -50px;
  }

  .carousel-3d-wrapper {
    perspective: 1200px;
  }

  .carousel-3d-control {
    width: 40px;
    height: 40px;
    font-size: 1.5rem;
  }

  .center-person-3d {
    height: 450px !important;
  }
}

.section-content {
  position: relative;
  min-height: 500px;
  overflow: hidden;
}

.blackhole-container,
.globe-container {
  position: absolute !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  width: 100% !important;
  height: 100% !important;
  z-index: 0 !important;
  pointer-events: auto !important;
}

/* Garantir que o canvas do Three.js ocupe todo o espaço */
.blackhole-container canvas,
.globe-container canvas {
  display: block !important;
  width: 100% !important;
  height: 100% !important;
}

/* Conteúdo das seções fica acima */
.section-content
  > :not(.blackhole-container):not(.globe-container):not(
    .compass-field-canvas
  ):not(.galaxy-canvas):not(.galton-container):not(.matrix-canvas):not(
    .embers-container
  ) {
  position: relative;
  z-index: 10;
}

/* Todos os backgrounds devem permitir que os cliques passem através */
.compass-field-canvas,
.galaxy-canvas,
.galton-container,
.matrix-canvas,
.blackhole-container/*,
.globe-container*/ {
  pointer-events: none !important;
}

/* MAS os elementos interativos DENTRO dos backgrounds (como botões do globo) precisam capturar eventos */
.globe-container button,
.globe-container input,
.globe-container .globe-controls {
  pointer-events: auto !important;
}

/* Para o blackhole, apenas o canvas não deve receber eventos, mas os textos informativos podem */
.blackhole-container canvas {
  pointer-events: none !important;
}

.blackhole-container .blackhole-info,
.blackhole-container .blackhole-controls-note {
  pointer-events: none !important;
}
</style>
