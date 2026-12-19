<p align="center">
  <img src="assets/app-icon/hicolor/256x256/apps/dreamcraft.png" width="128" height="128" alt="Ícone do DreamCraft">
</p>

<h1 align="center">DreamCraft</h1>

<p align="center">
  <a href="https://github.com/anavrin-ai"><img src="assets/anavrin-logo.png" width="72" height="72" alt="Logo da Anavrin"></a><br>
  por <b>Anavrin</b>
</p>

<p align="center">
  <b>Design de sites para designers; clique num site de verdade e mude o visual como numa prancheta, com pontes ao vivo para o VectorCraft e o FigCraft.</b>
</p>

<p align="center">
  Um editor visual livre e de código aberto que roda no seu computador: escolha qualquer elemento do site e
  mude fonte, cores, espaçamento, tamanho e posição, insira elementos prontos, ícones e componentes vivos, e
  guarde os seus ativos numa Biblioteca. Tudo pode ser desfeito. Novo, evoluindo rápido e já usável.
</p>

<p align="center">
  <img alt="Status: novo e evoluindo rápido" src="https://img.shields.io/badge/status-young%20and%20moving%20fast-ff00b7?style=flat-square">
  <img alt="Node.js 20+" src="https://img.shields.io/badge/node-20%2B-b8007f?style=flat-square&logo=nodedotjs&logoColor=white">
  <img alt="Licença: MIT OU Apache-2.0" src="https://img.shields.io/badge/license-MIT%20%2F%20Apache--2.0-555?style=flat-square">
  <img alt="App da comunidade" src="https://img.shields.io/badge/Crafting%20Apps-community%20app-555?style=flat-square">
</p>

<p align="center">
  <a href="https://discord.gg/artcraft"><img alt="Entre na comunidade ArtCraft no Discord" src="https://img.shields.io/badge/Join%20us%20on%20Discord-5865F2?style=for-the-badge&logo=discord&logoColor=white" height="40"></a>
  <a href="https://ko-fi.com/anavrinart"><img alt="Apoie a Anavrin no Ko-fi" src="https://img.shields.io/badge/Apoie%20no%20Ko--fi-ff00b7?style=for-the-badge&logo=kofi&logoColor=white" height="40"></a>
</p>

<p align="center">
  <a href="README.md">Read in English</a> ·
  <a href="https://getartcraft.com/apps">Todos os Crafting Apps</a>
</p>

<br>

<p align="center">
  <img src="docs/images/dreamcraft-element-pt.png" alt="A janela do DreamCraft em português: o site de exemplo na prévia com o título escolhido, alças de tamanho, e a aba Elemento com as opções de onde aplicar e de texto" width="100%">
</p>

> [!NOTE]
> **O DreamCraft é um app da comunidade**, feito por uma designer para designers e oferecido à comunidade
> ArtCraft. Não é feito nem endossado pela equipe ArtCraft.

<p align="center">
  <a href="#o-que-é-o-dreamcraft">O que é</a> ·
  <a href="#estilo">Estilo</a> ·
  <a href="#inserir">Inserir</a> ·
  <a href="#vectorcraft-e-figcraft">VectorCraft e FigCraft</a> ·
  <a href="#biblioteca">Biblioteca</a> ·
  <a href="#instalar-no-linux">Instalar</a> · <a href="#como-começar-pelo-código">Como começar</a> ·
  <a href="#em-que-pé-está">Status</a> ·
  <a href="#como-é-feito">Como é feito</a> ·
  <a href="#licença-e-créditos">Licença</a>
</p>

## O que é o DreamCraft

Quem conhece ferramentas no estilo Illustrator ou Figma costuma se frustrar com editores de sites. Editores
de texto e CMSs escrevem conteúdo, mas não deixam *estilizar*, e descrever uma mudança visual em palavras
para um programador, ou para uma IA, raramente sai como imaginado. O DreamCraft devolve ao designer a
manipulação direta:

- clique em qualquer elemento do site real e mude-o num painel de propriedades;
- veja o resultado na hora, nas larguras de computador, tablet e celular;
- arraste, redimensione e empurre elementos direto na página;
- traga estilos, artes e componentes direto do VectorCraft e do FigCraft.

Funciona em qualquer site estático: HTML puro ou a pasta gerada por um gerador de sites (Astro, Eleventy,
Hugo…). **O estilo nunca reescreve as páginas**: toda mudança vai para uma folha de estilo gerada,
`/dreamcraft/visual.css`, carregada por último. Tire esse `<link>` e o site volta a ser como era.

O editor vem em **inglês** e **português do Brasil** (botão EN / PT na barra de cima).

## Estilo

- **Selecionar / Navegar.** O contorno aparece ao passar o mouse e o clique escolhe o elemento. `Esc`, ou o
  caminho no alto do painel, escolhe o bloco de fora. `Ctrl` + clique, ou o modo Navegar (`N`), segue links.
- **Mexer direto.** O elemento escolhido ganha alças: borda direita = largura, de baixo = altura, canto = as
  duas (imagem mantém a proporção), com a medida ao vivo. Arraste o elemento para deslocá-lo, ou empurre
  com as setas (`Shift` = 10 px). Um bloco inserido pelo DreamCraft muda de *lugar* na página, com uma
  linha mostrando onde vai entrar.
- **Linhas-guia.** Ao mover ou redimensionar, linhas vermelhas mostram quando uma borda ou o centro se
  alinha com outros elementos (ou com a tela), com a distância até o vizinho mais perto de cada lado. O
  elemento gruda na guia a 6 px; segure `Alt` para mover livre. As guias também aparecem ao empurrar com as setas.
- **Seção nova em qualquer lugar.** Passe o mouse na divisa entre dois blocos do texto da página: aparece um
  **+** rosa. Clique e a aba Inserir abre em Seções, com esse lugar já escolhido.
- **Barra Alinhar** (no alto da janela). Um elemento alinha dentro do bloco de fora; vários alinham entre si
  (esquerda, centro, direita, em cima, meio, embaixo), e três ou mais podem ser distribuídos com espaços iguais.
- **Seleção múltipla.** `Shift` + clique soma um elemento à seleção, ou tira. O ajuste vale para o grupo
  inteiro, e o grupo se move junto, cada elemento a partir da própria posição. `Esc` volta a um elemento só.
- **Grupos.** `Ctrl+G` (ou o menu do botão direito) mantém juntos os elementos escolhidos: um clique pega o
  grupo inteiro, o duplo clique pega uma peça só, `Esc` sai do grupo e `Ctrl+Shift+G` desagrupa. O grupo se
  move, se alinha e recebe estilo como uma coisa só, e pode ter outros grupos dentro. Quando só tem blocos
  inseridos pelo DreamCraft, também dá para copiar, duplicar e excluir.
- **Onde aplicar.** *Só este* (o padrão, lembrado entre sessões), *iguais nesta página* ou *iguais em
  todas as páginas*. O modo **só no celular** vale abaixo de 640 px.
- **Texto:** fonte, tamanho, peso, cor com opacidade, espaço entre letras, entrelinha, alinhamento, caixa,
  itálico, sublinhado.
- **Fundo:** cor, degradê ou arte do VectorCraft. Também borda e cantos, sombra, espaçamento interno e
  externo, espaço entre itens, tamanho e posição, largura máxima, opacidade, esconder.
- **Novidades do CSS:** CSS recente em controles simples: quebra de linha equilibrada (`text-wrap`), texto sem
  sobra em volta (`text-box`), tons de uma cor do site (`oklch(from …)`), cor do texto automática
  (`contrast-color()`), bordas em onda, arco ou inclinadas (`shape()`), tipos de canto (`corner-shape`, ainda
  não existe no Firefox), elementos que aparecem ao rolar (`animation-timeline`) e um elemento preso a outro
  (`anchor()`, escolha dois com `Shift`). No alto do painel, **Espaço estreito** (`@container`) vale quando o
  espaço do próprio elemento é pequeno, e **Quando** (`:has()`), só se ele tiver imagem, link, opção marcada…
  A aba Cores tem a troca de página animada (`@view-transition`). O navegador que não conhece uma delas
  mantém o visual original.
- **Avançado (CSS):** CSS livre para o elemento escolhido, uma propriedade por linha.
- **Aba Cores:** as variáveis do `:root` do site, como amostras globais.
- **Aba Fontes:** o catálogo livre do **Fontsource** (Google Fonts e outras famílias de licença aberta), as
  fontes que você já tem nos apps do **ArtCraft** (com prévia pelo arquivo do computador) ou arquivos
  próprios `.woff2/.woff/.ttf/.otf`. O arquivo da fonte é **copiado para dentro do site**, então os
  visitantes nunca chamam o Google. Uma fonte tirada vai para `~/.local/share/dreamcraft/removed-fonts/`
  ao salvar, nunca é apagada.
- **Aba Ajustes:** todos os ajustes numa lista. Clique para ir ao elemento, `✕` para tirar.

## Inserir

- **Uma galeria de 81 elementos prontos** em 10 categorias (menus, botões, seções, cartões, preços, números,
  listas, avisos, conteúdo, divisores), desenhados ao vivo com as cores, fontes, cantos e ajustes *do seu
  site*, cada um no tamanho real. Busque, filtre por categoria, clique para inserir ou arraste até a página.
- **Os elementos são arquivos comuns** em `elements/<NN Categoria>/<NN Nome>.html` (o número só define a
  ordem). Copie um, renomeie e mude o HTML para criar o seu; a galeria se refaz sozinha ao salvar. *Abrir
  a pasta* abre para você. Use `--elements PASTA` para apontar o DreamCraft para o seu próprio conjunto.
- **12 menus** (barras de navegação): simples, centralizado, flutuante, sublinhado, com submenu, com busca, em
  duas linhas, que encolhe ao rolar, abas com ícones. Sem JavaScript: em largura pequena os links vão para um
  botão ☰. Em sites de HTML puro, entram no topo da página, fora do `<main>`; em sites montados por modelo, no
  texto da página.
- **Ícones:** Material Symbols e Font Awesome Free (cheio, contorno, marcas), embutidos como SVG. Escreva
  `{ic:lock}` ou `{ic:fa:solid/heart}` num arquivo de elemento para pôr um.
- Depois de inserir, clique no bloco para editar textos, links e ícone, mover, trocar ou remover. Só os
  blocos inseridos pelo DreamCraft podem ser reescritos: o texto da sua página nunca é apagado.

## VectorCraft e FigCraft

- **◆ Trazer estilo do VectorCraft.** Selecione um objeto no VectorCraft e escolha um elemento no site:
  preenchimento, degradê, contorno, cantos, sombra e texto são aplicados ao elemento.
- **Arte viva.** Crie uma arte nova já no tamanho do elemento ou ligue um `.vectorcraft` que você já tem,
  como fundo ou no lugar do elemento (um logo, por exemplo). Ela é exportada de novo a cada vez que você
  salva no VectorCraft. Os arquivos ligados só são lidos, nunca alterados.
- **Componentes do FigCraft** escolhidos num arquivo `.figcraft` ficam *vivos*: salvar no FigCraft atualiza
  o site. Também dá para trazer a seleção da janela aberta do FigCraft. O auto layout vira flex.

As pontes usam o `vectorcraft-cli` e o `figcraft-cli` e precisam de *ArtCraft Launcher › Settings › AI
agents* liberando agentes.

## Biblioteca

- Grupos recolhíveis, miniaturas confortáveis, renomear clicando no nome.
- **Arraste qualquer elemento do site para um grupo** pela etiqueta rosa com o nome: ele guarda todas as
  propriedades. Elementos prontos, ícones e imagens do computador também entram.
- Arraste um item até a página, ou dê dois cliques nele, para inserir.
- **Fica só no seu computador** (`~/.local/share/dreamcraft/library`), nunca no site. Um arquivo só é
  copiado para o site quando você o insere.

**Em todo lugar:** menu do clique direito com os comandos comuns de ferramentas de design, painel lateral
de largura ajustável e avisos no canto que nunca trocam de aba.

| Ação | Atalho |
|---|---|
| Desfazer / refazer | `Ctrl+Z` / `Ctrl+Shift+Z` |
| Salvar | `Ctrl+S` |
| Duplicar | `Ctrl+D` |
| Agrupar / desagrupar | `Ctrl+G` / `Ctrl+Shift+G` |
| Copiar / recortar / colar bloco | `Ctrl+C` / `Ctrl+X` / `Ctrl+V` |
| Copiar / colar estilo | `Ctrl+Alt+C` / `Ctrl+Alt+V` |
| Excluir | `Delete` |
| Empurrar | setas (`Shift` = 10 px) |
| Somar / tirar da seleção | `Shift` + clique |
| Mover sem grudar nas guias | segure `Alt` ao arrastar |
| Alinhar à esquerda / centro / direita | `Alt+A` / `Alt+H` / `Alt+D` |
| Alinhar em cima / meio / embaixo | `Alt+W` / `Alt+V` / `Alt+S` |
| Distribuir na horizontal / vertical | `Alt+Shift+H` / `Alt+Shift+V` |
| Modo Selecionar / Navegar | `V` / `N` |

## Instalar no Linux

**[Instalar o DreamCraft](https://anavrin-ai.github.io/dreamcraft/DreamCraft.flatpakref)**: o link abre a loja de
apps (Discover, GNOME Software…), que instala o DreamCraft do repositório próprio dele, assinado, junto com o
ambiente do GNOME do Flathub, e mantém o app atualizado. Ou no terminal:

```sh
flatpak install --user https://anavrin-ai.github.io/dreamcraft/DreamCraft.flatpakref
```

Também há um instalador em arquivo único, o **DreamCraft.flatpak**, na
[versão mais recente](https://github.com/anavrin-ai/dreamcraft/releases/latest).

O DreamCraft passa a abrir na própria janela, pelo menu de aplicativos. Na primeira vez, escolha a pasta do
seu site ou experimente o site de exemplo; o botão de pasta no canto superior esquerdo troca de site depois.

Um site com build diz ao DreamCraft como usá-lo num `dreamcraft.json` na pasta dele (caminhos relativos a ela;
as mesmas opções de abaixo). Os comandos de build e de publicar rodam no computador, fora do isolamento:

```json
{ "site": "dist", "source": "src/pages", "public": "public", "build": "npm run build", "publish": "npm run deploy" }
```

Um site com um servidor do DreamCraft próprio, personalizado, pode fazer a janela abrir esse editor; o comando
roda na pasta do site, no computador, quando o endereço ainda não responde:

```json
{ "server": "node admin/server.mjs", "url": "http://127.0.0.1:4777/design/" }
```

As pontes com o VectorCraft e o FigCraft usam os programas da CraftSuite instalados no computador.
Para montar o Flatpak você mesmo: `packaging/flatpak/build-bundle.sh`. Quem mantém o projeto publica o
repositório e o instalador com `packaging/flatpak/publish.sh`.

## Como começar (pelo código)

Precisa do **Node.js 20 ou mais novo**. Para as pontes: VectorCraft e FigCraft instalados (`vectorcraft-cli`
e `figcraft-cli` no PATH). Opcional: `sharp`, para exportar WebP menores.

```sh
npm install
npm run example          # o editor no site de exemplo, em http://127.0.0.1:4777
npm run example:pt       # o mesmo, com o editor em português
python3 desktop/dreamcraft-window.py   # na própria janela (precisa de PyGObject, GTK 4, libadwaita, WebKitGTK 6)
```

No seu site de HTML puro:

```sh
node server.mjs --site ./meu-site
```

Num site com etapa de build:

```sh
node server.mjs --site ./dist --source ./src/pages --public ./public \
  --build "npm run build" --publish "npm run deploy"
```

As opções (`--site`, `--source`, `--public`, `--data`, `--elements`, `--art-dir`, `--search`, `--build`,
`--publish`, `--lang`, `--port`, `--no-open`) estão explicadas no [README em inglês](README.md#get-started-from-source)
e em `node server.mjs --help`.

**O que o seu site precisa.** Ponha estas linhas por último no `<head>`:

```html
<link rel="stylesheet" href="/dreamcraft/blocks.css">       <!-- elementos prontos -->
<link rel="stylesheet" href="/dreamcraft/components.css">   <!-- componentes vivos do FigCraft -->
<link rel="stylesheet" href="/dreamcraft/visual.css">       <!-- os seus ajustes -->
```

Para mudanças *só nesta página*, o `<html>` também precisa de `data-page="/caminho/atual/"`.

## Em que pé está

O DreamCraft é usado todo dia num site real em três idiomas, onde nasceu. Funciona hoje: tudo o que está
acima, em inglês e português, no Linux. Ainda falta:

- testado quase só no Linux; macOS e Windows devem funcionar (é Node.js puro), mas não são testados sempre;
- não há instaladores: roda a partir do código, com Node.js;
- ferramentas de layout além de tamanho e posição (controles de flex e grid) ainda virão.

## Como é feito

- **Sem build e sem framework.** Node.js puro no servidor, um arquivo HTML por idioma para o editor, um
  script injetado na prévia. Duas dependências, ambas de ícones.
- **O app só precisa funcionar; bonito é o site.** Interface plana, neutra e de alto contraste, com um só
  rosa vivo de destaque: sem sombras, brilhos, degradês ou animações no próprio editor.
- **Os seus arquivos ficam seguros.** Os dois servidores só escutam em `127.0.0.1` e só aceitam mudanças
  da página do próprio editor. As edições de página só tocam linhas inteiras que o DreamCraft reconhece.
  Salvar de uma segunda janela nunca sobrescreve a primeira sem perguntar. Fontes são guardadas, nunca
  apagadas.
- **Privado por padrão.** Sem telemetria. A rede só é usada para o catálogo do Fontsource, quando você abre
  a aba Fontes.
- **Sala limpa.** Tudo aqui é trabalho original. As regras para quem contribui (e para agentes) estão em
  [AGENTS.md](AGENTS.md).

## Licença e créditos

O DreamCraft está sob a [Licença MIT](LICENSE-MIT) ou a [Licença Apache, Versão 2.0](LICENSE-APACHE), à
sua escolha. Material Symbols está sob Apache 2.0, os ícones do Font Awesome Free sob CC BY 4.0 e as fontes
do Fontsource sob as suas próprias licenças abertas (quase todas OFL), mostradas na aba Fontes. Detalhes em
[NOTICE](NOTICE) e [ATTRIBUTION.md](ATTRIBUTION.md).
