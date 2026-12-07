# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

O dono do servidor, no desktop, é o usuário principal e o admin. Depois, poucos convidados, cada um com acesso só aos universos que o admin libera por grupo no authentik. No celular a interface funciona bem (PWA), sem ser desenhada a partir dele.

## Product Purpose

"Trem" é o trem mineiro: a palavra que pode ser qualquer coisa. O produto expõe um leque grande e diverso de funcionalidades rodando num servidor simples e próprio, que pode migrar para qualquer infraestrutura.

Proposta de valor: feito primeiro para o dono, depois para uma comunidade; independência de big techs; propriedade sobre os próprios dados; sigilo.

## Positioning

Um único lugar, numa máquina própria, para editar arquivos sem entregá-los a softwares desconhecidos, operar o servidor, usar a própria IA e abrir as aplicações da casa, com um login só (authentik) e nenhum dado saindo para terceiros.

## Operating Context

O trem é a casca (shell) que engloba tudo. Dentro dele vivem universos; cada universo tem a sua view, e as opções dele só aparecem depois que ele é escolhido. Toda tela é alcançável por rota direta (`/<universo>/...`).

Universos (decididos em 2026-12-07):

- Edição: **PDF**, **Imagens**, **Áudio**, **Vídeo** — ferramentas sobre arquivos (trem.API).
- Acervo: **Streaming** (Didiflix/Jellyfin, Seerr; Radarr, Sonarr, Bazarr, qBittorrent só para admin), **Fotos** (Immich).
- **IA** — conversas, automações (linkedinho é a primeira), estado do modelo (trem.IA via serverScripts).
- **Servidor** — serverScripts: projetos (arquivos + sessão de IDE no mesmo lugar) e admin em três telas: Agora (ao vivo), Regras, Registro.
- **Acesso** — authentik e afins, só admin.

A casca tem: trilho de universos à esquerda (três blocos sem título: Edição, Acervo, resto), Ctrl K global, gaveta de tarefas em andamento (`/tarefas`), conta (com Chaves de API), painel inicial em `/` com o estado de cada universo.

## Capabilities and Constraints

- Universo é um registro com tipo: nativo (telas em código, módulo ou remote Module Federation), catálogo (aplicações externas, cadastrado pelo admin na web, sem deploy) ou misto. O registro vive no trem.API, ampliando `hub_services`.
- Um universo só aparece para quem tem ao menos um grupo dele. Admin de cada universo vive dentro do universo.
- Comunicação entre universos: cada ferramenta declara o que aceita e o que produz; todo resultado oferece "levar para…"; soltar um arquivo em qualquer lugar mostra o que dá para fazer com ele em todos os universos. O arquivo trafega só na memória do navegador.
- Rotas antigas (`/documentos/...`, `/imagens/...`, `/midia/...`, `/scripts/...`) redirecionam para as novas.
- Estado das aplicações externas virá de sondagem interna do trem.API, depois da reorganização de rede da mídia.
- Segurança nunca abaixo do nível atual: SSO pelo authentik, admin com MFA, nenhuma dependência externa nova sem aprovação, nenhum conteúdo de arquivo do Servidor exibido ou baixado.
- Stack: React 19, MUI 9, react-router 7, Vite, Module Federation (host `trem`).

## Brand Commitments

- Nome "trem", sempre minúsculo.
- Voz em português do Brasil, clara. O jeito mineiro aparece só nos momentos de folga (estado vazio, sucesso, espera); erros e admin são diretos.
- A imagem do trem de ferro é permitida como vocabulário estrutural (a linha que leva de um universo a outro), sem nomeá-la na interface: nenhum texto chama universo de "estação".
- Uma casca, um mundo; cada universo tem clima próprio (Streaming escuro de cartazes, Fotos acervo em grade, Edição bancada densa e clara, Servidor painel de operação), variando cor de destaque, densidade e fundo, nunca a estrutura de navegação.

## Evidence on Hand

- Logo atual: `public/favicon.svg` (descartável no redesign). Sem fotos, pôsteres ou depoimentos reais: conteúdo de Streaming e Fotos nos protótipos é ilustrativo e marcado como tal.

## Product Principles

1. Simples e rápido: cada tela responde a uma pergunta; nenhum submenu além do universo escolhido.
2. Seu servidor, seus dados: nada sai da casa; a interface nunca sugere o contrário.
3. Ao vivo por padrão: o que muda no servidor muda na tela, sem recarregar.
4. Escala por cadastro: um universo novo de aplicações não pede código.
5. Tudo tem endereço: todo contexto é um link.
