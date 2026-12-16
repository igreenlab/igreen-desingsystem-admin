# DataTable — Guia de uso

<!-- ds:regras
- filtro é NATIVO e reativo: `enableColumnFilter` na coluna — nunca select/form solto acima da grade. Pra ele aparecer desde o load (e não ficar escondido atrás do ícone), `showEmptyFilterChips={["status", …]}`
- destacar o chip de filtro APLICADO é OPT-IN: `highlightAppliedFilterChips` (default `false` = o tracejado neutro de sempre em todo chip). Ligue SÓ quando a barra tiver chip vazio — é contra o vazio que o destaque contrasta, e sem vazio ele repinta a barra inteira sem distinguir nada. Na prática: anda junto com `showEmptyFilterChips`
- não fixe `width`: com `autoFit` (default) ele é PISO e entra no rateio, não trava. Travar de verdade = `width` + `maxWidth` iguais
- vazio são DOIS casos distintos: sem dado nenhum → `renderEmpty` (CTA de criar); filtro/busca zerou → `renderNoResults` (o "limpar filtros" já vem cabeado)
- `groupBy` tem DOIS efeitos: agrupa linhas na tabela E vira raia (swimlane) dentro de cada coluna do board kanban. Mesmo estado, dois renders — não existe prop separada pro eixo da raia
- chip multi próprio (colar lista, atalhos) → tipo no `columnTypeRegistry` com `ownsMulti: true`; o `value` chega SEMPRE como array, e widget de valor único NÃO declara o flag (`isAnyOf` nos operators não dá posse). Monte com `MultiSelectDropdown` / `MultiSelectFieldDropdown`
- unidade no número (`kWh`, `%`, `/mês`) = `typeOptions: { suffix: " kWh" }` (ou `prefix`) em `number`/`currency` — ela aparece na célula, no CHIP e no CAMPO de filtro, a string entra LITERAL (o espaço é seu) e a faixa leva a unidade UMA vez no fim. Não entra no export/clipboard: pra isso use `valueFormatter`, que vence o afixo e cobre as três superfícies de texto. Não afeta ordenação nem filtro
- o rótulo "3 selecionados" do filtro concorda com o substantivo da COLUNA via `typeOptions: { countLabel: (n) => n + " usinas selecionadas" }` — mesma forma do `selectionConfig.countLabel` (recebe a contagem, devolve o rótulo inteiro). É por coluna de propósito: numa tabela com "clientes" e "usinas" um texto único erraria metade. Vale no chip e no campo, em QUALQUER tipo. Sem a chave, o texto é o de hoje
- faixa numérica = operador `between` com `filterType: "number"` OU `"currency"` — nunca dois filtros (`gte` + `lte`) nem dois campos soltos acima da grade: é UM chip, com mín e máx no mesmo popover, e lado aberto lendo ≥/≤. O campo do funil/avançado mostra a mesma faixa. Coluna de moeda precisa declarar `filterType: "currency"` explicitamente — o widget do chip é roteado por `filterType`, não pelo `type`
- operador pré-aplicado em `defaultViews`/`presetView`/`filterModel` (`isNoneOf`, `between`, `notContains`) SOBREVIVE à edição no funil — o drawer preserva o operador do campo que já tem filtro e só deriva o default pro campo vazio
- botão da TELA abrindo o funil → `simpleFilter={{ open, onOpenChange }}`; com `open` presente a prop manda e o funil/X/Esc/backdrop só avisam. `onOpenChange` dispara nos dois modos (sem `open`, só observa). Nunca passe `open` sem `onOpenChange`: o drawer fica sem saída
- server mode tem DOIS caminhos e você escolhe um: `fetchData` (o DataTable dispara a request) ou **processingMode**`="server"` + `rows` + `rowCount` (a TELA dispara — use quando já existe react-query/SWR). Com `processingMode="server"` o DataTable NÃO fatia, NÃO ordena, NÃO filtra e NÃO busca: ele só emite `onPaginationModelChange`/`onSortModelChange`/`onFilterModelChange`/`onSearchChange` e espera `rows` novas. Sem `rowCount` o rodapé só conhece o lote ("1–N de N", sem página seguinte), e `paginationConfig.initialPageSize` TEM que ser o `pageSize` da API (o range é `page × pageSize`, não contagem do corpo). Passe `toolbar.enableRefresh: false` — o botão Refresh só fala com o `fetchData` (sem isso, `console.warn` em DEV). Com `fetchData` presente a prop é ignorada, e **não passe `rows` junto** (o CSV sairia com as rows locais sob o rótulo "Página atual"). ⚠️ O caso ESPELHADO — filtrar/buscar no servidor com paginação e ordenação locais — é válido e esta prop **não** atende: ela desliga os quatro juntos, e esse recorte sofre double-filter silencioso (pendência). ✅ Filtro/busca que zera o resultado dá "Nenhum dado encontrado" **com o botão de limpar filtros** nos três modos (corrigido na v0.71.0 — antes os dois caminhos de server diziam "Nenhum dado cadastrado" *sem* saída, que é falso e prende); sem filtro e total 0 segue "Nenhum dado cadastrado"
- server mode (`fetchData`) PISCA a cada troca de página — corpo e rodapé viram esqueleto. Em tela onde o usuário navega muito, passe **loadingMode**`="keep"`: as linhas anteriores ficam no lugar até a próxima página chegar, com régua de 3px na cor de marca no topo do cartão (o sinal pra quem ENXERGA) + `aria-busy` + live region `sr-only` avisando que estão defasadas e o range do rodapé escondido (só ele mentiria). A régua não esmaece as linhas de propósito — opacidade que se note rebaixa o contraste da célula abaixo do AA; pra outro sinal, leia **isKeepingPreviousRows** do contexto ou mire `[aria-busy="true"]` no CSS. A primeira carga cai no esqueleto sozinha; não alterne a prop por isso. Vale em client mode (`rows` + `loading`) também, mas aí quem guarda o lote anterior é a tela — zerar `rows` junto = esqueleto
- `fetchData` que REJEITA é silencioso e PERMANENTE: o loading desce, as linhas antigas ficam e o rodapé segue na página nova pra sempre. Passe **onError**`={(msg) => toast.error(msg)}` em TODA tabela com `fetchData` — o estado de erro na tela é seu (toast/banner/botão de tentar de novo via `ref.current.refresh()`); não existe `renderError`. O range do rodapé some sozinho enquanto a busca está falha, e volta na resposta seguinte
- linha expansível que não tem o que mostrar (sem filho, sem detalhe) → **isRowExpandable**`={(row) => row.itens > 0}`, NUNCA chevron que abre painel vazio. Recusar tira o chevron E o clique juntos (chevron inerte é pior que ausente: o usuário clica, nada acontece, e não sabe se é defeito). O espaço do chevron fica reservado, pro texto da coluna não dançar entre as linhas; linha já aberta que passa a ser recusada FECHA, e o id dela sobrevive pra reabrir se voltar a aceitar. Ausente = toda linha expande, como sempre
-->

Wrapper smart sobre `<TableToolbar>` + `<Table>` + `<FooterTable>` que orquestra **17 hooks SRP** (sort, filter, search, pagination, selection, visibility, density, processor, query, export, saved views, persistence, etc) e renderiza body com suporte a virtualização, agrupamento e expansão.

> **Princípio**: o DataTable é smart, mas cada primitive (Table, TableToolbar, FooterTable) é dumb e standalone. Veja `Table/USAGE.md` e `TableToolbar/USAGE.md` se quiser montar uma tabela custom fora do DataTable.

---

## Imports

```tsx
import {
  DataTable,
  type DataTableColumnDef,
  type DataTableRef,
  // builders pra reduzir boilerplate:
  textColumn,
  currencyColumn,
  dateColumn,
  statusColumn,
  actionColumn,
  // registry pra tipos custom:
  columnTypeRegistry,
  type ColumnTypeDefinition,
} from "@/components/ui/DataTable";
```

---

## Quick start — client mode (CRUD)

```tsx
interface Client {
  id: number;
  name: string;
  email: string;
  status: "active" | "inactive";
  value: number;
  createdAt: string;
}

// ⚠️ Nenhuma coluna fixa `width` de propósito: com `autoFit` (default) o DataTable
// mede o conteúdo e distribui o espaço. `width` aqui seria PISO, não trava — fixar
// em todas só desloca o ponto de partida do rateio. Trave uma coluna só quando
// precisar, com `width` + `maxWidth` iguais.
const columns = useMemo<DataTableColumnDef<Client>[]>(
  () => [
    textColumn<Client>("id", "ID"),
    textColumn<Client>("name", "Nome", { sortable: true }),
    { field: "email", headerName: "Email", type: "email" },
    currencyColumn<Client>("value", "Valor", { currency: "BRL" }),
    dateColumn<Client>("createdAt", "Criado em"),
    statusColumn<Client>("status", "Status", [
      { value: "active", label: "Ativo", color: "success" },
      { value: "inactive", label: "Inativo", color: "muted" },
    ]),
    actionColumn<Client>({
      getActions: ({ row }) => [
        { label: "Editar", onClick: () => editClient(row) },
        {
          label: "Excluir",
          onClick: () => removeClient(row),
          destructive: true,
        },
      ],
    }),
  ],
  [editClient, removeClient],
);

<DataTable<Client>
  rows={clients}
  columns={columns}
  toolbar={{ title: "Clientes", enableSearch: true, enableFilters: true }}
  paginationConfig={{ enabled: true, initialPageSize: 25 }}
  selectionConfig={{ enabled: true, enableGlobal: true }}
  onRowClick={(row) => router.push(`/clients/${row.id}`)}
/>;
```

> `columns` **deve** ser memoizado — o processor reage à identidade do array, não ao conteúdo.

---

## Capacidades

| Capability                      | Como ativar                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Sort multi**                  | `sortable: true` na coluna; toolbar Sort popover surge automaticamente                                                                                                                                                                                                                                                                                               |
| **Filter chip rápido**          | `enableColumnFilter: true` + `filterType: "text"\|"number"\|"date"\|"select"\|"multiSelect"\|"boolean"`                                                                                                                                                                                                                                                              |
| **Filter avançado (AND/OR)**    | Habilitado por default se houver coluna com `enableColumnFilter`                                                                                                                                                                                                                                                                                                     |
| **Filter chips placeholder**    | `showEmptyFilterChips={["status", "categoria"]}` — chips nativos visíveis desde o load inicial, mesmo sem valor preenchido (user clica e preenche)                                                                                                                                                                                                                   |
| **Destaque do chip aplicado**   | `highlightAppliedFilterChips` (`v0.71.0`+, default `false`) — o chip COM valor ganha borda sólida de marca e o valor em verde; o vazio continua tracejado. **Só vale com `showEmptyFilterChips` ligado**: é contra o chip vazio que o destaque contrasta. Sem chip vazio na barra ele não distingue nada e repinta tudo — por isso é opt-in                              |
| **Search global**               | `toolbar.enableSearch: true` (default). Client mode busca em todos os fields; server mode recebe `search` (debounced) + `searchField?` no `GridFetchParams`                                                                                                                                                                                                          |
| **Pagination**                  | `paginationConfig.enabled: true` (default)                                                                                                                                                                                                                                                                                                                           |
| **Selection (bulk)**            | `selectionConfig.enabled: true`                                                                                                                                                                                                                                                                                                                                      |
| **Visibility / pin / reorder**  | `toolbar.enableColumns: true` (default)                                                                                                                                                                                                                                                                                                                              |
| **Arrasto de cabeçalho (reordenar)** | Default ativo: arrastar o cabeçalho (mouse) ou Espaço/Enter + setas (teclado) reordena as colunas. `enableColumnReorder={false}` (`v0.72.0`+) desliga SÓ isso — use quando a ordem é decidida fora da grade (painel próprio, salvo por usuário). Independente de `toolbar.enableColumns`. Ver §`enableColumnReorder`.                                                             |
| **Density toggle**              | `toolbar.enableDensity: true` (default). Override items via `densityItems` prop                                                                                                                                                                                                                                                                                      |
| **Column types registry**       | `type: "currency"` etc — renderiza display + filter input via registry                                                                                                                                                                                                                                                                                               |
| **Formato de data**             | `type: "date"` → `14/03/2023` · `type: "datetime"` → `14/03/2023 09:30`. Outro formato? **`valueFormatter`** — ele vence o do tipo e vale na célula, no export e no clipboard. Não precisa de `render`. ⚠️ Até a v0.42.1 esses tipos formatavam **sem ano** ("14 de mar") e o `valueFormatter` **não alcançava a célula** (mudava só export/totalizador). |
| **Formato de número / moeda / %** | `type: "number"` → `1.234` · `type: "currency"` → `R$ 1.234,56` · `type: "percentage"` → `87%`. Outro formato (`1,2 mil`, sem centavos, `87 de 100`)? **`valueFormatter`** — vence o do tipo **e** o `typeOptions` dele (`currency`/`locale` na moeda, `decimals`/`locale` na porcentagem) e vale na célula, no export e no clipboard, igual ao de data. Devolver `""` deixa a célula vazia. ⚠️ Antes desta correção `number` e `currency` **ignoravam** o `valueFormatter` na célula (ele só mudava export/totalizador); o `percentage` ficou de fora dessa primeira rodada e só foi alinhado na **`v0.71.0`** — a partir dela os três se comportam igual. |
| **Rótulo "3 selecionados" do filtro** | `typeOptions: { countLabel: (n) => n + " usinas selecionadas" }` na coluna. Recebe a **contagem** e devolve o rótulo **inteiro** — mesma assinatura do `selectionConfig.countLabel` da barra de seleção, porque é o mesmo problema (texto fixo, em português, com gênero fixo: toda coluna de substantivo feminino nasce errada). Vale nas duas superfícies do filtro — **chip** aplicado e **campo** (funil + builder avançado) — e em **qualquer** tipo de coluna, inclusive `select`/`text`/custom. É **por coluna** de propósito: o substantivo é da coluna, não da tabela. Sem a chave, o texto é `N selecionados`, byte por byte. |
| **Unidade no número (`kWh`, `%`, `/mês`)** | `typeOptions: { suffix: " kWh" }` (e/ou `prefix`) em `type: "number"` ou `"currency"`. A unidade segue o número nas TRÊS superfícies que o usuário lê: **célula**, **chip** do filtro aplicado e **campo** onde ele digita (funil + builder avançado + popover do chip). A string entra **literal** — `" kWh"` dá "1.234 kWh", `"%"` dá "1.234%"; o espaço é seu. Faixa leva a unidade **uma vez**, no fim ("100 – 500 kWh"). Convive com `currency`/`locale`: o Intl formata, o afixo adorna. ⚠️ **`valueFormatter` vence e não concatena**, e é o único botão que alcança **export/clipboard** — o afixo fica na tela, o CSV sai com o número. É apresentação: ordenação e filtro seguem no número. |
| **Coluna de ações**             | `type: "actions"` + `getActions` (ou o builder `actionColumn`). **É o `type` que dá as 3 garantias** — última coluna, ancorada à direita, largura fixa. Coluna montada na unha com botões não recebe nenhuma delas. Ver §Coluna de ações abaixo.                                                                                                                        |
| **Inline edit**                 | `editable: true` na coluna + `onCellEditCommit`                                                                                                                                                                                                                                                                                                                      |
| **Read-more (Ler mais)**        | `readMore: true` na coluna (ou `{ lines?, label? }`) — trunca + popover com texto completo                                                                                                                                                                                                                                                                           |
| **Copy célula**                 | `copyable: true` na coluna (ou `{ value?, label? }`) — ícone copiar no hover + feedback "Copiado!" (~2s)                                                                                                                                                                                                                                                             |
| **Grab-to-scroll horizontal**   | **nativo (default `true`)** — arrastar o corpo (mouse/pen) rola lateralmente; `grabToScroll={false}` desliga                                                                                                                                                                                                                                                          |
| **Ações do cabeçalho (funil, menu, ícone)** | Cada uma tem o seu interruptor: **`enableHeaderFilter: false`** na coluna esconde SÓ o funil (o menu e o filtro em si seguem) · `enableColumnMenu: false` esconde o menu INTEIRO — Fixar e Ocultar vão junto, então **não use pra tirar só o funil** · **`showTypeIcons={false}`** (prop raiz) desliga o ícone do tipo. "Ordenar" só aparece no menu de coluna ordenável. Detalhe em §Cabeçalho |
| **Tela cheia (fullscreen)**     | `toolbar.enableFullscreen: true` — botão ⤢ na toolbar expande a tabela pra viewport inteira (Esc volta)                                                                                                                                                                                                                                                              |
| **Ações custom no toolbar**     | `toolbar.actions: ToolbarAction[]` — `button`/`dropdown`/`input` (ex.: seletor de período). Inline no desktop (entre Filtros e ⋯); no mobile colapsam num ⋯ próprio. Ver `<ToolbarActions>` no TableToolbar                                                                                                                                                          |
| **Server mode — o DataTable busca** | passe `fetchData` em vez de `rows`. Ele chama a sua função a cada mudança de pagination/sort/filter/search e renderiza a resposta                                                                                                                                                                                                                      |
| **Server mode — a TELA busca**  | **processingMode**`="server"` + `rows` + `rowCount`. As rows já são a página pronta: o DataTable **não** fatia, ordena, filtra nem busca — só emite `onPaginationModelChange`/`onSortModelChange`/`onFilterModelChange`/`onSearchChange` e espera `rows` novas. Use quando já existe react-query/SWR dono do fetch. Ver §Server mode |
| **Trocar de página sem piscar** | **loadingMode**`="keep"` — durante o refetch as linhas do resultado ANTERIOR ficam no lugar (corpo **e** rodapé), com `aria-busy` + live region `sr-only` avisando, e o range do rodapé escondido. Default `"skeleton"` = o de hoje. Na primeira carga, sem linha anterior, o `"keep"` cai no esqueleto sozinho. Ver §Estados                                        |
| **Saber que a busca falhou** | **onError**`={(msg) => …}` — dispara quando o `fetchData` rejeita (só a request corrente; nunca em client mode). Sem ela a falha é invisível e o rodapé fica mentindo pra sempre. O range do rodapé é escondido enquanto a busca está falha, sem prop. Ver §Estados |
| **Card responsivo (mobile)**    | `cardBreakpoint` (default 768). Abaixo desse valor o **default é tabela** (densidade > cards pra power user); o usuário alterna pra cards via toggle **"Exibição" (Linhas/Cards)** que aparece na ToolbarSettingsMenu (`mobileDisplayToggle`). `cardBreakpoint={false}` desabilita o card mode por completo.                                                         |
| **Toolbar responsiva (mobile)** | Em viewports `<md` (768px), controles secundários (sort / cols / density / refresh / view toggle / saved views / export / more menu) colapsam automaticamente num icon-button dropdown `...` via `ToolbarMobileDialog`. Search e Filter continuam sempre visíveis na linha principal. Comportamento built-in — sem prop necessária.                                  |
| **Virtualização**               | `virtualize: true` (+ `estimateRowHeight` / `overscan` opcionais)                                                                                                                                                                                                                                                                                                    |
| **Row grouping**                | `groupBy: "status"` (1 field na V1) + opcionais `renderGroupHeader`/`renderGroupContent` pra free-form                                                                                                                                                                                                                                                               |
| **Row expansion**               | `expandable: true` na coluna + `renderRowExpansion: ({ row }) => <Detail row={row} />`. Linha que não tem o que mostrar: `isRowExpandable: (row) => row.itens > 0` — tira chevron e clique juntos                                                                                                                                                                                                                                                                          |
| **Tree-data (hierarquia)**      | `getTreeDataPath: (row) => [...]` + `treeColumn: true` na coluna primária. Rows continuam FLAT; o path define a árvore. Pagination desliga automaticamente.                                                                                                                                                                                                          |
| **Saved views**                 | `savedViewsService` (use `savedViewsMockService` em dev)                                                                                                                                                                                                                                                                                                             |
| **State persistence**           | `persistId: "clients-table"` — workspace "Default" completo persiste em localStorage (sort, filter, search, page, density, column widths/pin/hide/order, viewMode, groupBy, expanded rows). Quando view custom está ativa, o snapshot da Default fica congelado — voltar para Default restaura tudo intacto. Limpeza manual via `ref.current.resetPersistedState()`. |
| **Auto-fit das colunas**        | `autoFit: true` (default) — observa container via ResizeObserver, mede conteúdo das primeiras N rows (canvas) e distribui a sobra. ⚠️ **`col.width` é PISO, não trava** — a coluna entra no rateio e cresce a partir dele (medido: pedir 80/240/280 num container de 1400px devolve 187/560/653). Pra travar de verdade: **`width` + `maxWidth` iguais**. Prefira não fixar `width`. `autoFit={false}` desliga (legacy). |
| **Resize manual de colunas**    | Default ativo em todas as colunas exceto `type: "actions"` ou `purpose: "selection"`. Drag handle aparece no edge direito do header. Limites hard `60–800px`; respeita `col.minWidth/maxWidth` quando definidos. Para desabilitar em uma coluna específica: `resizable: false`.                                                                                      |
| **Export**                      | `toolbar.enableExport: true` (CSV default com escopos all/filtered/selected) — formatos custom via `enableExport: { formats: [{ id, label, onSelect }] }`                                                                                                                                                                                                            |
| **View Kanban (board)**         | `viewMode="kanban"` (controlled) ou `defaultViewMode` (uncontrolled) + `kanbanConfig={{ groupByField, renderCard }}` — toggle table/kanban auto na toolbar. Com `groupBy` ligado, o board ganha **raias** por grupo (v0.70.0+)                                                                                                                                                                                                           |
| **View Lista (cards)**          | `viewMode="list"` + `listConfig={{ renderItem(row) }}` — toggle Tabela/Lista auto na toolbar; mesma toolbar, corpo vira `<List>`. `hierarchical: true` + `getTreeDataPath` = lista em árvore. Showcase `#/clients-list-view`                                                                                                                                            |
| **Totalizer row**               | `showTotalizers` na DataTable + `aggregate: "sum"` (+ `aggregateFormatter`) na coluna; server mode pode sobrescrever via `aggregateRow`                                                                                                                                                                                                                              |
| **Keyboard navigation**         | Auto — setas, Home/End, PgUp/PgDn no body                                                                                                                                                                                                                                                                                                                            |
| **Estados (vazio / carregando / sem resultado)** | Já vêm com default embutido; `loading: boolean` + `renderEmpty` / `renderLoading` / `renderNoResults` **substituem** (são `ReactNode`, não função). Ver §Estados abaixo                                                                                                                                                                       |

---

## Receitas comuns

### Estados: vazio, carregando, sem resultado

As três telas que aparecem quando não há linha pra mostrar. **Os três já têm default do
DS** — você só passa a prop pra substituir 100% do slot:

| Prop | Dispara quando | Default embutido |
|---|---|---|
| `renderLoading` | `loading` é `true`, ou um `fetchData` está em vôo | `<DataTableLoading />` — esqueleto com a silhueta da tabela (não é spinner) |
| `renderEmpty` | o dataset não tem **nenhum** registro | `<DataTableEmpty />` — ilustração + título + descrição + ação opcional |
| `renderNoResults` | há linhas, mas **filtro/busca zerou** o resultado | `<DataTableNoResults />` com **`onClearFilters` já cabeado** pelo DataTable (limpa `filterModel` + `search`) |

```tsx
<DataTable
  rows={rows}
  columns={columns}
  loading={isFetching}                 // prop SEPARADA, boolean
  renderLoading={<MeuSkeleton />}      // ReactNode — não é função, não recebe props
  renderEmpty={<EmptyState title="Nenhum cliente ainda" action={<Button>Novo</Button>} />}
  renderNoResults={<EmptyState title="Nada encontrado" description="Ajuste os filtros." />}
/>
```

⚠️ **Empty ≠ NoResults, e trocar os dois é o erro comum.** "Não existe nada ainda" pede
CTA de **criar**; "seu filtro não achou" pede **limpar filtro** — e nesse segundo caso o
default já entrega o botão certo, cabeado. Substituir por um `EmptyState` genérico
**perde** esse wiring: se for substituir o `renderNoResults`, cabeie você mesmo o clear.

#### `loadingMode` — manter as linhas em vez de piscar (v0.71.0)

Em server mode, **cada troca de página troca o corpo inteiro pelo esqueleto** e volta — é
o default, e é o "pisca". **loadingMode** escolhe o que aparece durante o vôo:

| valor | corpo | rodapé | sinal |
|---|---|---|---|
| `"skeleton"` (default) | esqueleto | esqueleto | o próprio esqueleto, que é `role="status"` — montá-lo **anuncia** o carregamento |
| `"keep"` | as linhas do resultado **anterior** | o rodapé real e navegável, **sem o texto do range** | régua de 3px na cor de marca no topo do cartão **+** `aria-busy` na raiz **+** live region `sr-only` que anuncia "as linhas são do resultado anterior" e **cala** na resposta |

```tsx
<DataTable
  fetchData={fetchClients}
  columns={columns}
  loadingMode="keep"   // omitir = "skeleton" = o de sempre
/>
```

Três coisas que decidem o uso:

- **A primeira carga não tem linha anterior**, e corpo vazio seria pior que esqueleto —
  então `"keep"` **cai no esqueleto sozinho** nesse caso (e em qualquer refetch depois de
  uma resposta sem linhas). Não alterne a prop por causa disso.
- **O rodapé acompanha o corpo, de propósito.** O esqueleto do rodapé existe pra não
  mostrar "1 página" enquanto não há total — com linhas mantidas há total anterior, e
  piscar só o rodapé tiraria da mão do usuário o controle que ele acabou de clicar.
- ⚠️ **O rodapé é otimista — mas só o range mentiria, e ele sai.** `page` e os botões
  mudam no clique, as linhas só na resposta. Setas e números continuam **verdade**: dizem
  pra onde o clique leva. O **texto** "76–100 de 100" é que afirmaria algo falso sobre o
  corpo (as linhas são 1–25), então ele é escondido durante o vôo e volta na resposta.
  Nada a configurar — o DataTable passa `hideRange` ao `FooterTable` sozinho.
- **Quem ENXERGA também recebe um sinal: uma régua de 3px na cor de marca** no topo do
  cartão, enquanto as linhas são do lote anterior. Nasce junto com `"keep"` — não há
  segunda prop: ela só aparece quando há linha defasada na tela, e isso **só acontece**
  com `loadingMode="keep"`, que já é opt-in. Quem não passa a prop não vê diferença
  nenhuma, byte por byte.
  ⚠️ **Ela não esmaece as linhas, e isso é medido, não gosto.** `opacity` no corpo mexe no
  contraste de texto que o DS não escreve (a célula vem do seu `render`): no tema claro,
  o piso pra `text-fg-muted` — que é o VALOR da célula num `type: "date"` — continuar AA
  é opacidade **0,88** (0,80 já dá 3,83:1). Esmaecer 12% não é sinal; o que é sinal
  reprova. A régua mede 5,06:1 (claro) e 7,63:1 (escuro) contra `bg-bg-table`, acima do
  piso de 3:1 de objeto gráfico, e não toca em texto nenhum. Também não é `disabled`: sem
  `pointer-events-none`, a linha defasada continua clicável e selecionável.
- **Quer outro sinal?** Duas rotas, as duas sem fork do componente. **CSS:** `className` e
  o `aria-busy` caem no MESMO elemento, então
  `.minha-tabela[aria-busy="true"] [role="grid"]::before { display: none }` apaga a régua
  e `…[aria-busy="true"] [role="rowgroup"] { opacity: .6 }` põe o esmaecimento no lugar
  (assumindo o custo de contraste acima). **React:** `useDataTableContext()` passou a
  expor **isKeepingPreviousRows** — um componente seu dentro da tabela (célula, toolbar
  slot) lê a flag e desenha o que quiser.
- **O anúncio não é o `aria-busy`.** `aria-busy` **anota** o container (quem navegar até
  lá descobre); quem **anuncia** é uma live region `sr-only` montada junto com a prop.
  Isso existe porque no modo default quem avisa é o próprio esqueleto (`role="status"`):
  sem a live region, o `"keep"` daria **menos** sinal ao leitor de tela justamente no
  caminho em que a tela mais engana — linha velha com cara de atual.
- `renderLoading` continua valendo — mas só **quando o esqueleto aparece**. Com `"keep"` e
  linhas anteriores na mão, nada substitui o corpo, então o seu slot não renderiza nesse
  instante (ele volta na primeira carga, onde o esqueleto é o que aparece).

Em server mode o dado **nunca** foi descartado: `useDataTableQuery` não limpa `data`/`total`
ao disparar a request (nem no `catch`). O que mudou é o render parar de jogá-lo fora.

#### `onError` — quando o `fetchData` rejeita (v0.71.0)

**O rodapé otimista acima é transitório. Numa falha, ele era DEFINITIVO.** Quando o
`fetchData` rejeita, o loading desce, as linhas da página anterior ficam, o rodapé fica na
página nova — e nada mais muda, porque não há próxima resposta pra corrigir o estado. Até a
`v0.71.0` isso acontecia **em silêncio**: o erro era guardado e ninguém o lia.

```tsx
<DataTable
  fetchData={fetchClients}
  onError={(msg) => toast.error(`Não foi possível carregar: ${msg}`)}
  columns={columns}
/>
```

- **O estado de erro na tela é seu.** O DS avisa; o toast, o banner ou o botão de tentar de
  novo (`ref.current.refresh()`) você compõe. **Não existe** um `renderError` ao lado de
  `renderEmpty`/`renderNoResults` — de propósito: o DS entrega a peça e o ponto de
  extensão, não uma variante pra cada forma de mostrar falha.
- **O que o DS faz sozinho, sem prop:** esconde o **texto do range** do rodapé enquanto a
  última busca está falha, pelo mesmo motivo (e mecanismo) do `"keep"` — ele seria a única
  afirmação falsa sobre o que está na tela. Os controles ficam; o range volta na primeira
  resposta que chegar.
- ⚠️ **Só dispara pela request CORRENTE.** Uma request superada por outra mais nova é
  descartada pelo guard de corrida antes de chegar aqui, então trocar de página rápido (ou
  abortar a anterior) não vira aviso falso. Em client mode nunca dispara.

**Em client mode (`rows` + `loading`) a prop vale igual** — mesma tabela, mesmo
`aria-busy`, mesmo rodapé. ⚠️ **Com uma diferença que decide o uso: aqui quem preserva o
resultado anterior é VOCÊ, não o DS.**

```tsx
// ✅ as linhas antigas ficam na tela enquanto o novo lote não chega
<DataTable rows={dadosAnteriores} loading={isFetching} loadingMode="keep" … />

// ❌ zerar `rows` junto com o loading = não há o que manter → cai no esqueleto
<DataTable rows={[]} loading={isFetching} loadingMode="keep" … />
```

O guard é "existe linha pra manter?", não "o modo é server?" — então `rows` vazio tem
exatamente o mesmo efeito que a primeira carga do server mode. Com `react-query`/SWR, é o
que `placeholderData` / `keepPreviousData` já fazem pra você.

### Coluna de ações (editar / excluir / "…")

**Use `type: "actions"`.** É o `type` — não a posição no array, não `pinned` — que liga as
três garantias, todas resolvidas no `use-data-table-columns.ts`:

1. **Vai pro fim** da tabela, mesmo se você declarar a coluna no meio do array.
2. **Ancora à direita** (`pinned: "right"` implícito) — fica visível com scroll horizontal.
   Passar `pinned: "right"` na mão é redundante.
3. **Não entra no rateio do autoFit** — largura fixa, não estica junto das outras.

```tsx
// builder (recomendado) — `field`/`headerName`/`type`/`pinned` já vêm certos
actionColumn<Client>({
  getActions: ({ row }) => [
    { id: "edit", label: "Editar", icon: <Pencil />, onClick: () => edit(row) },
    { id: "del", label: "Excluir", icon: <Trash2 />, destructive: true, onClick: () => del(row) },
  ],
}),
```

⛔ **Montar a coluna na unha perde as três.** `{ field: "acoes", headerName: "Ações",
render: () => <><Button/><Button/></> }` não tem `type`, então: não vai pro fim, não ancora,
**e entra no rateio** — medido, uma coluna assim com `width: 120` num container de 1400px
termina com **220px**, e o conteúdo alinhado à esquerda deixa os botões ~100px longe da
borda. É o sintoma "o botão de ação ficou no meio da tabela". Se precisa de render próprio,
mantenha `type: "actions"` e use `getActions` — `customColumn` **não** serve pra isso.

#### Quantas ações aparecem inline

| ações visíveis na row | render | largura |
|---|---|---|
| 1 | 1 ícone, sem "…" | 44px |
| 2 | 2 ícones | 74px |
| 3 | 3 ícones | 104px |
| **4+** | **só o "…"**, todas dentro | 44px |
| qualquer nº, com `showInMenu` em algum item | **o seu split**, sem limite | derivada |

O corte em 3 é a **capacidade geométrica** da coluna, não preferência: a célula usa
`px-pad-md` na variante `actions` (8×2 — sobrescreve o `px-pad-2xl` das outras) + ícone
`icon-2xs` (28px) + gap `gp-2xs` (2px) → `largura = 30n + 14`. Quatro ícones pedem 134px,
contra os 120 que a coluna sempre teve. Antes da v0.42.0 a largura era 120px **fixos** pra
qualquer quantidade: 1 ação reservava espaço pra 3, e 4 ícones vazavam a coluna.

Pra forçar um split diferente, marque `showInMenu: true` nos itens que devem ir pro menu —
isso desliga o automático e respeita você integralmente, inclusive com 5 ícones inline.

`hidden` é resolvido **por row antes de contar**: uma row com 4 ações onde uma está oculta
volta a renderizar 3 ícones inline. A largura reservada é o **máximo** entre as rows
amostradas, senão a row mais completa ficaria cortada.

**Largura:** `col.width` > `col.minWidth` > derivada da contagem. ⚠️ Até a v0.42.0 o
`col.width` era **ignorado** nesta coluna (só `minWidth` funcionava) — se você tem
`actionColumn({ width: 64 })` em código antigo, ele passa a valer de verdade agora, e 64px
comporta **1** ícone.

### Server mode (refetch async + paginação remota)

```tsx
const fetchData = useCallback(
  async ({ pagination, sort, filters, search }: GridFetchParams) => {
    const res = await api.get("/clients", {
      params: serialize({ pagination, sort, filters, search }),
    });
    return { data: res.data.items, total: res.data.total }; // GridFetchResult<T>
  },
  [],
);

<DataTable<Client>
  fetchData={fetchData}
  columns={columns}
  toolbar={{ enableSearch: true, enableFilters: true }}
  paginationConfig={{ enabled: true, initialPageSize: 25 }}
/>;
```

`fetchData` é re-disparado quando muda `pagination | sort | filter | search`. Use ref/AbortController interno se precisar cancelar. Loading state é managed pelo controller: **por default corpo e rodapé viram esqueleto** a cada refetch — é isso que faz trocar de página "piscar". Pra manter as linhas da página anterior até a próxima chegar, veja **loadingMode** em §Estados.

#### O outro caminho: `processingMode="server"` (a TELA busca)

São **dois** caminhos de server mode, e o consumidor escolhe um:

| | quem dispara a request | quando usar |
|---|---|---|
| `fetchData` | o DataTable | a tela não tem camada de dados própria |
| **processingMode**`="server"` + `rows` | a tela | já existe `react-query`/SWR/RTK-Query dono do fetch, com cache, invalidação e `placeholderData` |

```tsx
const { data, isFetching } = useQuery({
  queryKey: ["clients", paginationModel, sortModel, filterModel, search],
  queryFn: () => api.get("/clients", { params: { paginationModel, sortModel, filterModel, search } }),
  placeholderData: keepPreviousData,
});

<DataTable<Client>
  rows={data?.items ?? []}
  rowCount={data?.total ?? 0}
  processingMode="server"
  loading={isFetching}
  loadingMode="keep"
  columns={columns}
  paginationModel={paginationModel} onPaginationModelChange={setPaginationModel}
  sortModel={sortModel}             onSortModelChange={setSortModel}
  filterModel={filterModel}         onFilterModelChange={setFilterModel}
  search={search}                   onSearchChange={setSearch}
  paginationConfig={{ initialPageSize: 25, pageSizeOptions: [25] }}
  toolbar={{ enableRefresh: false }}
/>
```

⚠️ **A prop desliga mais do que o nome diz, e é de propósito.** `"server"` pula o pipeline
local **inteiro** — filtro, busca, ordenação **e** o slice. Desligar só o slice seria pior
que não ter a prop: uma tabela que pagina no servidor e continua ORDENANDO o lote recebido
ordena 25 linhas como se fossem as 1.000, e o filtro local apaga linhas que o `rowCount`
continua contando (o corpo mostra 7, o rodapé diz "1–25 de 1.000", e nada na tela diz qual
dos dois está errado). Fronteira de página só existe sobre um conjunto já filtrado e já
ordenado — por isso é **uma** flag, e não três. É o mesmo que `fetchData` sempre significou
aqui.

Quatro coisas que mudam de dono junto com o processamento:

- **`rowCount` vira obrigatório na prática.** Sem ele o rodapé só conhece o lote que recebeu
  ("1–N de N") e não oferece página seguinte. Em client mode puro ele continua **ignorado**.
- **O `pageSize` da tabela tem que ser o da sua API.** O texto do range é aritmética sobre
  `page × pageSize`, nunca uma contagem do corpo: `initialPageSize: 25` com um lote de 10
  escreve "1–25" sob 10 linhas. Declare `pageSizeOptions` só com valores que a API aceita.
- **O botão Refresh e o `ref.current.refresh()` só falam com o `fetchData`.** Quem recarrega
  aqui é a tela — passe `toolbar.enableRefresh: false` e exponha o seu próprio, ou use
  `toolbar.customLeft`. Sem isso sai `console.warn` em DEV: um botão que gira e não
  recarrega é pior que um ausente, porque o usuário conclui que o dado está atualizado.
- **O export "Todos" vira "Página atual"** sozinho: o DataTable só tem o lote na mão, e
  prometer o conjunto inteiro seria mentira.

⚠️ **Três limites conhecidos deste modo — leia antes de abrir bug:**

1. **O caso ESPELHADO não é atendido.** Filtrar e buscar no servidor mantendo paginação e
   ordenação locais é legítimo e comum, e `processingMode="server"` **não serve**: ele
   desliga os quatro de uma vez. Pior, esse recorte sofre hoje um **double-filter
   silencioso**, com ou sem a prop — quem passa `filterModel` controlado e `rows` já
   filtradas vê o `applyFilters` local rodar de novo sobre o lote. É no-op quando as
   semânticas coincidem e **perde linha** quando divergem (busca de banco
   acento-insensível, collation ≠ `localeCompare`, campo que a coluna não declara virando
   `undefined`). Pendência conhecida; não há flag.
2. ~~**Filtro que zera o resultado mostra o estado vazio errado.**~~ **Corrigido na `v0.71.0`**
   — os três modos dão o mesmo vazio: "Nenhum dado encontrado" **com o botão de limpar
   filtros**. Até então, nos dois caminhos de server o total ia a 0, o `isDataEmpty` vencia
   o `isNoResults` e a tela afirmava "Nenhum dado cadastrado" — *"não existe nada"*, falso
   — **sem a saída de limpar**, justamente quando ela é mais necessária (L-070). A causa:
   em server o total é o de DEPOIS do filtro, e não distingue "não existe" de "não casou".
   ⚠️ **Mudou o `fetchData` também**, de propósito. Sem filtro e total 0, segue "Nenhum
   dado cadastrado" nos três — esse é verdadeiro. Se você contornou isto alternando
   `renderEmpty` pelo `filterModel`, o contorno virou redundante (não quebra; o seu
   `renderEmpty` só deixa de aparecer no caso filtrado, que agora cai no `renderNoResults`).
3. **Não passe `rows` junto com `fetchData`.** O rótulo do export vira "Página atual" nos
   dois, mas o `exportCsv("all")` lê `props.rows` — com os dois presentes, o corpo mostra a
   resposta do servidor e o CSV sai com as `rows` locais. Defeito pré-existente do
   `fetchData`, em pendência.

Com `fetchData` presente a prop é **ignorada** — `fetchData` vence `rows`, e é sobre `rows`
que ela manda. Os dois não se somam. Demo ao vivo: **Example: Server por rows**
(`#/clients-server-rows`), ao lado do **Example: CRUD Server** (`#/clients-crud-server`), que
é o mesmo dado pelo caminho do `fetchData`.

### Inline edit (commit no submit / Enter)

```tsx
const columns: DataTableColumnDef<Client>[] = [
  { field: "name", headerName: "Nome", editable: true, sortable: true },
  // ...
];

<DataTable<Client>
  rows={clients}
  columns={columns}
  onCellEditCommit={async ({ id, field, value, oldValue, row }) => {
    await api.patch(`/clients/${id}`, { [field]: value });
    refreshClients();
  }}
/>;
```

Double-click numa cell `editable` → input inline; Enter commita; Esc cancela; loading bloqueia outras edições.

### Mobile auto-switch para card

Por default, viewports `< 768px` rendem cada row como `<TableCardRow>` no lugar de `<TableRow>`. O toolbar (search/filter/sort) e o footer (paginação) continuam intactos — só o body que troca.

```tsx
<DataTable<Client>
  rows={clients}
  columns={columns}
  cardBreakpoint={768} // default — abaixo deste pixel, vira card
  // cardBreakpoint={false} // desabilita o auto-switch (mantém table sempre)
  // cardBreakpoint={640}   // breakpoint custom
/>
```

**Mapeamento automático das colunas → card:**

- Coluna `isPrimary: true` (ou primeira coluna não-actions) → vai pro **header** do card como título
- Coluna `type="actions"` → vai pro **headerActions** (canto sup. direito)
- Checkbox de selection → vai pro header (esquerda do título)
- Demais colunas visíveis → viram `items` label/value no body do card

**Pra eleger qual coluna é o título do card:**

```tsx
const columns = [
  { field: "id", headerName: "ID", ... },
  { field: "name", headerName: "Nome", isPrimary: true, ... }, // ← vira título do card
  // ...
];
```

**Degradações intencionais no card mode** (silenciosas — não quebram):

- Virtualização desligada (renderiza `rowsToRender` integral, paginação ainda limita)
- Row expansion / Inline editing / Column resize → desativados (sem sentido em card vertical)
- Group rows → ainda não suportadas (TODO futuro)

### Virtualização (10k+ linhas)

```tsx
<DataTable<Client>
  rows={tenThousandClients}
  columns={columns}
  virtualize
  estimateRowHeight={56} // opcional — default deriva da density (40/56/64)
  overscan={10} // opcional — rows extras fora da viewport
  paginationConfig={{ enabled: false }} // virtualização geralmente exclui paginação
/>
```

Usa `@tanstack/react-virtual`. Sticky header e seleção mantêm-se. Performance fica linear até ~100k rows. Requer container com altura definida (`flex-1 min-h-0` ou height fixa).

### Row grouping

```tsx
<DataTable<Client>
  rows={clients}
  columns={columns}
  groupBy="status" // controlled (string, 1 field na V1) — ou defaultGroupBy uncontrolled
  onGroupByChange={setGroupBy}
  // Default (sem overrides): header column-aligned com chevron + label + count + subtotals.
  // Free-form: passe os 2 overrides abaixo.
  renderGroupHeader={({ group, toggle }) => (
    <span onClick={toggle}>
      {group.label} ({group.count})
    </span>
  )}
  renderGroupContent={({ group }) => <CardsGrid rows={group.rows} />}
/>
```

Pagination é desligada **automaticamente** quando `groupBy` está ativo. Sem os overrides, o default é column-aligned (mantém grid layout); com `renderGroupHeader`/`renderGroupContent`, o grupo vira free-form (full-width, ideal pra hierarquias complexas). Referência: `src/preview/pages/ClientsGroupedPreview.tsx` (2 modos).

### Row expansion (painel detalhe)

```tsx
const columns = [
  { field: "id", headerName: "ID", expandable: true }, // ← chevron + click trigger
  // ...
];

<DataTable<Client>
  rows={clients}
  columns={columns}
  renderRowExpansion={({ row }) => <ClientDetailPanel client={row} />}
  singleExpand // opcional — default false (múltiplas rows abertas)
  // opcional — quais linhas aceitam expandir. Ausente = todas (comportamento de sempre)
  isRowExpandable={(row) => row.contratos > 0}
/>;
```

O chevron aparece na coluna marcada `expandable: true`. Controlled opcional via `expandedRowIds` + `onExpandedRowIdsChange` (ou `defaultExpandedRowIds` uncontrolled). Mutuamente exclusivo com `groupBy` (groupBy tem precedência). Referência: `src/preview/pages/ClientsExpandablePreview.tsx`.

#### `isRowExpandable` — linha que não tem o que mostrar (v0.71.0)

| | sem a prop (default) | linha que o predicado RECUSA |
|---|---|---|
| chevron | aparece | **não aparece** — no lugar dele, espaçador do mesmo tamanho |
| clique na célula | abre/fecha o painel | **nada** de expansão; o clique vira clique de linha e chega no `onRowClick` |
| `aria-expanded` / `data-expandable` | na célula | **ausentes** — nada promete expansão ao leitor de tela |
| linha já aberta que passa a ser recusada | — | **fecha** |

- **Recusar tira o chevron E o clique, sempre juntos.** Chevron que não faz nada é pior que chevron ausente: o usuário clica, nada acontece, e não sabe se é defeito ou se não há nada ali.
- **O espaço do chevron fica reservado** na linha recusada, pra o texto da coluna não dançar entre linhas que expandem e linhas que não. Mesma escolha que o tree-data já faz pro nó-folha.
- **Linha aberta que passa a ser recusada fecha sozinha** — o predicado lê os dados da row, então a recusa pode chegar depois da expansão (o item foi excluído, o lote foi refetchado). Manter o painel aberto sem chevron pra fechá-lo é o estado que apaga a própria saída (L-070). O id **continua** no `expandedRowIds`: se a linha voltar a aceitar, ela reabre onde estava.
- ⚠️ **Teclado**: a expansão nunca foi operável por teclado — a célula gatilho é uma `div` com `onClick`, não um `button` (diferente do chevron do tree-data, que é `button` focável). A prop não muda isso em nenhum dos dois sentidos; só garante que a célula recusada não **anuncie** expansão que não existe. Pendência conhecida, fora desta prop.
- Só vale pra row-expansion. Em `groupBy` e `getTreeDataPath` quem decide o chevron é a hierarquia.

### Tree-data (hierarquia multi-nível)

Hierarquia tipo AG Grid: cada linha continua **FLAT** em `rows` e o **caminho** (`getTreeDataPath`) define a árvore. O DataTable reconstrói os níveis a partir dos caminhos e renderiza indentação + chevron na coluna primária.

```tsx
const columns = [
  { field: "name", headerName: "Licenciado", treeColumn: true }, // ← coluna primária da árvore
  // ...
];

// O path sobe a cadeia de patrocinador até a raiz: ["L-001", "L-010", "L-100"]
const byId = new Map(rows.map((r) => [r.id, r]));
const getTreeDataPath = (row: NetworkRow): string[] => {
  const path: string[] = [];
  let cur: NetworkRow | undefined = row;
  while (cur) {
    path.unshift(cur.id);
    cur = cur.parentId ? byId.get(cur.parentId) : undefined;
  }
  return path;
};

<DataTable<NetworkRow>
  rows={rows} // ← FLAT (não aninhadas)
  columns={columns}
  getRowId={(r) => r.id}
  getTreeDataPath={getTreeDataPath}
  treeData={{
    defaultExpanded: true, // árvore começa aberta (default true)
    showDescendantCount: true, // mostra "(N)" descendentes ao lado do nome
  }}
/>;
```

Regras:

- `getTreeDataPath(row)` retorna o array do caminho (`[raiz, ..., self]`). Linhas com path vazio são ignoradas da árvore.
- Se **nenhuma** coluna marcar `treeColumn: true`, o DataTable usa a primeira coluna não-`actions`.
- Estado de expansão reusa a máquina de row-expansion (`expandedRowIds` / `defaultExpandedRowIds` / `onExpandedRowIdsChange`). O Set guarda os ids que **divergem** do `defaultExpanded`.
- **Pagination desliga automaticamente** (paginar cortaria ramos). Não suportado em server mode — passe todas as rows do escopo + `virtualize` se necessário.
- Precedência quando mais de um modo é passado: `groupBy` > `getTreeDataPath` > `renderRowExpansion`.
- Search/sort operam sobre as rows; a árvore é reconstruída do resultado.
- **Expand-all / collapse-all** programático via imperative ref: `ref.current.expandAllTree()` / `ref.current.collapseAllTree()` (ver seção [Imperative ref](#imperative-ref)). No-op fora do modo tree-data. Respeita `treeData.defaultExpanded` e opera sobre todas as rows pós-filtro/sort. O DS não embute botões na toolbar — o consumer fia os botões e chama via ref.

```tsx
const tableRef = useRef<DataTableRef>(null);

<button onClick={() => tableRef.current?.expandAllTree()}>Expandir tudo</button>
<button onClick={() => tableRef.current?.collapseAllTree()}>Recolher tudo</button>

<DataTable<NetworkRow> ref={tableRef} getTreeDataPath={getTreeDataPath} /* ... */ />
```

Referência: `src/preview/pages/ClientsTreePreview.tsx`.

### Polish de célula — Read-more (Ler mais)

Trunca conteúdo longo e abre o texto completo num popover ao clicar em "Ler mais". Equivalente DS do `ReadMoreCell` legado (que usava tooltip).

```tsx
const columns = [
  // 1 linha + reticências + gatilho "Ler mais" (default)
  { field: "obs", headerName: "Observação", readMore: true },
  // N linhas antes de truncar + label custom
  {
    field: "bio",
    headerName: "Bio",
    readMore: { lines: 2, label: "Ver tudo" },
  },
];
```

- `readMore: true` → 1 linha, label "Ler mais". `readMore: { lines?, label? }` customiza.
- Desativa o `ellipsis` da cell automaticamente (a add-on gerencia o próprio truncate).
- Aplica-se ao render default **ou** ao `render` custom (o nó é envolvido). Ignorado em `type: "actions"`, células em edição e na coluna primária de tree-data.
- O texto do popover deriva do `valueFormatter`/`formatValue`/value (string) — pra HTML rico, passe um `render` que retorna o nó; ele é exibido no popover.

### Polish de célula — Copy (copiar valor)

Ícone de copiar revelado no hover/foco da célula, com feedback "Copiado!" por ~2s. Usa `navigator.clipboard` — **sem dependência nova**.

```tsx
const columns = [
  // copia o texto renderizado da célula
  { field: "email", headerName: "E-mail", copyable: true },
  // copia um valor derivado da row (ex: id puro) + aria-label custom
  {
    field: "doc",
    headerName: "CPF",
    copyable: { value: (row) => row.cpfRaw, label: "Copiar CPF" },
  },
];
```

- `copyable: true` → copia o texto da célula. `copyable: { value?, label? }` customiza: `value` aceita string ou `(row) => string`; `label` é o aria-label/title do botão.
- O ícone só aparece no hover/foco (não polui a célula). O click não dispara `onRowClick`/seleção.
- `readMore` tem precedência: se ambos forem definidos na mesma coluna, vale `readMore`.

### Grab-to-scroll horizontal

Arrastar o corpo da tabela (mouse/pen) pra rolar lateralmente — equivalente ao `useGrabToScroll` legado.

```tsx
{/* nativo — nada a fazer; pra desligar: */}
<DataTable<Client> rows={clients} columns={columns} grabToScroll={false} />
```

- Prop raiz `grabToScroll: boolean` — **nativo, default `true`** (todas as tabelas já vêm com ele; passe `false` pra desabilitar).
- Um arrasto só inicia após ~6px de movimento → clique/seleção de célula preservados; o clique pós-arrasto é suprimido.
- **Scroll por roda do mouse permanece intacto.** Pulado em touch (scroll nativo já funciona) e em alvos interativos (botões, inputs, células editáveis/expansíveis/de seleção/ações).
- **O cursor `grab` só aparece quando há overflow** — tabela que cabe na tela não mostra a mãozinha, e volta a mostrar se uma coluna crescer, a view trocar ou o container encolher (re-medido por `ResizeObserver`). Até 2026-08-21 a mãozinha era incondicional e prometia um gesto que o handler recusava: se você viu isso num projeto, é versão anterior.

### Tela cheia (fullscreen)

Toggle ⤢ na toolbar expande a DataTable pra ocupar a viewport inteira; segundo clique ou **Esc** volta.

```tsx
<DataTable<Client>
  rows={clients}
  columns={columns}
  toolbar={{ enableFullscreen: true }}
/>
```

- `toolbar.enableFullscreen: true` (default `false`) renderiza o tool button entre Filtros e Configurações.
- O container raiz vira overlay `fixed inset-0` (z-index `--z-index-modal`) com bg do canvas. Estado interno uncontrolled.

### View Kanban (table ⇄ board)

```tsx
<DataTable<Client>
  rows={clients}
  columns={columns}
  defaultViewMode="kanban" // uncontrolled — ou viewMode + onViewModeChange (controlled)
  kanbanConfig={{
    groupByField: "status", // valor do field define a coluna do board
    renderCard: ({ row }) => ({
      // slots do card — id/columnId são derivados automaticamente
      title: row.name,
      subtitle: row.email,
      value: formatBRL(row.value),
    }),
    enableDnD: true,
    onCardMove: (cardId, from, to) => patchStatus(cardId, to),
  }}
/>
```

Quando `viewMode`/`defaultViewMode` + `kanbanConfig` estão definidos, a toolbar auto-renderiza o segmented table/kanban (override/esconda via `toolbar.viewToggle`). Filter/search/sort/selection continuam aplicados às rows; paginação, density toggle e columns popover são desligados automaticamente no board. `kanbanConfig.columns` (opcional, `KanbanColumn[]`) fixa ordem/label/dotColor das colunas — sem ele, as colunas derivam dos valores únicos de `groupByField`. Outras opções do `kanbanConfig`: `renderCardContent` (override total do miolo do card), `getCardMenuItems`/`getColumnMenuItems` (menus "⋯"), `onAddCard`/`onAddInFooter`, `emptyLabel`/`addLabel`.

#### Raias no board — o `groupBy` é o segundo eixo

⚠️ **Mudança de comportamento na v0.70.0 pra quem já combina `groupBy` com a view
kanban.** Antes o board ignorava o `groupBy` e saía plano; agora ele vira **raia**
(swimlane) dentro de cada coluna. Mesmo estado, dois renders: na tabela o `groupBy`
agrupa linhas, no board agrupa cards.

```tsx
<DataTable
  groupBy="epico"              // ⬅️ na tabela agrupa linhas; no board vira raia
  viewMode="kanban"
  kanbanConfig={{
    groupByField: "status",    // continua definindo as COLUNAS
    renderCard: ({ row }) => ({ title: row.name }),
    ungroupedLaneLabel: "Sem épico",   // ou `null` pra esconder a raia dos soltos
  }}
/>
```

Por que reusar o `groupBy` em vez de um field próprio do `kanbanConfig`: ele **já é
estado do componente** — entra no `persistId`, entra nas saved views e sobrevive à troca
de view, de graça. Um field paralelo seria um quarto conceito de agrupamento num
componente que já tem três (`groupBy` > `getTreeDataPath` > `renderRowExpansion`), com
estado de colapso próprio e fora das views salvas.

Regras que valem a pena saber antes de ligar:

| | |
|---|---|
| **sem `groupBy`** | board plano, exatamente como antes — o recurso é aditivo |
| **`groupBy` igual ao `groupByField`** | ignorado: daria uma raia por coluna com todos os cards dela |
| **row sem valor no `groupBy`** | cai na raia sintetizada, sempre por último. Rótulo em `ungroupedLaneLabel` (default `"Sem grupo"`); `null` esconde |
| **rótulo da raia** | é o valor cru do field. Precisa de código/progresso na raia? Use o `<Kanban>` direto com `groups` |
| **arrastar** | o card muda de COLUNA, nunca de raia — trocar de grupo é decisão de domínio, não gesto de board |
| **recolher** | vale pra todas as colunas ao mesmo tempo (a raia é uma faixa horizontal, não um bloco por coluna) |

Detalhe do contrato da raia (expansão controlada, `notice`, o que o `<Kanban>` faz com
`groups`): `src/components/ui/Kanban/USAGE.md` §Raias.

### View Lista (table ⇄ list)

```tsx
<DataTable<Client>
  rows={clients}
  columns={columns}
  viewMode={viewMode}            // "table" | "list" | "kanban"
  onViewModeChange={setViewMode} // ou defaultViewMode (uncontrolled)
  listConfig={{
    renderItem: (row, { depth }) => (
      <div className="flex w-full items-center gap-gp-lg">
        <Avatar size="md" colorHex={row.avatarColor}>{row.initials}</Avatar>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-body-md font-semibold">{row.name}</span>
          <span className="truncate text-caption-md text-fg-muted">{row.email}</span>
        </div>
        <Chip color="success" variant="soft" size="sm" shape="pill">Ativo</Chip>
      </div>
    ),
    // hierarchical: true,  // + getTreeDataPath → lista em ÁRVORE (conectores)
    // getMenuItems: (row) => [...],  // menu "⋯" por item
  }}
/>
```

`listConfig` habilita a 3ª view: o toggle vira **Tabela / Lista** (+ Kanban se `kanbanConfig`). O DataTable mantém a **MESMA toolbar** (busca/filtros/views/ações/totalizadores) e só troca o corpo por um `<List>` do DS, alimentado pelas rows processadas (`filter+search+sort`; por padrão **sem paginação** — mostra todas, igual ao kanban). Passe `listConfig.paginated: true` pra **paginar a lista flat** (usa a mesma paginação da tabela + mostra o footer; ignorado em `hierarchical`). `listConfig.renderItem(row, { depth, open })` desenha o card de cada item. Com `hierarchical: true`, a lista aninha em árvore com indentação/conectores e `depth` por nível, usando `listConfig.getPath` (caminho raiz→self) — ou, se ausente, o `getTreeDataPath` do DataTable. **Use `listConfig.getPath` quando quiser tabela FLAT (paginada) + lista em ÁRVORE** no mesmo DataTable (o `getTreeDataPath` ligaria o tree-data na tabela e desligaria a paginação). Showcase: `#/clients-list-view`.

### Saved views

```tsx
import { savedViewsMockService } from "@/components/ui/DataTable";

<DataTable<Client>
  rows={clients}
  columns={columns}
  savedViewsService={savedViewsMockService} // troque pelo seu service em prod
/>;
```

Service contract em `services/saved-views.types.ts` — `list / save / delete` (todos recebem `persistId` como primeiro arg). Persiste o `DataTableSavedViewState` (filterModel, sortModel, density, layout de colunas, viewMode, groupBy, expandedRowIds, search) como JSON — só a paginação fica de fora (volátil, não entra na view).

**A busca entra na view.** O save grava o texto que o usuário vê no campo (`""` quando vazio); aplicar a view devolve esse texto ao campo e a busca roda na hora, sem o debounce de quem digita (filtra as linhas em client mode, chega ao `fetchData` em server mode já com o filtro da view). Voltar ao Default restaura a busca dele do mesmo jeito. `search` é **opcional** no tipo, e a ausência é o que mantém a compatibilidade: view salva antes do campo existir, ou preset que não declara `search`, **não mexe** na busca atual; view salva com a busca vazia **limpa** a busca ao ser aplicada.

**`allowCreateView` (v0.23.0)** — `allowCreateView={false}` esconde o botão "+" das visões (exibe SÓ os `defaultViews` + Default, read-only; o usuário não cria/salva visões). Default `true`.

**`maxViewTabs`** — quantas abas de visão cabem na barra, **contando a "Default"**. Default `3`, ou seja **2 presets** de `defaultViews` viram aba.

⚠️ O excedente é **cortado** (`.slice()` no `TableToolbarViews`): com 3 presets, o terceiro não aparece — sem erro e sem overflow. Em **DEV** sai um `console.warn` (v0.43.1) nomeando o que foi cortado e o `maxViewTabs` que resolve; em produção o corte é silencioso. Precisa de N abas fixas? `maxViewTabs={N + 1}`. Lembre que a aba **Default já é a visão sem filtro** — preset "Todos"/"Todas" duplica ela e gasta um slot.

**viewMode "sticky" ao trocar de visão (v0.23.0)** — aplicar uma visão (preset/Default) só troca o `viewMode` se a visão **definir um explicitamente** (ex.: preset salvo em Lista/Kanban). Presets sem `viewMode` (o caso comum) **mantêm** o que o usuário está vendo — alternar de visão não flipa Tabela↔Lista↔Kanban. Pra um preset abrir numa view específica, passe `viewMode` no `presetView({ ... })`.

### Tipo de coluna custom (registry)

```tsx
const RatingColumnType: ColumnTypeDefinition = {
  type: "rating",
  // operators: array de { id, label } — id usa nomes canônicos do FilterOperator
  // (equals, neq, contains, notContains, startsWith, endsWith, gt, lt, gte, lte,
  // isAnyOf, isNoneOf, between, isEmpty, isNotEmpty). Label aparece no dropdown
  // de operadores do popover Filtros + chip toolbar (via DEFAULT_OP_LABELS).
  operators: [
    { id: "equals", label: "é" },
    { id: "gt",     label: "maior que" },
    { id: "lt",     label: "menor que" },
  ],
  renderCell: ({ value }) => <Stars n={Number(value) || 0} />,
  renderFilterInput: ({ value, onChange }) =>
    <NumberInput min={0} max={5} value={value} onChange={onChange} />,
  // obrigatório (sem `?` no type) — input do popover do chip rápido.
  // Pode reusar o mesmo widget do renderFilterInput.
  renderFastFilterInput: ({ value, onChange }) =>
    <NumberInput min={0} max={5} value={value} onChange={onChange} />,
  matchesFilter: (cellValue, filterValue, operator) => {
    const n = Number(cellValue) || 0;
    const f = Number(filterValue) || 0;
    if (operator === "equals") return n === f;
    if (operator === "gt") return n > f;
    if (operator === "lt") return n < f;
    return null;
  },
};

// Registro feito uma vez na boot:
columnTypeRegistry.register(RatingColumnType);

// Uso:
{ field: "rating", headerName: "Rating", type: "rating" as any }
```

---

## Filtros — extensões do feedback Sólis (2026-10)

| Capacidade | API | Nota |
|---|---|---|
| Filtro sem coluna visível | `ColumnDef.hidden: true` | coluna nasce oculta; chips/funil/avançado seguem filtrando. ⚠️ Com `persistId`, snapshot salvo VENCE o default — coluna `hidden` adicionada a tela EXISTENTE nasce VISÍVEL pra quem já tem estado persistido (o usuário oculta 1× ou a tela versiona o `persistId`) |
| Nome do filtro ≠ título | `ColumnDef.filterLabel` | usado no chip, funil e avançado |
| Chip fixo (nunca sai) | `showEmptyFilterChips: [{ field, dismissable: false }]` | X do preenchido limpa e o chip vira ⊕ sem X; string simples = descartável (comportamento antigo) |
| Opções do servidor | `ColumnDef.filterLoadOptions(search, page)` + `filterValueLabel(v)` | multiSelect do chip vira busca async: debounce 300ms, "Carregar mais", marcados sempre no topo com rótulo resolvido. **`v0.71.0`: o carregamento é CENTRADO** — `Spinner` do DS + "Carregando…" numa caixa `items-center justify-center py-pad-2xl` (≈76px), no lugar da linha de 12px que ficava no fim de uma lista vazia. ⚠️ O respiro é `py`, não `min-h`: o piso de 96px foi tirado daqui na v0.7x porque deixava vazio, e centralizar não o traz de volta. O `Spinner` vai `aria-hidden` e quem anuncia é o texto |
| Opção fixa no topo | `filterOptions: [{ …, pinned: true }]` | fora da busca, da rolagem e do "Selecionar todos" |
| Incluindo/Excluindo | automático no multiSelect | segmented no topo do popover; `isNoneOf` pinta o operador do chip em danger |
| Faixa num chip só | operador `between` no `filterType: "number"` **ou** `"currency"` | mín–máx juntos ("10 – 500" · "R$ 10,00 → R$ 500,00"), lado aberto vira ≥/≤. O popover do chip e o campo do funil/avançado abrem a MESMA faixa nos dois tipos. `number` aceita vírgula como decimal |
| "Limpar todos" avisa a tela | `onFiltersClearAll` | pra filtro próprio fora do filterModel (ex.: SQL avançado) |
| Avançado separado do funil | `toolbar.enableAdvancedFilters` | default segue `enableFilters` |
| Widget custom é DONO do chip | tipo no `columnTypeRegistry` | declare **`ownsMulti: true`** no tipo pra promoção interna não sequestrar o chip multi — o widget recebe `value` como **array sempre**; blocos públicos: `MultiSelectDropdown` (chip), `MultiSelectFieldDropdown` (modal avançado), `FastSingleSelectList`, `FILTER_FIELD_CLASS` |

> ⚠️ **`ownsMulti` é declarado, não deduzido — e o seu widget precisa dar conta.** Com
> `ownsMulti: true`, o `renderFastFilterInput` do seu tipo recebe o chip multi inteiro:
> ele tem que ler `value` como **array** e chamar `onChange` com **array**. Se o widget
> for de valor único (um `<Select>`, por exemplo), **não** declare o flag — o chip cai no
> `multiSelect` built-in, que já traz busca, "Selecionar todos", opções fixas e o
> segmented Incluindo/Excluindo.
>
> **O que o flag entrega:** `value` é **sempre um array** — a lista inteira do grupo do chip
> (todos os itens do mesmo campo+operador somados), e `["A"]` com um valor só, nunca `"A"`.
> Não faça `typeof value === "string"`. Da v0.69.0 até esta correção a promessa existia e a entrega não: o
> widget recebia só o primeiro valor, e os outros itens sumiam do chip. Sem o flag nada
> muda: tipo de valor único continua recebendo o valor cru.
>
> **A peça para montar o widget próprio** é o par exportado do barrel:
> `MultiSelectDropdown` no `renderFastFilterInput` (o chip já está dentro de um popover) e
> `MultiSelectFieldDropdown` no `renderFilterInput` (modal avançado: trigger compacto +
> popover, "A, B" ou "N selecionados"). Embrulhe o primeiro com as suas ações e o segundo
> entra como está — o avançado e o chip ficam consistentes sem reescrever busca/lista.
>
> ```tsx
> columnTypeRegistry.register({
>   ...columnTypeRegistry.get("multiSelect"),
>   type: "meuMulti",
>   ownsMulti: true,                       // value chega como array, sempre
>   renderFastFilterInput: (p) => (
>     <div>
>       <ColarLista onPaste={p.onChange} />   {/* ação própria */}
>       <MultiSelectDropdown {...p} />        {/* busca/lista/seleção do DS */}
>     </div>
>   ),
>   renderFilterInput: (p) => <MultiSelectFieldDropdown {...p} />,
> });
> ```
>
> Declarar `isAnyOf`/`isNoneOf` nos `operators` **não** dá posse e nunca deu: os built-ins
> `badge` e `user` declaram o operador só pra funcionar no builder avançado. Até
> 2026-10-22 a posse era inferida dali, e esses dois abriam escolha única sobre campo de
> array — escolher um valor substituía a lista. Gate: `owns-multi.test.tsx`.

Showcase vivo de TUDO acima: **`#/filter-chips-lab`** (navegador flutuante lista item a item).

## Filtros — funil (drawer simple) + avançado (Configurações)

A toolbar separa dois níveis de filtro, sempre disponíveis (gated por
`toolbar.enableFilters !== false` + colunas filtráveis):

- **Funil** → abre um **drawer lateral** com TODOS os filtros em form vertical.
  Aplicação LIVE. O drawer não **oferece** escolha de operador, mas **respeita** o que
  já está no `filterModel`: campo com filtro vigente é desenhado e reescrito com o
  operador dele (`isNoneOf` do chip "Excluindo", `between` de uma faixa, `notContains`
  do builder); campo ainda **sem** filtro nasce com o default do tipo (multiSelect →
  isAnyOf, text → contains, date → between). Até a `v0.71.0` os dois lados derivavam do
  tipo: a faixa aparecia como campo único e editar o valor rebaixava "Excluindo" pra
  "Incluindo" em silêncio. Um filtro em `isEmpty`/`isNotEmpty` fica sem o que editar
  (o widget devolve "(sem valor)") e por isso **essa linha, só ela, ganha um "Limpar"
  próprio** que remove o filtro daquele campo — o "Limpar todos" do rodapé continua
  apagando o de todos. O caminho simples pro user típico.
- **Configurações → Filtros avançados** → query builder completo: modo **Visual**
  (AND/OR + operadores explícitos + Adicionar condição) e modo **Avançado** (SQL-like,
  round-trip-safe pra todos os operadores).

A prop `simpleFilter` é **opcional** — só customiza o drawer do funil:

```tsx
{/* Funil + avançado vêm de graça — sem configuração */}
<DataTable rows={...} columns={...} />

{/* Customizar o drawer do funil */}
<DataTable
  simpleFilter={{
    hiddenFields: ["internal"],   // não mostra no drawer (só no avançado)
    title: "Refinar busca",
    size: "lg",                   // 560px (default md = 400px)
  }}
/>
```

### `simpleFilter` (opcional)

| Prop                        | Tipo                           | Default                     | Quando usar                                                                            |
| --------------------------- | ------------------------------ | --------------------------- | -------------------------------------------------------------------------------------- |
| `simpleFilter.hiddenFields` | `string[]`                     | `[]`                        | Fields que NÃO aparecem no drawer do funil (só no avançado). Útil pra filtros técnicos |
| `simpleFilter.title`        | `string`                       | `"Filtros"`                 | Override do título do header do drawer                                                 |
| `simpleFilter.size`         | `"sm" \| "md" \| "lg" \| "xl"` | `"md"` (400px)              | Use `"lg"` (560px) se há muitos campos com widgets largos (dates/multi-select)         |
| `simpleFilter.open`         | `boolean`                      | — (ausente = estado interno) | Abertura **controlada** — quando algo FORA da tabela precisa abrir o funil (`v0.71.0`)   |
| `simpleFilter.onOpenChange` | `(open: boolean) => void`      | —                           | Avisado quando algo pede pra abrir/fechar. Dispara nos **dois** modos (`v0.71.0`)        |

#### Abrir o funil por fora (controlado) — `v0.71.0`

Até a `v0.71.0` o estado do drawer era privado do `DataTable`: só o botão de funil da
própria toolbar abria. Um botão "Filtrar" no cabeçalho da página, um atalho de teclado
ou um deep-link não tinham porta.

```tsx
const [funilAberto, setFunilAberto] = useState(false);

<Button onClick={() => setFunilAberto(true)}>Filtrar clientes</Button>

<DataTable
  rows={rows}
  columns={columns}
  simpleFilter={{ open: funilAberto, onOpenChange: setFunilAberto }}
/>
```

- **`open` presente ⇒ a prop manda.** O estado interno deixa de decidir: o funil da
  toolbar, o X do header, o botão "Fechar" do rodapé, o Esc e o backdrop passam a só
  **avisar** por `onOpenChange`. Quem move o drawer é a tela.
- **`onOpenChange` dispara nos DOIS modos.** É notificação de intenção, não controle:
  sem `open`, o drawer continua abrindo e fechando sozinho e o callback apenas
  **observa** (telemetria, badge, espelhar o estado). Mesmo par do
  `showHistory`/`onShowHistoryChange` do `Gantt`.
- **Ausentes as duas ⇒ nada muda.** É o funil de sempre.

> ⚠️ **Nunca passe `open` sem `onOpenChange`.** O drawer fica preso no valor da prop e
> as três saídas do usuário (X, Esc, backdrop) viram cliques sem efeito, sem nada na
> tela dizendo por quê — é a L-070, estado sem saída. O componente **não** troca de
> contrato por causa disso (uma prop que só manda às vezes seria a armadilha maior),
> mas emite `console.warn` em DEV nomeando a prop e a consequência. Se você só quer
> saber quando o drawer abre, passe **só** `onOpenChange`.

---

## ⚠️ filterModel controlado — operator correto por filterType

**Quando passar `filterModel` como prop controlada (em vez de uncontrolled), use o operator
correto pro `filterType` da coluna.** Operator errado = popover Filtros mostra o Select de
operador **vazio** porque o operator não está nos `operators` do column-type.

| `filterType` da coluna | Operators válidos                                                                             | Default sugerido |
| ---------------------- | --------------------------------------------------------------------------------------------- | ---------------- |
| `multiSelect`          | `isAnyOf`, `isNoneOf`, `isEmpty`, `isNotEmpty`                                                | `isAnyOf`        |
| `select`               | `equals`, `neq`, `isEmpty`, `isNotEmpty`                                                      | `equals`         |
| `text` (default)       | `contains`, `notContains`, `equals`, `neq`, `startsWith`, `endsWith`, `isEmpty`, `isNotEmpty` | `contains`       |
| `number`               | `equals`, `between`, `gt`, `lt`, `gte`, `lte`, `neq`                                          | `equals`         |
| `currency`             | `equals`, `gt`, `lt`, `gte`, `lte`, `between`                                                 | `equals`         |
| `date`                 | `between`, `equals`, `gt`, `lt`, `gte`, `lte`                                                 | `between`        |
| `boolean`              | `equals`                                                                                      | `equals`         |

```tsx
// ❌ ERRADO — Status é multiSelect mas operator é "equals"
// → Popover Filtros mostra Select operador VAZIO
const INITIAL_FILTERS: FilterModel = {
  items: [{ id: "f1", field: "statusId", operator: "equals", value: "active" }],
  logicOperator: "AND",
};

// ✅ CORRETO — operator bate com filterType=multiSelect
const INITIAL_FILTERS: FilterModel = {
  items: [
    { id: "f1", field: "statusId", operator: "isAnyOf", value: "active" },
  ],
  logicOperator: "AND",
};
```

**Defesa em profundidade:** `FilterRowEditor` detecta operator inválido e faz fallback pro
primeiro operator do column-type + auto-normaliza via `onChange`. Mas é melhor declarar
correto desde o início.

**Atalho pra presets uncontrolled:** se você usar `defaultViews={[presetView({...})]}` em
vez de filterModel controlled, o controller normaliza automaticamente via
`normalizeFilterModelForColumns` na hidratação. Só recomendado se você não precisa de
controle externo do filterModel.

---

## Imperative ref

```tsx
const tableRef = useRef<DataTableRef>(null);

<DataTable ref={tableRef} ... />

tableRef.current?.getSelectedIds();   // (string | number)[]
tableRef.current?.getSelectedCount(); // number
tableRef.current?.clearSelection();
tableRef.current?.getState();         // DataTableState snapshot
tableRef.current?.refresh();          // server mode: re-disparar fetchData
tableRef.current?.exportCsv("filtered");  // download CSV — escopo "all" | "filtered" | "selected"
tableRef.current?.resetPersistedState();  // limpa o localStorage (no-op sem persistId)
tableRef.current?.expandAllTree();        // tree-data: expande todos os nós (no-op fora de tree-data)
tableRef.current?.collapseAllTree();      // tree-data: recolhe todos os nós (no-op fora de tree-data)
```

`expandAllTree` / `collapseAllTree` só fazem efeito em modo tree-data (`getTreeDataPath`). Operam sobre todas as rows pós-filtro/sort (tree-data desliga paginação) via `collectExpandableTreeIds` e respeitam `treeData.defaultExpanded` — escrevem o Set de divergência correto (`[]` ou todos os ids expansíveis).

---

## Configs detalhadas

### `toolbar` (DataTableToolbarConfig)

- `title?` — string no canto esquerdo
- `enableSearch?` (true) — ToolbarSearch slot
- `enableRefresh?` (true) — botão Refresh após o search (server mode refetch; client mode spinner)
- `enableFilters?` (true) — controle de filtros (só aparece se ao menos uma coluna tem `enableColumnFilter`)
- `enableColumns?` (true) — ColsPopover (show/hide, pin, reorder via drag)
- `enableDensity?` (true) — ToolbarSegmented compact/standard/comfortable
- `enableExport?` (false) — `true` = dropdown Exportar com CSV default; objeto `{ formats?, items? }` pra formatos custom
- `enableFullscreen?` (false) — botão ⤢ na toolbar (entre Filtros e Configurações) que expande a tabela pra viewport inteira; Esc volta
- `moreMenu?` — `{ items: DataTableMoreMenuItem[] }` — MoreMenu (⋯) no canto direito
- `customLeft?` — **ReactNode livre**, entre o refresh e a busca (mesma posição das `actions`, e antes delas quando as duas vêm juntas). É o único caminho pra um **componente** no toolbar: `actions` só aceita `ToolbarAction[]`, cujos kinds são `button`/`dropdown`/`input` e nenhum recebe componente. Use pra `DatePicker` de período, `Select` composto, segmented custom. ⚠️ Era **inerte** até 2026-09-16 (declarada, documentada, lida por nada — o TS aceitava e nada renderizava); gate: `datatable-toolbar-slots.test.tsx`
- `customActions?` — ⛔ **@deprecated e sem efeito** — nunca foi lida. Use `customLeft` (componente) ou `moreMenu.items` (itens de menu)
- `viewToggle?` — override/esconde o segmented table/kanban auto-renderizado

> Bulk actions vão em `selectionConfig.actions` (não no toolbar). Preset views vão na prop
> `defaultViews` da DataTable (não no toolbar).

### `paginationConfig`

- `enabled` (true)
- `initialPageSize` (25)
- `pageSizeOptions` ([10, 25, 50, 100])
- `rowLabel` ("registros") — o substantivo do intervalo do rodapé: "1–25 de 87 **registros**".
  Passe o da tela (`"contas"`, `"transações"`) se quiser. Antes desta prop o `DataTable` não
  repassava nada ao `FooterTable`, e todo rodapé saía "de 87 rows", em inglês.

> O modo client/server é derivado de `rows` vs `fetchData` — **e desde a v0.71.0 também pode
> ser declarado** por **processingMode**`="server"`, pra quem passa `rows` já processadas
> pelo servidor. Esta linha dizia *"não é prop"* até lá; ver §Server mode.

### `selectionConfig`

- `enabled` (false)
- `enableGlobal` (false) — "selecionar todos" com modo include/exclude
- `actions?: (selectedIds: GridRowId[], clearSelection: () => void) => ReactNode` — render-prop chamada dentro do BulkActionsBar (NÃO é ReactNode direto)

### `getRowId?: (row: T) => GridRowId` (prop raiz)

Extrai o id da row — default `row.id`. É prop top-level da DataTable, **não** vai dentro de `selectionConfig`.

### `densityItems?: ToolbarSegmentedItem<TableDensity>[]`

Customiza os 3 botões do segmented. Default: compact / standard / comfortable.

### `cardBreakpoint?: number | false`

- `number` (default `768`) — viewport `< N px` ativa o card mode (rows viram `<TableCardRow>`)
- `false` — desabilita o auto-switch (mantém table view em qualquer viewport)

Use `false` em telas onde o card mode não faz sentido (ex: tabela dentro de modal pequeno que já é mobile-friendly de outra forma).

### `autoFit?: boolean` (default `true`)

Auto-distribui as colunas para ocupar todo o container, em 3 camadas:

1. **Type Heuristics** — cada `column.type` tem `defaultWidth` do registry. Se a coluna define `width`, esse vira a **base/mínimo** da coluna (ver Flex Distribution).
2. **Smart Content Sampling** — mede o texto do header + primeiras 20 rows via canvas (`measureText`) e ajusta width pra caber o conteúdo. Respeita `col.minWidth` e `col.maxWidth`.
3. **Flex Distribution (proporcional)** — sobrando espaço no container, distribui **proporcionalmente** entre as colunas (peso = largura-base de cada uma), como uma tabela flex faz naturalmente. Colunas pequenas crescem pouco, largas crescem mais — sem "coluna gigante" puxando 100% do espaço. Funciona pra qualquer nº de colunas.

**Header nunca trunca (`...`):** toda coluna tem como piso a largura necessária pra mostrar o `headerName` inteiro (texto + ícone de tipo + reserva de sort/menu). Isso vale **inclusive** pra colunas com `width` explícito menor que o header — a width do consumer não pode esconder o título (só `maxWidth` menor que o header trunca, e aí é decisão explícita do consumer). O piso também conta as **ações visíveis** do cabeçalho (sort + funil + menu, até 84px) — ver §Cabeçalho.

**`col.width` é base, não trava fixa (v0.22.0+):** colunas com `width` explícito entram na distribuição proporcional usando a width como piso (crescem pra preencher, nunca encolhem abaixo dela). Antes a width era 100% fixa, o que jogava todo o espaço sobrando na única coluna sem width (virava "coluna gigante"). Pra travar uma coluna de fato, use `width` + `maxWidth` iguais (ou um `type` fixo como `actions`/`checkbox`, que ficam fora do flex). Se **todas** as colunas têm `width` explícito, o layout fixo do consumer é respeitado e o espaço sobrando fica vazio à direita.

Observado via `ResizeObserver` no container — recalcula quando viewport muda. Re-mede e re-aplica de forma consistente ao alternar **Tabela ↔ Lista** (o corpo da tabela desmonta na view Lista; ao voltar, o autoFit reata o observer no node novo — mesma distribuição da 1ª carga).

**Precedência de width:** resize manual (drag pelo user) > autoFit > `col.width` > `typeDef.defaultWidth`.

**Para desligar:** `autoFit={false}` mantém comportamento legacy (cada coluna usa `col.width` ou default fixo; espaço sobrando vira vazio à direita). Resize manual continua disponível em ambos os modos.

```tsx
// Default — fluid automático
<DataTable rows={rows} columns={cols} />

// Opt-out
<DataTable rows={rows} columns={cols} autoFit={false} />

// width = BASE/mínimo (cresce proporcional p/ preencher). Pra TRAVAR de fato,
// use width + maxWidth iguais, ou um type fixo (actions/checkbox).
const cols = [
  { field: "id", width: 80, maxWidth: 80 }, // travada em 80px
  { field: "code", width: 120 },             // base 120, cresce no flex
  { field: "name" },                          // sem width — flui pelo autoFit
  { field: "actions", type: "actions", getActions }, // fora do flex; largura pelo nº de ações
];
```

> Nota: o melhor padrão é **não** setar `width` nas colunas de dados e deixar o autoFit
> distribuir (as skills `crud-builder`/`list-builder` geram assim). Setar `width` em
> todas as colunas trava o layout e deixa espaço vazio à direita.

### Cabeçalho — funil, menu e ícone do tipo

O cabeçalho de cada coluna mostra até três coisas, e cada uma tem o seu interruptor. **Todos nascem ligados** — sem nenhuma das props abaixo, o cabeçalho é o de sempre.

| O quê                                      | Aparece em                                      | Como desligar                                    | O que NÃO leva junto                                                       |
| ------------------------------------------ | ----------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------- |
| Funil (atalho do chip de filtro)           | coluna com `enableColumnFilter: true`          | `enableHeaderFilter: false` na coluna            | o menu da coluna **e** o filtro (chips, painel "Filtros", `filterModel`)   |
| Menu 3-pontos (Ordenar, Fixar, Ocultar…)   | toda coluna, exceto `type: "actions"`           | `enableColumnMenu: false` na coluna              | — leva o menu **inteiro**: Fixar e Ocultar vão junto                       |
| Ícone do tipo (Hash, User, AtSign…)        | coluna com `type` registrado ou `icon`          | `showTypeIcons={false}` (prop raiz, tabela toda) | — desliga também o `icon` explícito da coluna e os 21px que ele reservava  |

```tsx
// Tirar SÓ o funil: o menu (Fixar/Ocultar) e o chip de filtro continuam.
{ field: "status", headerName: "Status", enableColumnFilter: true, enableHeaderFilter: false }

// Cabeçalho denso, sem o ícone do tipo em nenhuma coluna:
<DataTable rows={rows} columns={cols} showTypeIcons={false} />
```

- **Pra esconder só o funil, use `enableHeaderFilter: false` — não `enableColumnMenu: false`.** O segundo tira o menu inteiro — é o contorno que parece óbvio e custa Fixar e Ocultar.
- **"Ordenar crescente/decrescente" só aparece no menu de coluna ordenável** — `sortable !== false`, já resolvido com o default do tipo (`phone` e `tags` não são ordenáveis por padrão, então o menu delas não oferece). Se uma coluna não ordenável estiver ordenada (por um `sortModel` controlado), "Limpar ordenação" continua no menu: é a saída desse estado.
- **Coluna estreita:** o piso de largura do cabeçalho é o **maior** entre o título e o conjunto de ações visíveis (ícone de sort + funil + menu: até 84px). `width: 64` com funil e menu rende 84px, não 64: sem esse piso o conjunto transbordaria da célula. É um `max`, não uma soma: coluna de título normal não muda de largura. Pra uma coluna mais estreita, desligue ações (`enableHeaderFilter: false`, `enableColumnMenu: false`, `sortable: false`); `maxWidth` menor que o piso continua mandando, como no título.

### `grabToScroll?: boolean` (**nativo — default `true`**)

Grab-to-scroll horizontal: arrastar o corpo da tabela (mouse/pen) rola lateralmente. **Já vem ligado em todas as tabelas** — não precisa configurar. Threshold de ~6px separa arrasto de clique (seleção/click de célula preservados; o clique pós-arrasto é suprimido). Scroll por roda intacto; pulado em touch e alvos interativos. Passe `grabToScroll={false}` só se quiser desabilitar.

```tsx
{/* nativo — nada a fazer. Pra desligar: */}
<DataTable rows={rows} columns={cols} grabToScroll={false} />
```

### `enableColumnReorder?: boolean` (default `true`, `v0.72.0`)

Arrastar o cabeçalho pra reordenar as colunas. **Já vem ligado** (mouse: arrasto além de 5px; teclado: Espaço/Enter pega a coluna, setas movem, Espaço/Enter solta, Esc cancela). Passe `false` quando a ordem das colunas é decidida **fora** da grade — por exemplo, um painel "Colunas e ordem" da própria tela, salvo por usuário. Sem isso a grade vira uma segunda fonte de ordem: o usuário reordena por um lado e o outro desfaz.

Com `false`: nenhum cabeçalho arrasta (mouse nem teclado), o cursor não indica arrasto, Espaço/Enter no cabeçalho não "pegam" a coluna, e o cabeçalho deixa de ser parada de Tab (os atributos do dnd-kit — `tabindex`, `aria-roledescription="sortable"` — saem junto, senão anunciariam uma ação que não existe). **O clique continua ordenando** a coluna `sortable`.

⚠️ **É independente de `toolbar.enableColumns`.** Aquele governa o popover "Colunas" (visibilidade, fixar, ordem por lista); este governa só o arrasto no cabeçalho. Esconder o popover (`enableColumns: false`) e não passar `enableColumnReorder={false}` deixa o arrasto ativo — foi o defeito que motivou a prop. Tela com ordem própria passa as duas.

```tsx
<DataTable
  rows={rows}
  columns={colunasNaOrdemDoUsuario}   {/* a ordem vem da tela */}
  toolbar={{ enableColumns: false }}   {/* sem o popover do DS */}
  enableColumnReorder={false}          {/* e sem o arrasto no cabeçalho */}
/>
```

### `persistId?: string` (workspace "Default" persistente — schema v4)

Quando definido, **todo** o workspace "Default" é salvo em localStorage:

- `density`, `sortModel`, `pageSize`, `currentPage`
- `columnWidths` (resize manual), `pinnedColumns`, `hiddenColumns`, `columnOrder`
- `filterModel`, `search` (texto debounced)
- `viewMode`, `groupBy`, `expandedRowIds`
- `lastActiveViewId` — qual view estava aplicada no último uso

**Como views custom interagem com Default:**

- User filtra/busca/etc → snapshot da Default é atualizado em tempo real
- User aplica view custom (preset ou saved) → snapshot da Default fica **congelado** (não polui)
- User volta para Default → `applyDefault` restaura tudo (filter, search, page, etc) do snapshot intacto
- User precisa **limpar manualmente** (clear search input, remover filtros via UI) para resetar

**Reset programático:**

```ts
ref.current?.resetPersistedState(); // remove entry inteira do localStorage
```

**Schema versionado:** entries antigos (v3 ou menor) são descartados silenciosamente — DataTable cai no comportamento default sem erro. Schema atual `v4`.

---

## Performance

- `columns` **deve** ser memoizado com `useMemo` no pai
- O processor (filter → search → sort → paginate) usa useMemo cascateado — mudar só de página NÃO re-roda filter/search/sort
- Provider value é memoizado — re-render do pai não dispara cascade em rows
- Use `virtualize` para > ~500 rows visíveis (ou desde sempre se UX permite)
- Saved views + persistId: ambos consomem o mesmo `DataTableState`, podem coexistir

---

## ARIA

Tudo proveniente do `<Table>` primitive: `role="grid"`, `role="row"`, `role="columnheader"` com `aria-sort`, `role="gridcell"`. Keyboard navigation segue WAI-ARIA grid pattern. Bulk bar tem `role="region"` com aria-label.

---

## Troubleshooting

| Sintoma                                  | Causa provável                               | Fix                                                                              |
| ---------------------------------------- | -------------------------------------------- | -------------------------------------------------------------------------------- |
| Tabela re-renderiza inteira a cada digit | `columns` não memoizado                      | `useMemo(() => [...], [deps])`                                                   |
| Filter chip não aparece                  | Coluna sem `enableColumnFilter: true`        | Adicionar flag                                                                   |
| Filter popover vazio                     | Nenhuma coluna com `enableColumnFilter`      | Adicionar a pelo menos 1 coluna                                                  |
| Sort não funciona                        | Coluna sem `sortable: true`                  | Adicionar flag                                                                   |
| Density não persiste                     | `persistId` ausente                          | Adicionar `persistId="meu-table"`                                                |
| Server mode loop infinito                | `fetchData` não memoizado                    | `useCallback(fetchData, [deps])`                                                 |
| Virtualização "pula"                     | `estimateRowHeight` muito diferente do real  | Ajustar pro height médio observado                                               |
| Inline edit não salva                    | `onCellEditCommit` retorna sem await         | Retornar Promise; controller aguarda                                             |
| Saved views não persiste                 | `savedViewsMockService` em prod              | Implementar `SavedViewsService` real                                             |
| Group header sem totalizer               | Coluna sem `aggregate` declarado             | Definir `aggregate: "sum" \| "avg" \| "count" \| "min" \| "max" \| fn` na coluna |
| Coluna actions com filter chip           | `type: "actions"` deveria desabilitar filter | Reportar — esse type bloqueia sort/filter por design                             |

---

## Padrões internos (referência rápida)

- **God component evitado** — DataTable orquestra; lógica pesada em hooks (`use-filter-popover-adapter`, `use-sort-popover-adapter`, `use-cols-popover-adapter`, `use-data-table-processor`, etc)
- **Vocabulário único de operador** — ids longos do `FilterModel` (`equals`, `neq`, `gt`, `gte`…) em todo o fluxo (popover, parser SQL, chips, adapter). Sem tradução curto↔longo. Label do chip vem do registry do column-type (`opLabel`), com `DEFAULT_OP_LABELS` como fallback
- **Value resolution shared** — `utils/resolve-value.ts` (`getFieldValue / applyValueGetter / applyFormatter`) usado por processor, group-rows e cell render
- **Column types via registry** — `column-types/column-type-registry.ts`; `console.warn` em duplicate (não throw, suporta hot reload)
- **Row variants discriminadas** — `groupRow / groupContentRow / expansionRow / dataRow` via Symbol-as-discriminator (type-safe)
- **Sortable head cell renomeado** — `DataTableSortableHeadCell` (consistência com prefixo)

---

## V2 (planejado, não V1)

- Extração final do `<DataTableBody>` para componente próprio
- Hooks dedicados pra inline-edit, keyboard-nav, grouping, expansion (atualmente inline no orquestrador)
- Migration helper auto-aplicado para saved views quando colunas removidas
- Unit tests cobertura ≥ 80% nos hooks críticos (`use-column-resize`, `group-rows`, `expand-rows`, `use-data-table-processor`)
- Mobile parts da toolbar (`ToolbarMobileDialog` etc) decidir mantém ou remove
