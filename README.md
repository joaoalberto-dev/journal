# Journal

Um diário pessoal minimalista que roda 100% no navegador. Sem servidor, sem
conta, sem rede: os registros ficam no IndexedDB do próprio navegador.

## Uso

- **Um dia, um registro.** Cada dia tem sua página (`#/dia/AAAA-MM-DD`).
  Dentro do dia, cada sessão de escrita é um **bloco de inserção** com o
  horário em que começou. Use **+ Novo bloco** para começar outro.
- **Editor no estilo Notion.** Digite `/` para o menu de blocos, selecione
  texto para a barra de formatação, arraste blocos pela alça `⠿`, e use os
  atalhos de markdown (`#`, `-`, `1.`, `[]`, `>`, `` ``` ``).
- **Salvamento automático** enquanto você escreve.
- **Todos os registros** (`#/todos`) mostra tudo, do mais recente ao mais
  antigo, agrupado por mês e dia, com busca que ignora acentos e maiúsculas.

### Atalhos

| Tecla             | Ação                                 |
| ----------------- | ------------------------------------ |
| `←` / `→`         | Dia anterior / próximo               |
| `Shift` + `←`/`→` | Dia anterior / próximo com registros |
| `T`               | Hoje                                 |
| `Esc`             | Sair do editor (libera as setas)     |
| `/`               | Focar a busca (em Todos os registros) |

Clique na data do topo para escolher um dia no calendário.

### Backup

Como tudo fica só no navegador, use **Exportar backup** (rodapé de Todos os
registros) de tempos em tempos. **Importar backup** mescla o arquivo com os
registros atuais, mantendo a versão mais recente de cada bloco.

## Desenvolvimento

```sh
npm install
npm run dev        # servidor de desenvolvimento
npm test           # testes unitários (Vitest)
npm run typecheck
npm run lint       # oxlint
npm run build      # gera dist/ estático
```

O `dist/` pode ser servido de qualquer host estático ou subcaminho: a
aplicação usa rotas por hash e caminhos relativos.

## Decisões técnicas

**React + Vite + TypeScript.** O requisito decisivo é o editor com UX de
Notion. O [BlockNote](https://www.blocknotejs.org/) (sobre
ProseMirror/Tiptap) entrega isso pronto: menu `/`, alça de arrastar, barra de
formatação flutuante, blocos aninhados, atalhos de markdown, localização em
português. Ele é React-first; em Svelte, Solid ou Vue seria preciso reconstruir
essa camada de UI sobre o Tiptap. O Vite gera um build estático e o editor é
carregado sob demanda, só na página do dia.

**IndexedDB via Dexie para armazenamento.** Comparado a `localStorage`
(~5 MB, síncrono, só strings), o IndexedDB tem cota de centenas de MB ou mais,
é assíncrono, transacional e indexado. O Dexie adiciona um esquema versionado,
índices compostos (`[date+createdAt]`) e consultas reativas
(`useLiveQuery`), de modo que as views se atualizam sozinhas quando os dados
mudam. Na inicialização o app pede `navigator.storage.persist()` para que o
navegador não descarte os dados sob pressão de espaço. OPFS e SQLite-WASM
foram descartados: são mais pesados e não acrescentam nada para este volume de
dados.

**Modelo de dados.** Cada bloco de inserção é uma linha:

```ts
{ id, date: "AAAA-MM-DD", createdAt, updatedAt, content, text, html }
```

`content` é o documento do BlockNote (fonte da verdade). `text` e `html` são
projeções derivadas a cada salvamento: `text` alimenta a busca e os trechos,
`html` permite renderizar a visão completa sem instanciar um editor por bloco.
O backup guarda só `content`; as projeções são recalculadas na importação.

**Datas em calendário local.** O dia é uma chave `AAAA-MM-DD` calculada no fuso
local, nunca em UTC, para que um registro feito às 23h não caia no dia
seguinte.

**Busca.** Em memória sobre `text`, normalizada (NFD, sem diacríticos,
minúsculas), exigindo que todos os termos apareçam. Para um diário pessoal
(milhares de blocos) isso responde instantaneamente e não exige um índice
separado para manter.

**Tipografia e tema.** [Literata](https://github.com/googlefonts/literata),
uma serifa desenhada para leitura longa em tela, com eixo de tamanho óptico,
servida localmente (sem requisições externas). As paletas clara e escura usam
tons quentes de papel e tinta, com contraste em torno de 12:1 no texto
principal: alto o bastante para ler bem, sem o ofuscamento de preto puro no
branco puro. O tema segue o sistema até você escolher um no botão do topo.
