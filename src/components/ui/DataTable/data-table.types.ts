import type { ReactNode } from "react";
import type {
  TableDensity,
  SortDirection,
  ColumnPinned,
  CellAlign,
} from "../Table";
import type { ToolbarSegmentedItem, ToolbarAction } from "../TableToolbar";
import type { KanbanCardData, KanbanColumn, KanbanMenuItem } from "../Kanban";
import type { SavedViewsService } from "./services/saved-views.types";

/* ── View mode (table OR kanban) ─────────────────────────────────── */

export type DataTableViewMode = "table" | "kanban" | "list";

/** Parâmetros do `renderCardContent` na view Kanban via DataTable. */
export type DataTableKanbanRenderCardParams<T> = {
  /** Card derivado (id, columnId, slots montados pelo `renderCard`). */
  card: KanbanCardData;
  /** Row original (acesso a fields que não estão no card derivado). */
  row: T;
  /** Estado de seleção do card. */
  selected: boolean;
  /** Estado de "aberto" (detail panel via `openCardId`). */
  open: boolean;
};

/**
 * Configuração da view Kanban — necessária quando `viewMode="kanban"`.
 *
 * O DataTable smart wrapper:
 * - Aplica filter/search/sort/selection nas rows como sempre
 * - Agrupa os resultados por `groupByField` em colunas do board
 * - Mapeia cada row em card via `renderCard`
 * - Desliga automaticamente paginação, density toggle e columns popover
 *   (não fazem sentido em board view)
 *
 * **Paridade com `<Kanban>` standalone**: as props deste config são passthrough
 * 1:1 pra `KanbanProps`, com bridges automáticos pra resolver `cardId → row`
 * onde aplicável (renderCardContent, getCardMenuItems).
 */
export type DataTableKanbanConfig<T> = {
  /** Campo da row que define em qual coluna do board ela vai (ex: "status"). */
  groupByField: keyof T | string;

  /**
   * Colunas do board (ordem, label, dotColor, canReceiveDrop, canDragFrom).
   * Quando ausente, o DataTable deriva automaticamente colunas dos valores
   * únicos de `groupByField` (id = value, label = value como string).
   */
  columns?: KanbanColumn[];

  /**
   * Fabrica os slots visuais do card (avatar/title/subtitle/chip/value/footer)
   * a partir da row processada. Retorna `Omit<KanbanCardData, "id" | "columnId">`
   * — `id` vem do `getRowId` e `columnId` vem do valor de `groupByField`.
   */
  renderCard: (params: { row: T }) => Omit<KanbanCardData, "id" | "columnId">;

  /**
   * Rótulo da raia dos cards cujo `groupBy` está vazio. `null` esconde a raia.
   * Default: `"Sem grupo"`.
   *
   * ⚠️ **O eixo da raia é o `groupBy`**, não uma prop daqui. O mesmo estado que
   * agrupa linhas na tabela agrupa cards em raias no board — e por isso entra
   * nas saved views e sobrevive à troca de view de graça. Sem `groupBy`, o
   * board é plano. `groupBy` igual ao `groupByField` é ignorado: daria uma
   * raia por coluna com todos os cards dela.
   */
  ungroupedLaneLabel?: string | null;

  /**
   * Override TOTAL do miolo do card — substitui o layout default
   * (avatar/title/...). Wrapper externo (border, shadow, focus, checkbox
   * positioning) permanece sob controle do primitive. Use pra layouts
   * radicalmente diferentes (timeline, checklist, compact, etc).
   *
   * Recebe `row` (acesso à row original) + `card` (slots derivados via
   * `renderCard`, ainda úteis como atalho pra dados já montados) +
   * `selected` + `open`.
   */
  renderCardContent?: (params: DataTableKanbanRenderCardParams<T>) => ReactNode;

  /* ── Detail panel (controlled) ─────────────────────────────── */
  /**
   * ID do card "aberto" (strip brand lateral marca card ativo no detail panel).
   * Quando ausente, sem detail tracking; clicks vão pro `onRowClick` do DataTable
   * (que é traduzido em `onOpenCard` pro Kanban).
   */
  openCardId?: string;

  /* ── Add card (botões "+" na coluna) ──────────────────────── */
  /** Botão "+" no header da coluna — cria card naquela coluna. */
  onAddCard?: (columnId: string) => void;
  /** Botão "+ Adicionar" no rodapé da coluna. */
  onAddInFooter?: (columnId: string) => void;
  /** Esconde o botão "+ Adicionar" no rodapé. Default: `false`. */
  hideFooterAdd?: boolean;

  /* ── Menus (auto via items OU manual via callback) ────────── */
  /**
   * Items padronizados do menu "⋯" do card (preferido).
   * Recebe a row original; primitive monta `<DropdownMenu>` DS auto.
   * Quando definido, ignora `onCardMenu`.
   */
  getCardMenuItems?: (row: T) => KanbanMenuItem[];
  /**
   * Escape hatch — callback manual do botão "⋯" do card. Receba `cardId` +
   * `anchor` (HTMLElement) e construa seu próprio menu (Popover, Submenu, etc).
   * Ignorado se `getCardMenuItems` estiver fornecido.
   */
  onCardMenu?: (cardId: string, anchor: HTMLElement) => void;

  /**
   * Items padronizados do menu "⋯" da coluna (preferido).
   * Quando definido, ignora `onColumnMenu`.
   */
  getColumnMenuItems?: (column: KanbanColumn) => KanbanMenuItem[];
  /** Escape hatch — callback manual do menu da coluna. */
  onColumnMenu?: (columnId: string, anchor: HTMLElement) => void;

  /* ── DnD entre colunas ─────────────────────────────────────── */
  /** Habilita DnD entre colunas. Default: `false`. */
  enableDnD?: boolean;
  /**
   * Callback ao mover card entre colunas. Consumer comita via `rows` props
   * (optimistic update) ou via PATCH async. Primitive não faz revert.
   */
  onCardMove?: (
    cardId: string,
    from: string,
    to: string,
  ) => void | Promise<unknown>;

  /* ── Textos ────────────────────────────────────────────────── */
  /** Texto do empty state (coluna sem cards). */
  emptyLabel?: string;
  /** Texto do botão "+ Adicionar" no rodapé da coluna. */
  addLabel?: string;
};

/* ── Modelos de estado ───────────────────────────────────────────── */

export type SortModel = {
  field: string;
  direction: Exclude<SortDirection, null>;
};

export type PaginationModel = {
  page: number; // 1-based
  pageSize: number;
};

export type GridRowId = string | number;

export type GridSelectionState = {
  type: "include" | "exclude";
  ids: Set<GridRowId>;
};

export type FilterValue =
  | string
  | number
  | boolean
  | string[]
  | number[]
  | Date
  // Fase F.2 — ranges pra date/number between operator
  | [string | null, string | null]
  | [number | null, number | null]
  | null
  | undefined;

export type FilterOperator =
  | "contains"
  | "notContains"
  | "equals"
  | "neq"
  | "startsWith"
  | "endsWith"
  | "isEmpty"
  | "isNotEmpty"
  | "isAnyOf"
  | "isNoneOf"
  | "gt"
  | "lt"
  | "gte"
  | "lte"
  // Fase F.2 — range/period filter (date e number)
  | "between";

export type FilterItem = {
  id: string;
  field: string;
  operator: FilterOperator;
  value?: FilterValue;
};

export type FilterModel = {
  items: FilterItem[];
  logicOperator: "AND" | "OR";
};

/* ── Server mode (F5) ────────────────────────────────────────────── */

/** Parâmetros enviados ao `fetchData` em cada refetch. */
export type GridFetchParams = {
  pagination: PaginationModel;
  /** Multi-sort: array de criterios (primeiro = prioridade maior). Vazio = sem sort. */
  sort: SortModel[];
  filters: FilterModel;
  /** Search debounced (já após o delay de 500ms). */
  search: string;
  /** Field específico de busca, ou undefined pra "todos os campos". */
  searchField?: string;
};

/** Retorno esperado do `fetchData`. */
export type GridFetchResult<T> = {
  /** Linhas da página atual. */
  data: T[];
  /** Total global (todas as páginas) — necessário pra paginação calcular última página. */
  total: number;
};

/* ── ColumnDef estendido (superset do que Table primitivo precisa) ── */

/**
 * Item de ação para coluna `type: "actions"`. Cada item vira um icone-button
 * inline ou um item dentro do dropdown 3-pontos (quando `showInMenu: true`).
 *
 * `disabled` e `hidden` aceitam booleano fixo ou função que recebe a row.
 */
export type DataTableActionItem<T = unknown> = {
  /** Identificador unico (key do React + analytics). */
  id: string;
  /** Texto exibido como tooltip (inline) ou label (no menu). */
  label: string;
  /** Icone — recomendado lucide. Obrigatorio pra acoes inline; opcional no menu. */
  icon?: ReactNode;
  /** Handler do click. Recebe a row. */
  onClick: (row: T) => void;
  /** Default false = renderiza inline como icone. True = move pro dropdown 3-pontos. */
  showInMenu?: boolean;
  /** Cor critical (vermelho) — usar pra delete/remove. */
  destructive?: boolean;
  /** Desabilita o item. Aceita fn(row) pra logica por linha. */
  disabled?: boolean | ((row: T) => boolean);
  /** Esconde o item completamente. Aceita fn(row) pra logica por linha. */
  hidden?: boolean | ((row: T) => boolean);
};

export type DataTableColumnDef<T> = {
  /** Caminho do dado. Suporta dot-path: 'user.name'. */
  field: keyof T | string;
  headerName: string;
  type?:
    | "text"
    | "number"
    | "currency"
    | "percentage"
    | "date"
    | "datetime"
    | "email"
    | "phone"
    | "url"
    | "status"
    | "badge"
    | "boolean"
    | "user"
    | "tags"
    | "select"
    | "multiSelect"
    | "actions"
    | (string & {}); // permite custom types registrados

  /** Coluna `type: "actions"` — fabrica items por row. Quando definido,
   *  o DataTable auto-renderiza `DataTableActionsCell` (ignora `render`).
   *  Para escapatoria customizada, defina `render` em vez de `getActions`. */
  getActions?: (params: { row: T }) => DataTableActionItem<T>[];

  /** Layout */
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  flex?: number;
  pinned?: ColumnPinned;
  align?: CellAlign;
  ellipsis?: boolean;

  /** Comportamento */
  resizable?: boolean; // default true (exceto type=actions ou checkbox)
  /** Default true. `false` tira o ordenar do header E "Ordenar crescente/decrescente" do menu da coluna. */
  sortable?: boolean;
  hideable?: boolean; // default true
  isPrimary?: boolean; // título no card mode
  /**
   * Mostra menu 3-pontos no header. Default true. False esconde o menu INTEIRO — Ordenar,
   * Fixar, Ocultar e os extras. Pra tirar só o funil de filtro, use `enableHeaderFilter`.
   */
  enableColumnMenu?: boolean;
  /** Items extras no menu da coluna (slot apos sort/pin/hide). */
  columnMenuItems?: Array<{
    id: string;
    label: ReactNode;
    icon?: ReactNode;
    onSelect?: () => void;
    destructive?: boolean;
    disabled?: boolean;
  }>;

  /** Filtros (F4 + F6) */
  enableColumnFilter?: boolean;
  /**
   * Mostra o atalho de filtro (funil) no header da coluna. Default `true`.
   *
   * `false` esconde SÓ o funil: o menu da coluna (Fixar, Ocultar…) continua, e o filtro em
   * si também — chips, popover de filtros e `filterModel` seguem mandando em
   * `enableColumnFilter`. Só tem efeito em coluna com `enableColumnFilter: true`.
   *
   * Existe porque a única outra saída era `enableColumnMenu: false`, que leva o menu
   * inteiro junto.
   */
  enableHeaderFilter?: boolean;
  /**
   * Tipo de filtro da coluna — escolhe o widget + operadores do registry,
   * independente do `type` (render de célula). União ABERTA: aceita qualquer
   * column-type registrado (ex: `"currency"`, `"tags"`) além dos comuns. Cai em
   * `"text"` se o tipo não estiver registrado.
   */
  filterType?:
    | "text"
    | "select"
    | "multiSelect"
    | "date"
    | "boolean"
    | "number"
    | (string & {});
  filterOptions?: Array<{
    label: string;
    value: string | number;
    color?: string;
    /** Opção FIXA no topo da lista do multiSelect — fora da busca, da rolagem
     *  e do "Selecionar todos" (eixos como "Sem veículo"). */
    pinned?: boolean;
  }>;
  defaultFilterValue?: FilterValue;
  /**
   * Opções buscadas no SERVIDOR (item 6 Sólis) — pra valores que se contam
   * aos milhares, onde `filterOptions` fixo não cabe. O widget multiSelect
   * do chip busca com debounce e pagina com "Carregar mais".
   */
  filterLoadOptions?: (
    search: string,
    page: number,
  ) => Promise<{
    options: Array<{ label: string; value: string | number }>;
    hasMore: boolean;
  }>;
  /** Rótulo de um valor já marcado que não está na página carregada
   *  (par do `filterLoadOptions`) — usado na lista e no chip. */
  filterValueLabel?: (value: string | number) => string;
  /**
   * Nome do FILTRO quando difere do título da coluna — usado no chip, no
   * painel (funil) e no builder avançado. Ex.: coluna "UC Nova" cujo filtro
   * procura em UC nova/antiga/código → filterLabel "UC". Default: headerName.
   */
  filterLabel?: string;
  /**
   * Coluna nasce OCULTA (o usuário pode exibi-la no popover de colunas; com
   * `persistId`, o estado persistido vence este default). O filtro da coluna
   * continua valendo oculta — chips, painel e avançado seguem listando.
   * Use pra "filtro sem coluna visível": declare a coluna só pelo filtro.
   */
  hidden?: boolean;

  /** Render customizado */
  render?: (params: { row: T; value: unknown }) => ReactNode;
  valueGetter?: (row: T) => unknown;
  valueFormatter?: (value: unknown) => string;

  /** Ícone do tipo no header (lucide). */
  icon?: React.ComponentType<{
    className?: string;
    size?: number;
    strokeWidth?: number;
    "aria-hidden"?: boolean;
  }>;

  /** Opções específicas do `type` — Fase G.2/G.3. Estrutura depende do tipo:
   *  - `user`: { users: Record<id, { name, avatar?, initials? }> }
   *  - `currency`: { currency?: "BRL" | "USD" | ..., locale?: string }
   *  - `percentage`: { decimals?: number, locale?: string }
   *  - `date`/`datetime`: { format?: "short" | "long" | Intl options }
   *  - `number`/`currency`: { prefix?: string, suffix?: string } — a unidade (item 9a)
   *  - QUALQUER tipo, no filtro: { countLabel?: (count: number) => ReactNode } — o
   *    rótulo "3 selecionados" do chip e do campo (item 27). Mesma assinatura do
   *    `selectionConfig.countLabel`; default = `${count} selecionados`.
   *  - custom types: o que o tipo definir
   *
   *  ⚠️ `valueFormatter` da coluna VENCE o `typeOptions` de formatação em `number`,
   *  `currency`, `percentage`, `date` e `datetime` — é o escape hatch inteiro. */
  typeOptions?: Record<string, unknown>;

  /** Read-more — célula "Ler mais". Quando ativo, o conteúdo é truncado
   *  (1 linha + reticências por default, ou N linhas via `{ lines }`) e um
   *  gatilho "Ler mais" abre o texto completo num popover. Equivalente DS do
   *  `ReadMoreCell` legado. Aceita `true` (1 linha, label "Ler mais") ou um
   *  objeto `{ lines?, label? }`. Aplica-se ao render default ou ao `render`
   *  custom (o nó renderizado é envolvido). Ignorado em `type: "actions"`,
   *  células em edição e na coluna primária de tree-data. */
  readMore?: boolean | { lines?: number; label?: string };

  /** Copy-cell — ícone de copiar revelado no hover/foco da célula, com
   *  feedback "Copiado!" (~2s). Sem dependência nova (`navigator.clipboard`).
   *  Aceita `true` (copia o texto da célula) ou um objeto `{ value?, label? }`
   *  pra customizar o texto copiado (string) ou o aria-label do botão. Quando
   *  `value` é função, recebe a row. Ignorado em `type: "actions"`, células em
   *  edição e na coluna primária de tree-data. */
  copyable?:
    | boolean
    | { value?: string | ((row: T) => string); label?: string };

  /** Row expansion trigger — Fase F.4b. Quando true, células dessa coluna
   *  ganham chevron + cursor pointer e click toggla a expansão da row.
   *  Funciona apenas se DataTable também receber `renderRowExpansion`. */
  expandable?: boolean;

  /** Tree-data trigger — Fase F.4c. Quando true, esta é a coluna primária da
   *  árvore: suas células ganham indentação por nível + chevron expand/collapse
   *  + (opcional) contagem de descendentes. Funciona apenas se o DataTable
   *  receber `getTreeDataPath`. Se nenhuma coluna marcar `treeColumn: true`, o
   *  DataTable usa a primeira coluna não-`actions` automaticamente. */
  treeColumn?: boolean;

  /** Inline edit — Fase D.
   *  `editable: true` ativa edit-on-double-click. `editType` define o input
   *  (default deriva de `type`: number → number input, select-like → Select).
   *  Pra customizar o editor, passe `renderEdit`. */
  editable?: boolean;
  editType?: "text" | "number" | "select";
  /** Editor customizado. Recebe row + value atual + callbacks pra commit/cancel/onChange.
   *  Se omitido, DataTable renderiza editor default baseado em `editType`. */
  renderEdit?: (params: {
    row: T;
    value: unknown;
    onChange: (next: unknown) => void;
    onCommit: () => void;
    onCancel: () => void;
  }) => ReactNode;

  /** Totalizer — Fase E.2. Aparece no footer row quando DataTable tem `showTotalizers`.
   *  Built-in: 'sum' | 'avg' | 'count' | 'min' | 'max' (apenas para valores numericos).
   *  Custom: função recebe `rows` (em client mode = allPagesProcessed; em server mode =
   *  current page rows). Para server mode com agregacao global do dataset, use
   *  `DataTableProps.aggregateRow[field]` que sobrescreve a computacao local. */
  aggregate?:
    | "sum"
    | "avg"
    | "count"
    | "min"
    | "max"
    | ((rows: T[]) => ReactNode);
  /** Formatter aplicado ao resultado de `aggregate` built-in (sum/avg/min/max).
   *  Útil pra mostrar moeda/percentual em totalizer. Default: valueFormatter. */
  aggregateFormatter?: (value: number) => string;
};

/* ── Configs da DataTableProps ───────────────────────────────────── */

/** Formato de export disponivel no dropdown "Exportar". */
export type DataTableExportFormat = {
  /** Identificador unico (ex: "csv", "xlsx"). */
  id: string;
  /** Label exibido no dropdown (ex: "CSV", "Excel"). */
  label: ReactNode;
  /** Icone opcional. */
  icon?: ReactNode;
  /**
   * Handler customizado. Se omitido em "csv", usa o exportCsv interno
   * com escopos all/filtered/selected. Senao, e responsabilidade do consumer.
   */
  onSelect?: () => void;
};

/** Item do MoreMenu (⋯) padrao do toolbar. */
export type DataTableMoreMenuItem = {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
  /** Marca o item como destructive (cor critical). */
  destructive?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
};

export type DataTableToolbarConfig = {
  title?: string;
  enableSearch?: boolean;
  /**
   * Botao Refresh visivel apos o search (server mode dispara refetch;
   * client mode pisca spinner por consistencia visual). Default `true`.
   */
  enableRefresh?: boolean;
  enableFilters?: boolean;
  /**
   * Liga/desliga SÓ o builder "Filtros avançados" das Configurações,
   * independente do funil (`enableFilters`). Default: segue `enableFilters`.
   * Use `false` quando a tela tem um montador avançado próprio (ex.: SQL
   * executado no servidor) e o builder do DS confundiria.
   */
  enableAdvancedFilters?: boolean;
  enableColumns?: boolean;
  enableDensity?: boolean;
  /**
   * Dropdown "Exportar" no canto direito. `true` = ativo com CSV default.
   * Objeto = configuracao avancada (formatos custom + items append).
   */
  enableExport?:
    | boolean
    | {
        /** Formatos disponiveis. Quando omitido, mostra so "CSV". */
        formats?: DataTableExportFormat[];
        /** Items adicionais (apend depois dos formatos). */
        items?: DataTableMoreMenuItem[];
      };
  /**
   * MoreMenu (⋯) no canto direito. Sem items, o botao nao renderiza.
   * Items aceitam icone, destructive, disabled.
   */
  moreMenu?: { items: DataTableMoreMenuItem[] };
  /**
   * Ações custom do toolbar (button/dropdown/input) — ex.: seletor de período.
   * Renderizadas inline no desktop (entre Filtros e ⋯) e colapsadas num ⋯
   * próprio no mobile. Veja `ToolbarAction` (`<ToolbarActions>`).
   */
  actions?: ToolbarAction[];
  /**
   * @deprecated **Nao faz nada** — declarada e lida por nenhum render (verificado em
   * 2026-09-16). Pra um componente no toolbar use `customLeft`, que ocupa a posicao
   * que esta prop prometia; pra itens de menu use `moreMenu.items`. Mantida so pra
   * nao quebrar tipo de consumidor que a passa (sem efeito, como sempre foi).
   */
  customActions?: ReactNode;
  /**
   * Toggle de tela cheia na toolbar (botão ⤢). Quando `true`, o DataTable
   * renderiza um tool button que expande o container pra ocupar a viewport
   * inteira (overlay full-screen) e volta ao normal no segundo clique ou Esc.
   * Default `false`.
   */
  enableFullscreen?: boolean;
  /**
   * Slot livre pra um componente arbitrario no toolbar. Renderiza no cluster da
   * DIREITA, entre o refresh e o campo de busca — a mesma posicao das `actions`,
   * e antes delas quando as duas vem juntas.
   *
   * Existe pro caso que `actions` nao cobre: `ToolbarAction` tem tres kinds
   * (`button`/`dropdown`/`input`) e nenhum recebe componente. Use aqui um
   * `DatePicker` de periodo, um `Select` composto, um segmented custom.
   *
   * ⚠️ Ate 2026-09-16 esta prop era declarada, documentada e **lida por nada**: o
   * consumidor passava o componente, o TS aceitava, e o toolbar renderizava sem
   * ele. A doc antiga tambem errava a posicao ("na esquerda"), quando o slot vive
   * no cluster da direita. Gate: `datatable-toolbar-slots.test.tsx`.
   */
  customLeft?: ReactNode;
  /**
   * View toggle slot (table/kanban segmented control). Quando `viewMode` +
   * `kanbanConfig` estão definidos, o DataTable auto-renderiza um
   * `<ToolbarSegmented>` padrão. Pra override, passe seu próprio ReactNode
   * aqui. Pra esconder explicitamente, passe `null`.
   *
   * Posição na toolbar: depois do divider que sucede Search/Refresh.
   */
  viewToggle?: ReactNode;
};

export type DataTablePaginationConfig = {
  enabled?: boolean;
  initialPageSize?: number;
  pageSizeOptions?: number[];
  /**
   * Substantivo do intervalo do rodapé — "1–25 de 87 **registros**".
   * Default "registros". Passe o da sua tela ("contas", "transações")
   * quando quiser o rodapé falando a língua dela.
   */
  rowLabel?: string;
};

export type DataTableSelectionConfig = {
  enabled?: boolean;
  enableGlobal?: boolean;
  actions?: (selectedIds: GridRowId[], clearSelection: () => void) => ReactNode;
  /**
   * Como a barra de seleção convive com a toolbar (item 16 Sólis):
   *  - "replace" (default): substitui a toolbar enquanto houver seleção.
   *  - "inline": a toolbar continua visível e a barra entra abaixo dela.
   *  - "none": sem barra — a tela renderiza o próprio feedback de seleção.
   */
  bar?: "replace" | "inline" | "none";
  /** Label da contagem (singular/plural custom). Default "N selecionado(s)". */
  countLabel?: (count: number) => ReactNode;
  /** Texto do link de limpar. Default "Cancelar seleção". */
  clearLabel?: ReactNode;
  /**
   * Total de selecionados ENTRE PÁGINAS, vindo da tela (quando a seleção
   * persiste fora do DataTable). Quando presente, vence a contagem interna
   * da página na barra.
   */
  totalSelected?: number;
  /**
   * "Limpar TODAS as páginas" — quando presente, o link de limpar da barra
   * chama este callback (além de limpar a seleção interna da página).
   */
  onClearAll?: () => void;
};

/* ── DataTableProps principal ───────────────────────────────────── */

export type DataTableProps<T> = {
  /** Dados client mode. NÃO passar junto com `fetchData` — quando ambos presentes, `fetchData` ganha. */
  rows?: T[];
  /** Server mode — quando definido, o DataTable delega filter/sort/pagination ao servidor.
   *  A função deve ser estável (`useCallback`) pra evitar refetch em loop. */
  fetchData?: (params: GridFetchParams) => Promise<GridFetchResult<T>>;
  /**
   * Total de linhas NO SERVIDOR — vale nos dois caminhos de server mode.
   *
   * - com `fetchData`: opcional; quando ausente usa o `total` da resposta.
   * - com `processingMode="server"`: é a **única** fonte do total, porque não
   *   há resposta de onde tirá-lo. Sem ele o rodapé mostra só o tamanho do
   *   lote recebido ("1–N de N") e não oferece página seguinte.
   * - em client mode (o default): **ignorado** — quem conta é o pipeline local.
   */
  rowCount?: number;

  /**
   * Quem processa as `rows`: o DataTable ou o servidor. Default `"client"`.
   *
   * - `"client"` (default) — o pipeline local roda inteiro sobre `rows`:
   *   filtro → busca → ordenação → fatia da página. É o comportamento de hoje.
   * - `"server"` — **nada** disso roda. As `rows` são renderizadas na ordem e
   *   na quantidade em que chegaram, porque já são a página pronta: a tela
   *   buscou, filtrou, ordenou e fatiou no servidor. O DataTable vira a
   *   superfície — emite `onFilterModelChange`, `onSearchChange`,
   *   `onSortModelChange` e `onPaginationModelChange`, e espera `rows` novas.
   *
   * ⚠️ **É tudo ou nada, e o nome é `processingMode` por causa disso.** Desligar
   * só a paginação seria pior que não ter a prop: uma tabela que pagina no
   * servidor e continua ORDENANDO o lote recebido ordena 25 linhas como se
   * fossem as 1.000, e o filtro local apaga linhas que o `rowCount` continua
   * contando — o corpo mostra 7, o rodapé diz "1–25 de 1.000", e nada na tela
   * indica qual dos dois está errado. **Paginar no servidor** e processar no
   * cliente não é combinação válida: fronteira de página só existe sobre um
   * conjunto já filtrado e já ordenado. É o que `fetchData` já significa aqui
   * ("delega filter/sort/pagination ao servidor"), então **"server" quer dizer
   * a mesma coisa nos dois caminhos**.
   *
   * ⚠️ **O caso ESPELHADO é válido e esta prop NÃO o atende.** Filtrar e buscar
   * no servidor mantendo paginação e ordenação locais é legítimo e comum (lote
   * recortado pelo backend, pequeno o bastante pra tabela cuidar do resto) — e
   * `processingMode` não serve, porque desliga os quatro de uma vez. Pior: esse
   * caso sofre hoje um **double-filter silencioso**, com ou sem esta prop. Quem
   * passa `filterModel` controlado e `rows` já filtradas vê o `applyFilters`
   * local rodar de novo sobre o lote — no-op quando as semânticas coincidem, e
   * **perde linha** quando divergem (busca de banco acento-insensível, collation
   * ≠ `localeCompare`, campo que a coluna não declara virando `undefined`). Não
   * há flag pra esse recorte; é pendência conhecida, não um caso que o `"server"`
   * resolva.
   *
   * ### Qual dos dois caminhos de server mode usar
   *
   * | | quem dispara a request | quando |
   * |---|---|---|
   * | `fetchData` | o DataTable | a tela não tem camada de dados própria |
   * | `processingMode="server"` + `rows` | a tela | já existe react-query/SWR/RTK-Query dono do fetch, com cache e invalidação |
   *
   * ⚠️ **O `pageSize` da tabela tem que ser o do servidor.** O texto do range
   * do rodapé é aritmética sobre `page × pageSize`, nunca uma contagem do
   * corpo: com `initialPageSize: 25` e um lote de 10, ele diz "1–25" sob 10
   * linhas. Declare `paginationConfig.initialPageSize` igual ao tamanho de
   * página da sua API (e `pageSizeOptions` só com valores que ela aceita).
   *
   * ✅ **Filtro que zera o resultado dá o mesmo vazio dos três modos** (desde
   * `v0.71.0`): "Nenhum dado encontrado" **com o botão de limpar filtros**, já
   * cabeado. Antes, nos dois caminhos de server o total ia a 0 e a tela dizia
   * "Nenhum dado cadastrado" — *"não existe nada"* — **sem a saída de limpar**,
   * justamente quando ela é mais necessária. Em server o total é o de DEPOIS
   * do filtro: ele não sabe distinguir "não existe" de "não casou", então
   * afirmar o primeiro é afirmar algo falso.
   *
   * ⚠️ **Isto mudou o `fetchData` também**, que é comportamento antigo, e foi
   * deliberado: ninguém depende de um vazio que mente e prende (L-070). Sem
   * filtro nenhum e total 0, segue "Nenhum dado cadastrado" nos três modos —
   * esse é verdadeiro.
   *
   * Os dois **não se somam**: com `fetchData` presente o DataTable já é server
   * mode e esta prop é ignorada (`fetchData` vence `rows`, e é sobre `rows`
   * que ela manda). O botão Refresh da toolbar também só funciona com
   * `fetchData` — em `processingMode="server"` quem recarrega é a tela, então
   * passe `toolbar.enableRefresh: false` (sem isso sai `console.warn` em DEV).
   */
  processingMode?: "client" | "server";
  columns: DataTableColumnDef<T>[];
  /** Função pra extrair id da row. Default: row.id */
  getRowId?: (row: T) => GridRowId;

  /**
   * Grab-to-scroll horizontal — arrastar o corpo da tabela (mouse/pen) pra
   * rolar lateralmente, equivalente ao `useGrabToScroll` legado. Um arrasto só
   * inicia após cruzar um threshold (~6px), preservando clique/seleção de
   * célula; o scroll por roda do mouse permanece intacto. Pulado em touch
   * (scroll nativo já funciona). **Nativo — default `true`**; passe
   * `grabToScroll={false}` pra desabilitar.
   */
  grabToScroll?: boolean;

  /**
   * Arrastar o cabeçalho pra reordenar as colunas (`v0.72.0`). **Default `true`** — com ele,
   * o DataTable se comporta exatamente como sempre: qualquer cabeçalho (menos o
   * da coluna `actions`) arrasta com o mouse, e Espaço/Enter "pega" a coluna
   * pelo teclado.
   *
   * Passe `false` quando a ordem das colunas é decidida **fora** da grade (um
   * painel próprio da tela, salvo por usuário). Aí a grade deixa de ser uma
   * segunda fonte de ordem: nenhum cabeçalho arrasta (mouse nem teclado), o
   * cursor não indica arrasto, Espaço/Enter no cabeçalho não pegam a coluna e o
   * cabeçalho deixa de ser parada de Tab. O clique continua ordenando a coluna
   * (`sortable`).
   *
   * É independente de `toolbar.enableColumns`: aquele liga/desliga o popover
   * "Colunas" (visibilidade, fixar, ordem por lista); este só governa o arrasto
   * no cabeçalho. Quem esconde o popover e não passa `false` aqui continua com
   * o arrasto ativo.
   */
  enableColumnReorder?: boolean;

  /**
   * Auto-fit das colunas ao container. Quando true (default), o DataTable
   * observa o container via ResizeObserver e:
   *   1) Mede o conteúdo das primeiras N rows (canvas) pra calcular width ideal
   *   2) Distribui espaço sobrando entre colunas SEM `col.width` explícito
   *
   * Colunas com `col.width` definido pelo consumer mantêm largura fixa.
   * Resize manual pelo usuário sobrescreve o auto-fit (drag "trava" a coluna).
   *
   * Para desativar e manter widths estáticos (comportamento legacy), passe `false`.
   * Default: `true`.
   */
  autoFit?: boolean;

  /**
   * Mostra o ícone do tipo de cada coluna no cabeçalho (Hash, User, AtSign…) — o do tipo
   * registrado OU o `icon` explícito da coluna, que ocupam o mesmo slot. Default `true`.
   *
   * `false` desliga os dois e também a largura que o ícone reservava (21px) no cálculo do
   * `autoFit`. Serve cabeçalho denso, onde o ícone disputa espaço com o título.
   */
  showTypeIcons?: boolean;

  /** Toolbar config (default: tudo enabled) */
  toolbar?: DataTableToolbarConfig;

  /** Paginação config */
  paginationConfig?: DataTablePaginationConfig;

  /** Selection config */
  selectionConfig?: DataTableSelectionConfig;

  /** Visual */
  density?: TableDensity;
  onDensityChange?: (density: TableDensity) => void;
  /** Override dos items do toggle de density. Default 3 items (compact/standard/comfortable).
   *  Use pra customizar ícones/labels ou esconder algum modo. */
  densityItems?: ToolbarSegmentedItem<TableDensity>[];
  cardBreakpoint?: number | false;
  className?: string;

  /**
   * Sort controlado. Aceita single (1 criterio) ou array (multi-sort).
   * Array vazio = sem sort. Callback sempre retorna array.
   */
  sortModel?: SortModel | SortModel[] | null;
  onSortModelChange?: (model: SortModel[]) => void;

  /** Paginação controlada */
  paginationModel?: PaginationModel;
  onPaginationModelChange?: (model: PaginationModel) => void;

  /** Selection controlada */
  selectionModel?: GridSelectionState;
  onSelectionModelChange?: (model: GridSelectionState) => void;

  /** Filters controlados */
  filterModel?: FilterModel;
  onFilterModelChange?: (model: FilterModel) => void;

  /** Lista de field names que devem aparecer como chips placeholder nativos na
   *  toolbar — visíveis desde o load inicial mesmo sem valor preenchido.
   *  Cada field listado renderiza um chip mostrando APENAS o nome da coluna
   *  (sem operador, sem value), pronto pra usuário clicar e preencher.
   *
   *  Use case: dashboards onde o set de filtros relevantes é conhecido de
   *  antemão (ex: Status, Categoria, Atribuído) — reduz cliques de
   *  "abrir popover de Filtros + adicionar filtro" pra zero.
   *
   *  Comportamento:
   *   - Chip placeholder fica visível enquanto a coluna NÃO tem filtro com valor
   *     no `filterModel`. Quando user preenche valor (via click no chip ou via
   *     popover de Filtros), o chip vira um filtro normal e o "placeholder" some
   *     automaticamente. Quando user remove o valor (X), o placeholder reaparece.
   *   - Items vazios persistentes NÃO aparecem no popover de Filtros (esse
   *     popover lista apenas filtros reais com valor no filterModel).
   *   - Cleanup automático de filtros vazios em outras situações é PRESERVADO
   *     intacto — esta prop só adiciona chips placeholders extras na toolbar.
   *   - Quando user clica no X de um chip placeholder, ele é "descartado" pra
   *     a sessão (state interno do componente). Pra trazer de volta, reload.
   *   - Entrada em forma de objeto com `dismissable: false` → chip FIXO: o
   *     placeholder vazio não renderiza o X (nunca sai da toolbar). O X do chip
   *     PREENCHIDO continua — limpa o valor e o chip volta a placeholder.
   *     Use case: filtros "de regra" que devem estar sempre à mão.
   *
   *  Implementação: lista de fields é prop pura — não modifica `filterModel`.
   */
  showEmptyFilterChips?: Array<string | { field: string; dismissable?: boolean }>;

  /**
   * Destaca o chip de filtro APLICADO (com valor): borda sólida de marca sobre
   * `bg-brand-subtle`, com o valor em `fg-brand`. Default `false` — sem a prop,
   * todo chip usa o tracejado neutro de sempre.
   *
   * **Mora aqui, colado no `showEmptyFilterChips`, porque é o par dele.** O
   * destaque existe pra contrastar com o chip VAZIO: é a barra que tem os dois
   * tipos que não dava pra varrer com o olho. Numa barra onde todo chip visível
   * já está aplicado ele não distingue nada — só muda a cor de tudo. Então a
   * regra prática é curta: **ligou `showEmptyFilterChips`, considere ligar este
   * também**; não ligou, provavelmente não vale.
   *
   * Opt-in e não derivado de `isEmpty` por decisão do mantenedor (2026-11-04):
   * a maioria das telas não usa chip pré-definido, e ali o destaque automático
   * só repintava a barra inteira.
   */
  highlightAppliedFilterChips?: boolean;

  /**
   * Disparado quando o usuário clica "Limpar todos" nos chips de filtro —
   * DEPOIS de limpar o filterModel interno. Gancho pra tela zerar filtro
   * próprio que vive fora do filterModel (ex.: builder avançado em SQL).
   */
  onFiltersClearAll?: () => void;

  /**
   *  Configuração do drawer de Filtros (funil). O botão funil da toolbar abre um
   *  drawer lateral com TODOS os filtros em lista vertical (1 linha por coluna,
   *  widget do registry, aplicação LIVE). O drawer não OFERECE escolha de operador,
   *  mas RESPEITA o que já está no `filterModel`: campo com filtro vigente é
   *  desenhado e reescrito com o operador dele (`isNoneOf`, `between`,
   *  `notContains`…); campo sem filtro nasce com o default do tipo. O query builder
   *  avançado (AND/OR + operadores explícitos + SQL) vive no menu de Configurações
   *  da toolbar.
   *
   *  Prop OPCIONAL — só pra customizar o drawer; o funil aparece sempre que
   *  `toolbar.enableFilters !== false` e há colunas filtráveis.
   */
  simpleFilter?: {
    /**
     * Fields que NÃO devem aparecer no drawer (mesmo sendo filtráveis).
     * Útil pra ocultar filtros que só fazem sentido no advanced. Default [].
     */
    hiddenFields?: string[];
    /** Override do título do drawer. Default "Filtros". */
    title?: string;
    /** Tamanho do drawer. Default "md" (400px). */
    size?: "sm" | "md" | "lg" | "xl";

    /**
     * Abertura CONTROLADA do drawer. Presente ⇒ a prop manda e o estado interno
     * deixa de decidir: o funil da toolbar, o X, o Esc e o backdrop passam a só
     * AVISAR por `onOpenChange`. Ausente (o default) ⇒ estado interno, exatamente
     * como sempre foi — o funil abre, o X fecha.
     *
     * Use quando um controle FORA do `DataTable` precisa abrir o funil: um botão
     * "Filtrar" do cabeçalho da tela, um atalho de teclado, um deep-link.
     *
     * ⚠️ Passar `open` sem `onOpenChange` prende o drawer no valor da prop — as
     * três saídas do usuário (X, Esc, backdrop) ficam inertes, sem nada na tela
     * dizendo por quê. É a L-070 (estado sem saída). O componente não troca de
     * contrato por causa disso (uma prop que só manda às vezes seria pior), mas
     * emite `console.warn` em DEV nomeando a prop e a consequência.
     */
    open?: boolean;

    /**
     * Avisado sempre que algo PEDE pra abrir ou fechar o drawer: o funil da
     * toolbar, o X do header, o botão "Fechar" do rodapé, o Esc e o backdrop
     * (mobile). Recebe o estado pretendido.
     *
     * Dispara nos DOIS modos, controlado e não-controlado — é notificação de
     * intenção, não controle. Sem `open`, o drawer continua abrindo e fechando
     * sozinho e o callback só OBSERVA (telemetria, badge, sincronizar um estado
     * espelho). Mesmo par do `showHistory`/`onShowHistoryChange` do `Gantt`.
     */
    onOpenChange?: (open: boolean) => void;
  };

  /** Search controlado */
  search?: string;
  onSearchChange?: (search: string) => void;

  /** Row callbacks */
  onRowClick?: (row: T) => void;
  onRowChange?: (row: T) => void;
  getRowClassName?: (params: { row: T; index: number }) => string;

  /** Inline edit — Fase D.
   *  Disparado no commit (Enter/blur) de uma celula editavel.
   *  Pode retornar Promise<void> — Fase F.1: DataTable mostra spinner na cell
   *  enquanto await, mantem edit mode aberto, e fecha apenas no resolve.
   *  No reject, edit mode fica aberto pro user corrigir/cancelar.
   *  Em server mode: chame seu endpoint PUT/PATCH aqui retornando a Promise.
   *  Em client mode: aplique mutacao sincrona no array de `rows`. */
  onCellEditCommit?: (params: {
    id: GridRowId;
    field: string;
    value: unknown;
    oldValue: unknown;
    row: T;
  }) => void | Promise<void>;

  /** Totalizers footer — Fase E.2. Quando true, renderiza row sticky no fim do body
   *  com agregacoes definidas por `column.aggregate`. */
  showTotalizers?: boolean;
  /** Server-mode override: valores pre-computados por coluna (field → ReactNode).
   *  Quando definido pra um field, ignora `column.aggregate` e usa esse valor.
   *  Use pra mostrar agregacoes globais do dataset (sum de TODAS as rows, nao
   *  apenas as da pagina atual). */
  aggregateRow?: Record<string, ReactNode>;

  /** Virtualização — Fase F.3. Quando true, renderiza apenas as rows visíveis
   *  na viewport (+ buffer) via @tanstack/react-virtual. Recomendado pra >500 rows.
   *  Trade-off: row heights ficam fixas (deriva de density). Default false. */
  virtualize?: boolean;
  /** Override do tamanho estimado de row em px (default deriva de density:
   *  compact=40, standard=56, comfortable=64). */
  estimateRowHeight?: number;
  /** Rows extras renderizadas antes/depois da viewport pra suavizar scroll. Default 10. */
  overscan?: number;

  /** Agrupamento — Fase F.4. Field pelo qual agrupar as rows (controlled).
   *  Quando definido: rows são reorganizadas em grupos com headers expansíveis.
   *  Compatível com virtualize, search, filter, sort. Pagination é desligada
   *  automaticamente. V1 = 1 field; nested fica pra V2.
   *
   *  Padrão controlled/uncontrolled: passe `groupBy` + `onGroupByChange` (controlled)
   *  OU `defaultGroupBy` (uncontrolled). Sem nenhum dos dois, não há agrupamento.
   *  Saved views podem alternar groupBy via `applyView` (sempre dispara o callback). */
  groupBy?: string;
  /** Valor inicial de groupBy quando uncontrolled (sem `groupBy` prop). */
  defaultGroupBy?: string;
  /** Callback quando groupBy muda (controlled OU saved view aplica). */
  onGroupByChange?: (groupBy: string | undefined) => void;
  /** Quando true, todos os grupos iniciam expandidos. Default true. */
  defaultGroupExpanded?: boolean;
  /** Override do header do grupo — recebe `group` (label/count/rows/isExpanded)
   *  + `toggle()`. Retorna ReactNode que substitui o layout default (column-aligned).
   *  Use pra free-form: title customizado, ações inline, badges, etc.
   *  Sem este prop, o default é column-aligned com chevron + label + count +
   *  subtotalizers nas cells correspondentes. */
  renderGroupHeader?: (params: {
    group: {
      key: string;
      field: string;
      value: unknown;
      label: string;
      count: number;
      isExpanded: boolean;
    };
    toggle: () => void;
  }) => ReactNode;
  /** Override do conteúdo do grupo quando expandido — recebe `group` com
   *  as rows do grupo. Retorna ReactNode que ocupa row inteira (não alinhado
   *  às colunas). Use pra sub-tabela, lista, cards, qualquer coisa.
   *  Sem este prop, default = renderizar cada row como TableRow normal
   *  (mesmas colunas da tabela principal). */
  renderGroupContent?: (params: {
    group: {
      key: string;
      field: string;
      value: unknown;
      label: string;
      count: number;
      rows: T[];
    };
  }) => ReactNode;

  /** Row expansion — Fase F.4b. Quando definido, click numa cell de coluna
   *  `expandable: true` abre slot expandido abaixo da row com conteúdo livre.
   *  Mutuamente exclusivo com `groupBy` (groupBy tem precedência se ambos). */
  renderRowExpansion?: (params: { row: T }) => ReactNode;
  /**
   * Quais linhas aceitam expansão. Ausente = **todas**, que é o comportamento
   * de sempre — a prop só existe pra tirar o chevron de linha que não tem o que
   * mostrar (sem filho, sem detalhe).
   *
   * Recusar uma linha tira as DUAS coisas: o chevron **e** a resposta ao clique
   * (`onClick`, `aria-expanded`, `data-expandable` e o cursor saem junto).
   * Chevron que não faz nada é pior que chevron ausente — o usuário clica, nada
   * acontece, e ele não sabe se é defeito ou se não há nada ali.
   *
   * O lugar do chevron continua **reservado** na célula recusada (espaçador do
   * mesmo tamanho), pra que o texto da coluna não dance entre linhas que
   * expandem e linhas que não. Mesma escolha que o `tree-data` já faz pro
   * nó-folha.
   *
   * Uma linha já aberta que o predicado passe a recusar **fecha** — manter o
   * painel aberto sem chevron pra fechá-lo é o estado que apaga a própria saída
   * (L-070).
   *
   * Só vale pra row-expansion (`renderRowExpansion`). Em `groupBy` e em
   * `getTreeDataPath` quem decide o chevron é a própria hierarquia.
   *
   * @example
   * isRowExpandable={(row) => row.itens.length > 0}
   */
  isRowExpandable?: (row: T) => boolean;
  /**
   * IDs controladas de rows expandidas. Quando passado, expansion fica
   * controlled — consumer responsável por atualizar via `onExpandedRowIdsChange`.
   * Quando omitido, primitive usa state interno (uncontrolled).
   */
  expandedRowIds?: GridRowId[];
  /** Valor inicial de rows expandidas quando uncontrolled. Default `[]`. */
  defaultExpandedRowIds?: GridRowId[];
  /** Callback quando o set de rows expandidas muda (toggle, single-expand, view aplicada). */
  onExpandedRowIdsChange?: (ids: GridRowId[]) => void;
  /** Quando true, abrir uma row colapsa as demais. Default false (múltiplas abertas). */
  singleExpand?: boolean;

  /* ── Tree-data (hierarquia multi-nível) — Fase F.4c ─────────────── */

  /**
   * Tree-data hierárquico multi-nível (padrão AG Grid). Recebe uma row FLAT e
   * retorna o caminho hierárquico dela (ex: `["Ana"]`, `["Ana", "Bruno"]`,
   * `["Ana", "Bruno", "Carla"]`). O DataTable reconstrói a árvore a partir
   * desses caminhos e renderiza:
   *   - Indentação por nível na coluna primária (ver `treeColumn`)
   *   - Chevron expand/collapse por nó com filhos
   *   - (Opcional) contagem de descendentes via `treeData.showDescendantCount`
   *
   * As rows continuam FLAT no `rows` prop — apenas o caminho define a hierarquia.
   * Compatível com search/filter/sort (operam sobre as rows; a árvore é
   * reconstruída do resultado). **Pagination é desligada automaticamente** —
   * paginar quebraria a hierarquia. Em server-mode tree-data não é suportado
   * (passe todas as rows do escopo via `rows` + `virtualize`).
   *
   * Mutuamente exclusivo com `groupBy` e `renderRowExpansion` — se mais de um
   * estiver definido, a precedência é `groupBy` > `getTreeDataPath` >
   * `renderRowExpansion`.
   *
   * O estado de expansão dos nós reusa `expandedRowIds` / `defaultExpandedRowIds`
   * / `onExpandedRowIdsChange` (mesma máquina de row-expansion).
   */
  getTreeDataPath?: (row: T) => Array<string | number>;
  /** Ajustes do modo tree-data. */
  treeData?: {
    /**
     * Mostra a contagem de descendentes ao lado do label do nó (ex: "Ana (12)").
     * Default `false`.
     */
    showDescendantCount?: boolean;
    /**
     * Estado de expansão default dos nós com filhos. `true` = árvore inteira
     * começa aberta; `false` = só as raízes aparecem. Default `true`.
     */
    defaultExpanded?: boolean;
  };

  /** Slots de feedback custom */
  renderEmpty?: ReactNode;
  renderLoading?: ReactNode;
  renderNoResults?: ReactNode;
  /** Loading externo (sem fetchData ainda — útil pra estados iniciais). */
  loading?: boolean;

  /**
   * Avisa a sua tela que o `fetchData` **rejeitou**. Recebe a mensagem do erro.
   *
   * Até a `v0.71.0` a falha era **invisível e permanente**: o hook guardava o erro
   * e ninguém o lia. Na tela, `isLoading` descia, as linhas da página anterior
   * ficavam, o rodapé seguia na página nova — e nada mudava mais, porque não há
   * nova resposta pra corrigir o estado. O usuário via uma tabela coerente
   * afirmando a página errada, sem sinal nenhum de que algo falhou.
   *
   * O DS não inventa um estado de erro na sua tela: ele **avisa**, e o aviso é
   * seu — um toast, um banner acima da tabela, um botão de tentar de novo
   * (`ref.current.refresh()`). Sem a prop, o comportamento é o de sempre.
   *
   * O que o DS faz sozinho, porque é correção e não decisão de UI: **esconde o
   * texto do range do rodapé** enquanto a última busca está falha — ele seria a
   * única afirmação FALSA sobre o que está na tela. Os controles de página
   * continuam, e o range volta na primeira resposta que chegar.
   *
   * ⚠️ Só dispara pelo `fetchData` (server mode), e só pela request **corrente**:
   * uma request superada por outra mais nova é descartada antes, então trocar de
   * página rápido não vira erro na sua tela.
   */
  onError?: (error: string) => void;

  /**
   * O que o CORPO e o RODAPÉ mostram enquanto um carregamento está em vôo.
   *
   * - `"skeleton"` (default) — corpo e rodapé viram esqueleto a cada carregamento.
   * - `"keep"` — as linhas do resultado ANTERIOR continuam na tela e o rodapé
   *   segue navegável. A raiz ganha `aria-busy="true"` e uma live region
   *   `sr-only` anuncia que as linhas estão defasadas. Tira o "pisca" de trocar
   *   de página em server mode.
   *
   * ⚠️ **Sem resultado anterior não há o que manter**, e corpo vazio seria pior que
   * esqueleto: na PRIMEIRA carga (e sempre que a última resposta veio sem linhas)
   * o `"keep"` cai no esqueleto sozinho. Não é preciso alternar a prop.
   *
   * ⚠️ **O rodapé é OTIMISTA, e é o comportamento mais surpreendente da prop:**
   * `page` e os botões mudam no clique, as linhas só na resposta — durante o vôo
   * eles já apontam pra página seguinte enquanto o corpo mostra a anterior. Isso
   * é intencional (eles dizem pra ONDE você vai, não o que está na tela), mas o
   * TEXTO do range afirmaria algo falso sobre o corpo, então ele é escondido
   * (`hideRange`) enquanto as linhas estão defasadas e volta na resposta.
   *
   * Vale nos dois modos — o guard é "existe linha pra manter?", não "o modo é
   * server?". Em server mode o resultado anterior é preservado pelo
   * `useDataTableQuery`; em **client mode quem preserva é o consumidor**, que
   * continua passando `rows` enquanto levanta o `loading`. Zerar `rows` junto
   * cai no esqueleto, pelo mesmo motivo da primeira carga.
   */
  loadingMode?: "skeleton" | "keep";

  /**
   * Opt-in pra persistir estado da tabela no localStorage (schema v4 — workspace "Default").
   * Persiste: density, sortModel, pageSize, currentPage, columnWidths, pinnedColumns,
   * hiddenColumns, columnOrder, filterModel, search, viewMode, groupBy, expandedRowIds,
   * lastActiveViewId. Ver `hooks/state-persistence-utils.ts` (fonte de verdade do shape).
   * Use ids estaveis por tela (ex: "clients-table"). Chame `ref.current.resetPersistedState()` pra limpar.
   */
  persistId?: string;

  /**
   * Service para Saved Views — opt-in. Default: mock que usa localStorage.
   * Pra producao, passar adapter que chama API REST. Requer persistId pra escopo.
   */
  savedViewsService?: SavedViewsService;

  /**
   * Views pre-definidas pelo desenvolvedor — sempre aparecem antes das views
   * criadas pelo usuario, nao podem ser editadas/deletadas. Use pra configurar
   * presets contextuais (ex: "Ativos", "Inadimplentes", "Mensal").
   *
   * Aparecem como tabs apos a "Default" e antes das `userViews`. Cada preset
   * deve ter `id` unico estavel (recomendado prefixo `preset:`).
   */
  defaultViews?: DataTablePresetView[];

  /**
   * Permite o usuário criar/salvar novas visões (botão "+" das views). Default
   * `true`. Passe `false` pra exibir SÓ as visões pré-definidas (`defaultViews`
   * + Default) — sem o "+", read-only.
   */
  allowCreateView?: boolean;

  /**
   * Quantas abas de visão cabem na barra, **contando a "Default"**. Default `3`,
   * ou seja **2** presets de `defaultViews` viram aba.
   *
   * ⚠️ O excedente é CORTADO (`.slice()` em `TableToolbarViews`) — em DEV sai um
   * `console.warn` nomeando as visões que não vão aparecer e o valor que resolve; em
   * produção o corte é silencioso. Com 3
   * presets e o default, o terceiro simplesmente não aparece — sem erro, sem aviso.
   * Até 2026-08-14 esta prop não existia no `DataTable` (só dentro do
   * `TableToolbarViews`, inalcançável), então o consumidor não tinha como aumentar e
   * a única saída era remover um preset. Se você precisa de N abas fixas, passe
   * `maxViewTabs={N + 1}`.
   *
   * Lembre que a aba **Default já é a visão sem filtro** — preset "Todos"/"Todas"
   * duplica ela e gasta um slot.
   */
  maxViewTabs?: number;

  /* ── View mode (table OR kanban) ──────────────────────────────── */

  /**
   * Modo de visualização — `"table"` (default) ou `"kanban"`. Pode ser
   * controlado (passar `viewMode` + `onViewModeChange`) ou uncontrolled
   * (passar `defaultViewMode`). Quando `"kanban"`, requer `kanbanConfig`.
   */
  viewMode?: DataTableViewMode;
  /** Modo inicial pra uso uncontrolled. Default: `"table"`. */
  defaultViewMode?: DataTableViewMode;
  /** Callback quando o consumer alterna a view. */
  onViewModeChange?: (mode: DataTableViewMode) => void;
  /**
   * Configuração da view Kanban — obrigatório quando `viewMode="kanban"`.
   * Veja `DataTableKanbanConfig` para detalhes.
   */
  kanbanConfig?: DataTableKanbanConfig<T>;
  /**
   * Configuração da view Lista — obrigatório quando `viewMode="list"`.
   * Renderiza as rows processadas (filter+search+sort) como cards de lista,
   * reusando o `<List>` do DS (mesma toolbar do DataTable; só o corpo troca).
   * `hierarchical` aninha por `getTreeDataPath` (árvore). Veja `DataTableListConfig`.
   */
  listConfig?: DataTableListConfig<T>;
};

/** Estado passado ao `renderItem` da view Lista. */
export type DataTableListRenderState = {
  /** Profundidade na árvore (0 = raiz). Sempre 0 em lista flat. */
  depth: number;
  /** Nó expandido (hierárquico). */
  open: boolean;
};

/**
 * Configuração da view Lista do DataTable (`viewMode="list"`).
 * O DataTable mantém a própria toolbar (busca/filtros/views/ações) e só
 * substitui o corpo por um `<List>` alimentado pelas rows processadas.
 */
export type DataTableListConfig<T> = {
  /** Render do card de cada row (recebe a row + estado de árvore). */
  renderItem: (row: T, state: DataTableListRenderState) => ReactNode;
  /**
   * Lista em árvore — aninha por caminho raiz→self. Default `false` (lista flat).
   * Usa `listConfig.getPath` se definido, senão o `getTreeDataPath` do DataTable.
   * Permite tabela FLAT (paginada) + lista em ÁRVORE no mesmo DataTable.
   */
  hierarchical?: boolean;
  /**
   * Caminho raiz→self pra aninhar SÓ a view Lista — independente do tree-data
   * da tabela. Sem ele, cai no `getTreeDataPath` do DataTable (que também liga o
   * tree-data na tabela e desliga paginação).
   */
  getPath?: (row: T) => Array<string | number>;
  /** Nós expandidos no mount (hierárquico). Default `true`. */
  defaultExpanded?: boolean;
  /**
   * Pagina a view Lista (flat) usando a mesma paginação da tabela + mostra o
   * footer. Default `false` (mostra todas as rows processadas). Ignorado quando
   * `hierarchical` (árvore desliga paginação).
   */
  paginated?: boolean;
  /** Menu "⋯" por item (reusa o do `<List>`). */
  getMenuItems?: (row: T) => import("../List").ListMenuItem[];
};

/** View pre-definida pelo dev (read-only) — passada via prop `defaultViews`.
 *  Shape de `state` é **idêntico** a `SavedView["state"]` (type unificado
 *  `DataTableSavedViewState`) — presets e saved views são interoperáveis. */
export type DataTablePresetView = {
  /** Id unico e estavel — sugerido prefixo `preset:` (ex: "preset:ativos"). */
  id: string;
  /** Label da view no tab e no popover. */
  name: string;
  /** Estado completo capturado (mesmo shape de SavedView.state). */
  state: import("./services/saved-views.types").DataTableSavedViewState;
};

/* ── Snapshot completo do estado (pra DataTableRef.getState) ────── */

export type DataTableState = {
  density: TableDensity;
  /** Multi-sort: array de criterios. */
  sortModel: SortModel[];
  paginationModel: PaginationModel;
  selectionModel: GridSelectionState;
  filterModel: FilterModel;
  search: string;
  columnWidths: Record<string, number>;
  pinnedColumns: Record<string, ColumnPinned>;
  hiddenColumns: Set<string>;
  columnOrder: string[];
};

export type DataTableRef = {
  /** No-op em client mode (server mode dispara refetch). */
  refresh: () => void;
  getState: () => DataTableState;
  getSelectedIds: () => GridRowId[];
  getSelectedCount: () => number;
  clearSelection: () => void;
  /** Dispara o download CSV no escopo escolhido (mesma logica do dropdown Exportar). */
  exportCsv: (scope: "all" | "filtered" | "selected") => void;
  /** Limpa o estado persistido no localStorage (no-op se persistId nao foi passado). */
  resetPersistedState: () => void;
  /**
   * Tree-data: expande TODOS os nós da árvore de uma vez. No-op quando a tabela
   * não está em modo tree-data (sem `getTreeDataPath`). Opera sobre todas as
   * rows pós-filtro/sort (tree-data desliga paginação), respeitando
   * `treeData.defaultExpanded`. Pareia com `collapseAllTree`.
   */
  expandAllTree: () => void;
  /**
   * Tree-data: recolhe TODOS os nós da árvore de uma vez. No-op quando a tabela
   * não está em modo tree-data (sem `getTreeDataPath`). Pareia com `expandAllTree`.
   */
  collapseAllTree: () => void;
};
