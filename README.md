# Portfólio de Gabriel Cavalcanti Alves

Aplicação de portfólio feita com Vue 3 para apresentar projetos de jogos, web e mobile, experiências profissionais e canais de contato. A interface tem versões em português e inglês e inclui carrosséis de mídia e fundos animados.

## Conteúdo do portfólio

O site reúne estas áreas:

- Sobre: perfil, currículo, habilidades, publicações e experiências
- Jogos: projetos desenvolvidos com Unity
- Projetos: repositórios selecionados do GitHub
- Web e mobile: projetos, tecnologias, responsabilidades e mídia
- Contatos: links profissionais e redes sociais

## Tecnologias

A aplicação usa:

- Vue 3 com Composition API
- Vue Router para a rota principal
- Firebase Firestore para carregar os projetos de jogos, web e mobile
- Cloudinary para imagens, logos e mídia dos projetos
- Three.js e Canvas para fundos animados
- Vuex registrado na aplicação; o estado atual é mantido localmente nos componentes

## Executar localmente

Instale Node.js e npm. Na raiz do projeto, instale as dependências e inicie o servidor de desenvolvimento:

```bash
npm install
npm run serve
```

O Vue CLI inicia a aplicação e informa no terminal o endereço local para abrir no navegador.

## Comandos disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run serve` | Inicia o servidor de desenvolvimento |
| `npm run build` | Gera a versão de produção em `dist/` |
| `npm run lint` | Executa o lint configurado pelo Vue CLI |
| `npm run deploy` | Envia `dist/` para o Firebase Hosting |

## Dados e serviços

As seções de jogos, web e mobile consultam, respectivamente, as coleções `games`, `web-projects` e `mobile-projects` no Firestore. Se uma consulta falhar, cada seção usa os dados estáticos definidos no próprio componente.

O catálogo de URLs do Cloudinary fica em `src/services/cloudinary.js`. A inicialização dos serviços Firebase fica em `src/services/firebase.ts`. O idioma selecionado é salvo no navegador e compartilhado pelos componentes pelo serviço de tradução.

## Publicar no Firebase Hosting

Gere os arquivos de produção e depois publique-os:

```bash
npm run build
npm run deploy
```

Antes de publicar, confirme que o Firebase CLI está autenticado e que o projeto selecionado é o destino correto. A configuração de Hosting publica a pasta `dist/` e encaminha as rotas da aplicação para `index.html`.

## Organização do código

Encontre os principais arquivos nestes diretórios:

- `src/views/Home.vue`: compõe a página e controla a seção ativa
- `src/components/`: seções, navegação, carrossel e fundos
- `src/composables/`: lógica reutilizável de tradução
- `src/services/`: integrações e catálogos de dados externos
- `src/router/`: configuração das rotas
- `docs/GUIA-TECNICO.md`: explicação dos componentes, funções e fluxo de dados
