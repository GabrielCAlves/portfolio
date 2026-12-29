# Guia técnico do portfólio

Este guia descreve os componentes e as funções que participam da aplicação
executada, além de explicar como os dados e eventos circulam entre eles. Os
nomes das funções são mantidos como no código para facilitar a busca no editor.

## Visão geral da execução

1. `src/main.ts` cria a aplicação Vue e registra o Vuex, o roteador e o plugin de
   tradução antes de montar tudo no elemento `#app`.
2. `src/App.vue` é a raiz visual. Seu `<router-view>` mostra a página
   correspondente à rota atual.
3. `src/router/index.ts` associa `/` à página `src/views/Home.vue`.
4. `Home.vue` monta o hero, a navegação, a seção selecionada e o rodapé. Ele
   mantém o índice da seção atual e coordena as interações de navegação.
5. Seções de jogos, web e mobile constroem seus próprios objetos de projeto e
   passam suas listas de mídia ao componente filho `MediaCarousel`.
6. Traduções são lidas pelo serviço compartilhado `translationService`. Ao
   mudar o idioma, o serviço emite o evento global `languageChanged`; os
   composables que estão montados atualizam seus textos.

## Componentes ativos e responsabilidades

| Componente | Onde aparece | Responsabilidade e dados recebidos |
| --- | --- | --- |
| `App.vue` | Raiz | Exibe a rota atual em `<router-view>`. |
| `Home.vue` | Rota `/` | Compõe toda a página; controla seção ativa, hero e rolagem. |
| `NavigationBar.vue` | `Home.vue` | Exibe as seis seções; recebe `activeSection` e emite `sectionChange` ao clicar. |
| `AboutSection.vue` | `Home.vue` | Exibe perfil, idiomas, currículo, habilidades e experiências. Usa traduções e URLs de imagens locais/Cloudinary. |
| `GamesSection.vue` | `Home.vue` | Exibe projetos de jogos; obtém dados do Firestore ou usa dados estáticos de contingência. |
| `ProjectsSection.vue` | `Home.vue` | Exibe cartões de repositórios definidos localmente; os links abrem no GitHub. |
| `WebSection.vue` | `Home.vue` | Exibe projetos web, dados do Firestore ou conteúdo estático de contingência. |
| `MobileSection.vue` | `Home.vue` | Exibe projetos mobile, permite ocultar seu conteúdo e usa Firestore ou conteúdo estático de contingência. |
| `ContactsSection.vue` | `Home.vue` | Exibe contatos e links sociais definidos localmente. |
| `FooterSection.vue` | `Home.vue` | Exibe os mesmos tipos de links sociais e o texto de copyright. |
| `MediaCarousel.vue` | Jogos, web e mobile | Recebe uma lista de URLs de mídia e configurações visuais; controla navegação e modal localmente. |
| `CompassFieldFlow.vue` | Seção Sobre, somente quando selecionada | Desenha setas em canvas que acompanham a direção do ponteiro. |
| `ParticleGalaxyAnimation.vue` | Seção Jogos, somente quando selecionada | Desenha partículas, conexões e reação ao ponteiro em canvas. |
| `FloatingEmbers.vue` | Seção Projetos, somente quando selecionada | Mantém partículas animadas e reduz trabalho quando o contêiner não está visível. |
| `MatrixFallingCodeAnimation.vue` | Seção Web, somente quando selecionada | Desenha a animação de caracteres em queda num canvas. |
| `BlackholeBackground.vue` | Seção Mobile, somente quando selecionada | Inicializa e limpa a cena Three.js de fundo. |
| `GlobeBackground.vue` | Seção Contatos, somente quando selecionada | Renderiza um globo Three.js interativo, com rotação, cores e controles. |

`GaltonPegboards.vue` é importado por `Home.vue`, mas não é usado no template;
portanto, não é montado nem participa do fluxo atual. `AngledSlider.vue` e
`ImageSlider.vue` também não fazem parte da composição ativa. Este guia não os
trata como componentes em execução.

## Fluxo entre componentes e motivo

### Navegação de seção

1. `Home.vue` passa `currentSection` para `NavigationBar.vue` pela prop
   `active-section`. A barra precisa desse valor para marcar o link ativo.
2. Ao clicar numa seção, `NavigationBar.vue` emite `sectionChange` com o índice
   clicado. O evento é a comunicação de volta ao pai, evitando que a barra
   tenha uma segunda cópia do estado de navegação.
3. `Home.vue` recebe o evento em `@section-change="changeSection"` e atualiza
   `currentSection`. Esse estado decide qual seção fica visualmente ativa.
4. As setas do teclado também atualizam o mesmo estado em `Home.vue`, para que
   teclado e barra de navegação usem a mesma fonte de verdade.

### Projetos e mídia

1. `GamesSection.vue`, `WebSection.vue` e `MobileSection.vue` mantêm cada qual
   seu próprio `projects` reativo. Isso separa as fontes e os campos de cada
   categoria.
2. Cada projeto contém uma lista `media`. URLs podem vir do mapa
   `cloudinaryUrls` e são associadas aos documentos do Firestore pelo
   identificador do projeto.
3. O template de cada seção passa a lista a `MediaCarousel.vue` com
   `:media="project.media"`. Também passa `section` para classes específicas de
   estilo e `vertical` para escolher a disposição do carrossel.
4. `MediaCarousel.vue` não altera os dados do projeto nem emite dados de volta:
   mantém índice atual, índice do modal e URL selecionada em estado local. Essa
   divisão deixa cada seção responsável pelo conteúdo e o carrossel responsável
   somente pela apresentação/interação da mídia.
5. `GamesSection.vue` também passa `project.title` indiretamente no fluxo do
   hero: o clique num card do hero resolve o título no mapa
   `carouselToProjectMap`, ativa a seção de jogos e tenta rolar até o cartão
   correspondente.

### Traduções

1. `useTranslations()` lê o idioma atual em `translationService` e devolve
   `$t`, `currentLanguage` e `forceUpdate` para o componente que o invocou.
2. `$t(key)` consulta o serviço de tradução. O template chama `$t(...)` para
   obter texto no idioma corrente.
3. `AboutSection.vue` chama `translationService.setLanguage(...)`. O serviço
   atualiza o idioma, tenta persistir a preferência no `localStorage` e emite
   `languageChanged`.
4. Cada instância de `useTranslations()` escuta o evento enquanto está montada.
   Ela atualiza `currentLanguage` e incrementa `forceUpdate`, que também é
   usado como `key` em pontos dos templates para solicitar nova renderização.
5. Algumas seções observam `currentLanguage` e recriam seus dados estáticos
   traduzidos. Se a carga do Firestore já havia sido usada, a troca de idioma
   também pode substituir esses dados pela lista estática definida na seção.

### Fundos animados

Os fundos não recebem dados de projeto. `Home.vue` os monta condicionalmente
com `v-if` conforme `currentSection`; por isso, cada animação inicia ao entrar
na seção e deve cancelar animação, observadores e listeners ao desmontar. O
conteúdo visual principal continua pertencendo à seção filha; o fundo é uma
camada decorativa separada.

## Inicialização, roteamento e serviços

### `src/main.ts`

- `createApp(App)` cria a instância Vue usando `App.vue` como raiz.
- `.use(store)` registra o Vuex. O store atual está vazio, então ainda não
  centraliza estado da aplicação.
- `.use(router)` habilita o roteamento.
- `.use(translationPlugin)` instala `$t` global e disponibiliza o serviço de
  tradução por `provide`.
- `.mount('#app')` conecta a aplicação ao elemento HTML de entrada.

### `src/router/index.ts`

- `routes` contém os caminhos conhecidos e associa `/` a `Home.vue`.
- `createRouter(...)` cria o roteador usando histórico de URL do navegador e a
  lista de rotas.
- A página de sobre comentada não é rota ativa.

### `src/plugins/translations.js` e `src/services/translations.js`

- `translationPlugin.install(app)` instala `$t` em `app.config.globalProperties`
  e registra `translationService` com `app.provide`. O composable atual importa
  diretamente o serviço; o `provide` fica disponível para consumidores que
  usem `inject`.
- `TranslationService.constructor()` carrega o idioma salvo e cria a lista de
  listeners.
- `getStoredLanguage()` tenta ler `preferredLanguage`; se o armazenamento não
  puder ser acessado ou estiver vazio, inicia em inglês.
- `setLanguage(lang)` atualiza o idioma, tenta salvá-lo e avisa tanto os
  consumidores do evento global quanto os listeners registrados por
  `subscribe`.
- `getLanguage()` devolve o idioma corrente.
- `subscribe(listener)` registra uma função de notificação e devolve outra
  função que remove essa inscrição.
- `t(key)` valida a chave, procura a tradução do idioma atual e usa o inglês
  como fallback quando a tradução daquele idioma não existe. Chave ausente
  gera aviso e retorna a própria chave.
- Os exports `setLanguage`, `getLanguage` e `t` são atalhos para a instância
  compartilhada do serviço.
- `useTranslations()` cria refs locais para o idioma e o contador de
  renderização, além de um `$t` que delega a consulta ao serviço.
- `handleLanguageChange(event)` sincroniza os refs locais com o evento global.
- Os callbacks de `onMounted` e `onUnmounted` registram e removem o listener,
  evitando manter instâncias desmontadas escutando mudanças.

### `src/services/cloudinary.js` e `src/services/firebase.ts`

- `cloudinaryUrls` é um catálogo estático de URLs para perfil, bandeiras,
  logos, imagens do hero e mídia de projetos. As seções consultam esse objeto
  para compor as listas exibidas.
- `firebase.ts` inicializa o SDK Firebase uma vez e exporta `db`, `auth` e
  `storage`. As seções usam `db` para consultar coleções do Firestore; os
  demais serviços estão disponíveis, mas não são usados pelo fluxo de projetos
  descrito aqui.

## Funções de `src/views/Home.vue`

- `getCardPosition(index)` devolve o ângulo fixo de distribuição do card no
  carrossel 3D.
- `getGlobalAngle(index)` soma o ângulo fixo do card à rotação atual e
  normaliza o resultado para uma volta de 360 graus.
- `isItemInFront(index)` usa o ângulo global para decidir se o card está na
  região frontal e deve receber o estilo de destaque.
- `animateRotation(timestamp)` calcula o tempo transcorrido desde o frame
  anterior, incrementa a rotação quando não está pausada e agenda o próximo
  frame com `requestAnimationFrame`.
- `pauseRotation()` suspende a rotação automática, sem cancelar o ciclo de
  frames.
- `resumeRotation()` libera novamente a rotação automática.
- `rotateManual(angleChange)` altera a rotação por um ângulo pedido pelos
  botões, pausa por dois segundos e depois retoma a animação.
- `setActiveImage(index)` pausa a rotação, encontra o título mapeado do projeto
  clicado, abre a seção de jogos e agenda a rolagem até o projeto; depois
  retoma o giro.
- `scrollToProjectByTitle(projectTitle)` aguarda a seção e o DOM renderizarem,
  busca o título correspondente, rola com compensação da navbar e destaca o
  cartão temporariamente. Repete a busca por um número limitado de tentativas
  para tolerar o tempo de renderização.
- `changeSection(index)` atualiza a seção ativa e rola até o contêiner das
  seções com compensação da navbar.
- `nextSection()` avança uma posição e volta ao início depois da última seção.
- `prevSection()` retrocede uma posição e volta ao fim ao sair da primeira.
- `handleKeydown(event)` associa as setas esquerda/direita às funções anterior
  e próxima.
- `handleSectionChange(event)` trata o evento global `change-section`, lendo
  `sectionIndex` de `event.detail`.
- `updatePersonScale()` calcula uma escala proporcional para a imagem central
  do hero usando a menor proporção entre largura e altura da janela.
- O primeiro `onMounted` inicia a animação e registra listeners globais de
  teclado e seção; o `onUnmounted` cancela o frame e remove esses listeners.
- O segundo par de hooks registra a adaptação de escala ao redimensionamento e
  remove o listener ao desmontar.

`currentSection` é o estado de navegação compartilhado dentro de `Home.vue`.
`carouselImages` deriva suas URLs de `cloudinaryUrls.slider`; o template
transforma cada item em card e usa `getCardPosition` e `isItemInFront` para
posicionamento e aparência.

## Funções dos componentes de conteúdo

### `NavigationBar.vue`

- `getSectionTitle(sectionId)` converte o identificador estável da seção em
  chave de tradução e retorna o texto localizado.
- `defineProps` declara `activeSection` como entrada obrigatória do pai.
- `defineEmits` declara `sectionChange`; o template emite o índice clicado para
  o pai, que continua dono do estado.

### `AboutSection.vue`

- `scrollToExperience()` procura a área de experiência profissional e rola até
  ela com um pequeno espaço acima do destino.
- `getTechLogo(techName)` consulta o catálogo de logos pela tecnologia e
  retorna string vazia quando não existe URL.
- `handleImageError(event)` torna visível o nome textual da tecnologia quando
  sua imagem não carrega, preservando uma alternativa legível.
- `changeLanguage(language)` pede ao serviço compartilhado para mudar o idioma
  e sincroniza o ref local.
- `downloadCV(language)` escolhe o PDF e o nome de download correspondentes,
  cria um link temporário, dispara o download e remove o elemento.
- `loadImages()` copia do catálogo Cloudinary as URLs de perfil e bandeiras
  para refs usados no template; em caso de falha, registra o erro e limpa as
  refs.
- `handleLanguageChange(event)` sincroniza o idioma local com o detalhe do
  evento global.
- `onMounted` carrega imagens e registra o listener de idioma;
  `onUnmounted` remove esse listener.
- `professionalExperiences` guarda chaves de tradução e metadados de cada
  experiência. O template resolve as chaves com `$t` e percorre tecnologias e
  conquistas.
- Os arrays de tecnologias organizam habilidades por área e alimentam as
  listas do template; `getTechLogo` converte cada nome em imagem.

### `GamesSection.vue`

- `setProjectRef(el, index)` guarda a referência DOM do cartão na posição
  correspondente e atribui um id quando ele ainda não tem um.
- `getCarouselVertical(project)` escolhe a orientação conforme a largura da
  tela; o argumento `project` não é usado atualmente.
- `getPlatformList(platformData)` normaliza plataformas para um array,
  aceitando array ou texto delimitado por vírgula/ponto e vírgula; usa PC
  Windows como padrão para dado vazio ou formato inesperado.
- `getResponsibilitiesList(responsibilitiesText)` normaliza responsabilidades
  para uma lista, mantendo arrays e dividindo texto em separadores comuns.
- `getLinkIcon(project)` escolhe o ícone conforme o link prioritário disponível
  (página do projeto, download ou GitHub).
- `getLinkLabel(project)` escolhe a tradução do texto do botão conforme o link
  prioritário.
- `openUrl(url)` abre uma URL em nova aba com `noopener,noreferrer`.
- `openProjectLink(project)` escolhe e abre, nesta ordem, URL do projeto,
  download e GitHub.
- `getTechLogo(techName)` procura a logo da tecnologia no catálogo Cloudinary.
- `handleImageError(event)` mostra o nome da tecnologia quando a imagem falha.
- `updateMobileState()` atualiza a flag responsiva a partir da largura atual.
- `handleResize()` é o adaptador do evento `resize` que chama
  `updateMobileState()`.
- `loadStaticProjects()` preenche `projects` com os sete jogos definidos no
  código e traduz os campos textuais no idioma atual.
- `loadProjects()` consulta a coleção Firestore `games`, combina cada documento
  com mídia Cloudinary associada ao id e grava o resultado em `projects`; em
  erro, registra o problema e carrega os dados estáticos.
- O `watch(currentLanguage, ...)` reconstrói os dados estáticos traduzidos
  quando o idioma muda.
- O `watch(isMobile, ...)` existe para a mudança de breakpoint, mas seu
  callback está vazio; atualmente não executa atualização adicional.
- `onMounted` carrega os projetos, ajusta a flag responsiva e instala o
  listener de resize; `onUnmounted` remove o listener.

### `WebSection.vue`

- `loadStaticProjects()` constrói os projetos web com textos traduzidos e
  mídias do catálogo Cloudinary.
- `getRolesList(rolesText)` normaliza função/atribuições do projeto para uma
  lista, aceitando arrays e textos separados por pontuação ou quebra de linha.
- `getResponsibilitiesList(responsibilitiesText)` normaliza responsabilidades
  para a lista exibida no template.
- `getTechLogo(techName)` resolve a URL da logo no catálogo Cloudinary.
- `handleImageError(event)` exibe o rótulo textual da tecnologia quando a logo
  falha.
- `loadProjects()` consulta `web-projects`, associa mídia Cloudinary ao
  identificador do projeto e atualiza `projects`; se a consulta falhar,
  registra o erro e carrega os dados estáticos.
- `openGithub(url)` abre o repositório em nova aba com opções de segurança.
- O `watch(currentLanguage, ...)` recarrega os dados estáticos traduzidos.
- `onMounted` inicia a consulta de projetos.

### `MobileSection.vue`

- `toggleContent()` alterna `showContent` e dispara eventos de resize após a
  atualização do DOM. Isso permite que elementos responsivos, incluindo
  carrosséis e canvas, recalcularem dimensões depois de mostrar/ocultar o
  conteúdo.
- `loadStaticProjects()` constrói os projetos mobile, traduz textos e liga
  cada projeto à mídia Cloudinary.
- `getRolesList(rolesText)` normaliza as funções do projeto para uma lista.
- `getResponsibilitiesList(responsibilitiesText)` normaliza responsabilidades
  para uma lista.
- `getTechLogo(techName)` procura a logo no catálogo Cloudinary.
- `handleImageError(event)` revela o nome da tecnologia quando sua imagem
  falha.
- `loadProjects()` consulta `mobile-projects`, associa mídia Cloudinary e
  atualiza `projects`; em erro, registra a falha e usa os dados estáticos.
- `openGithub(url)` abre o repositório do projeto em nova aba com opções de
  segurança.
- O `watch(currentLanguage, ...)` reconstrói os dados estáticos traduzidos.
- `onMounted` inicia a carga de projetos.

### `ProjectsSection.vue`

- `openUrl(url)` abre o destino do cartão em nova aba somente quando a URL
  existe, com `noopener,noreferrer`.
- `repositories` é a lista local de cartões. O template percorre-a, traduz a
  descrição por `descriptionKey` e passa `html_url` a `openUrl` no clique.

### `ContactsSection.vue` e `FooterSection.vue`

Não declaram funções próprias. Cada componente mantém uma lista local `contacts`
e o template percorre-a para montar links e ícones. Ambos usam
`useTranslations()` para o texto traduzido; `ContactsSection` localiza o título
e `FooterSection` localiza o copyright.

### `MediaCarousel.vue`

- `openModal(index)` ignora abertura concorrente, seleciona a mídia, abre o
  modal e bloqueia a rolagem do documento.
- `closeModal()` fecha o modal, libera a rolagem e limpa o bloqueio global.
- `nextMediaModal()` avança a mídia selecionada no modal de forma circular.
- `prevMediaModal()` retrocede a mídia do modal de forma circular.
- `handleKeydown(event)` fecha o modal com Escape quando ele está aberto.
- `onUnmounted` remove o listener de teclado e restaura a rolagem do body.
- `getCardPosition(index)` calcula a distância circular entre o cartão e o
  índice ativo, retornando a classe de posição ou `null` quando está distante.
- `isImage(url)` reconhece extensões de imagem suportadas.
- `isEmbed(url)` reconhece URLs de embed do Vimeo e YouTube.
- `getCleanEmbedUrl(url)` remove parâmetros do embed Vimeo para usar um endereço
  de player mais limpo; para outras URLs, devolve a entrada.
- `nextMedia()` avança o índice visível de forma circular.
- `prevMedia()` retrocede o índice visível de forma circular.
- `goToSlide(index)` define diretamente o índice selecionado pelo indicador.

As props `media`, `section` e `vertical` são o contrato com as seções-pai:
conteúdo, estilo contextual e orientação. O índice do modal é independente do
índice do carrossel, pois a navegação ampliada é estado da própria apresentação.

## Funções dos fundos ativos

### `CompassFieldFlow.vue`

- `updateCanvasSize()` mede o elemento pai e ajusta o tamanho interno do canvas.
- `drawArrow(x, y, angle)` desenha uma seta girada para o ângulo informado.
- `animate()` limpa o canvas, desenha uma grade de setas orientadas para o
  ponteiro e agenda o próximo frame.
- `handleMouseMove(e)` converte coordenadas do mouse para coordenadas do canvas
  quando o cursor está dentro do pai; fora dele, move o alvo para longe.
- `handleResize()` atualiza as dimensões do canvas.
- `onMounted` espera o DOM, obtém o contexto 2D, configura ResizeObserver e
  listeners, e inicia a animação.
- `onBeforeUnmount` cancela o frame, desconecta o observer e remove listeners.

### `ParticleGalaxyAnimation.vue`

- `Particle.constructor(width, height)` cria uma partícula com posição,
  tamanho, cor e velocidade aleatórios.
- `Particle.move(bounds)` desloca a partícula e inverte a velocidade ao tocar
  os limites.
- `Particle.draw()` pinta a partícula no contexto 2D disponível.
- `updateCanvasSize()` adapta o canvas ao pai e reinicializa as partículas.
- `connectParticles()` percorre pares de partículas e desenha linhas quando
  estão próximas.
- `initParticles()` cria a quantidade configurada de partículas.
- `animate()` limpa e pinta o fundo, move/desenha as partículas, aplica a
  atração do ponteiro, conecta vizinhas e agenda o próximo frame.
- `handleMouseMove(e)` armazena as coordenadas do ponteiro relativas ao canvas
  quando ele está dentro do pai.
- `handleResize()` redimensiona o canvas.
- `onMounted` configura contexto, observer, listeners e animação;
  `onBeforeUnmount` cancela o frame, desconecta o observer e remove listeners.

### `MatrixFallingCodeAnimation.vue`

- `updateCanvasSize()` mede o pai, ajusta o canvas e recalcula a quantidade de
  colunas de caracteres.
- `draw()` pinta um rastro translúcido, desenha caracteres aleatórios e avança
  ou reinicia cada coluna; agenda o frame seguinte.
- `handleResize()` recalcula dimensões e colunas.
- `onMounted` espera o DOM, configura contexto e observer, registra resize e
  inicia o desenho.
- `onBeforeUnmount` cancela a animação, desconecta o observer e remove o
  listener de resize.

### `FloatingEmbers.vue`

- `createEmber()` cria uma partícula com id e estilos aleatórios de posição,
  dimensão e duração.
- `removeEmber(id)` remove a partícula que terminou a animação e cria outra
  enquanto o fundo estiver ativo.
- `maintainEmberCount()` repõe partículas até a quantidade-alvo e agenda a
  próxima verificação por `requestAnimationFrame`.
- `setupVisibilityObserver()` observa a visibilidade do contêiner, reduz sua
  opacidade fora da tela e repõe partículas ao voltar.
- `onMounted` cria partículas iniciais, inicia a manutenção, configura
  observação de visibilidade e ajusta o contêiner ao pai com ResizeObserver.
- Os callbacks de `onBeforeUnmount` param o ciclo, desconectam observers e
  impedem a manutenção depois que o componente deixa de existir.
- O callback de resize mede o pai e atualiza posição e dimensões do contêiner.

### `BlackholeBackground.vue`

- `initThree()` cria cena, câmera, renderer, objetos e materiais Three.js,
  registra os controles e inicia a animação do buraco negro.
- `animate()` atualiza os objetos da cena a cada frame, renderiza e agenda o
  próximo frame.
- `handleResize()` adapta câmera e renderer às dimensões disponíveis.
- `updateSize()` obtém o tamanho do contêiner e solicita ajuste da cena.
- `onMounted` espera dimensões válidas e inicializa Three.js.
- `onBeforeUnmount` cancela animação e remove recursos/listeners registrados.
- `onUnmounted` conclui a limpeza de elementos auxiliares associados à cena.

### `GlobeBackground.vue`

- `toggleControls()` alterna a visibilidade do painel de controles.
- `initThree()` cria a cena Three.js, globo, pontos, estrelas, controles de
  interação e listeners; também conecta os controles de cor e densidade à
  geometria renderizada.
- `carregarTexturaSatelite()` carrega a textura usada para colorir o globo e
  controla o estado de disponibilidade dela.
- `gerarGeometriaComTexturaSatelite(qtd, texture)` constrói pontos na esfera e
  obtém sua cor correspondente na textura.
- `obterCorPorUV(u, v)` lê a cor da textura nas coordenadas UV informadas.
- `aplicarCorSolida(corHex)` aplica uma cor escolhida aos pontos e registra que
  o modo de cor sólida está ativo.
- `restaurarCoresOriginais()` restaura as cores de textura guardadas e volta ao
  modo original.
- `regenerarGlobo(novaQuantidade)` recria a geometria do globo com a quantidade
  solicitada de pontos.
- `inicializarGlobo()` coordena a carga inicial das texturas e a criação do
  globo.
- `onMouseMove(e)` atualiza alvo de rotação a partir do arrasto do mouse.
- `onTouchMove(e)` atualiza o alvo de rotação a partir do gesto de toque.
- `onMouseUp()` encerra o arrasto iniciado com mouse.
- `onTouchEnd()` encerra o arrasto iniciado com toque.
- `animate()` interpola rotação, aplica rotação automática quando habilitada,
  atualiza a cena e agenda o frame seguinte.
- `handleResize()` atualiza câmera e renderer de acordo com o contêiner.
- `onMounted` inicializa o globo e configura seus recursos de interação.
- `onBeforeUnmount` cancela o frame, remove listeners e executa as funções de
  limpeza acumuladas durante a inicialização.

## Observações sobre as fontes de dados

- As três seções de projetos chamam `getDocs(collection(db, ...))` ao montar.
  Quando a consulta falha, cada uma usa sua lista estática. Uma consulta bem
  sucedida que retorne zero documentos não aciona o fallback.
- A mudança de idioma recria os projetos estáticos traduzidos em jogos, web e
  mobile. Isso é intencional no fluxo atual, mas pode substituir dados
  anteriormente obtidos do Firestore.
- `ProjectsSection`, contatos, experiências, habilidades e as URLs de mídia
  são dados definidos no próprio front-end; não são passados por um store
  global.
- O Vuex existe e é registrado, mas seu estado, getters, mutations, actions e
  modules estão vazios. O estado de tela atual vive em refs locais dos
  componentes, e a comunicação entre pai e filho usa props e eventos.
