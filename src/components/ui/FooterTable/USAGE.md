# FooterTable — USAGE

Footer de tabela com paginação + page-size select + range display + selection count.

## Quando usar
- Rodapé de qualquer `<Table>` ou `<DataTable>` (já é embutido no DataTable)
- Listas paginadas com seleção múltipla

## Import
```tsx
import { FooterTable } from "@/components/ui/FooterTable";
```

## Props essenciais
| Prop | Tipo | Default | Função |
|---|---|---|---|
| `totalCount` | number | — | Total de registros |
| `page` | number | — | Página atual (1-indexed) |
| `pageSize` | number | — | Tamanho da página atual |
| `onPageChange` | (page: number) => void | — | Callback de paginação |
| `onPageSizeChange` | (size: number) => void | — | Troca de page-size. ⚠️ **O handler é responsável por voltar à página 1** — o FooterTable NÃO dispara mais um `onPageChange(1)` junto (behavior change 2026-10: o 2º evento ia com o pageSize antigo e, em modo controlado, desfazia a troca) |
| `pageSizeOptions` | number[] | [10, 25, 50, 100] | Opções do select |
| `selectionCount` | number | 0 | Quantos selecionados (acrescenta "· N selecionado(s)" ao lado do range) |
| `pageSizeLabel` | string | "Linhas" | Label do select de page-size |
| `rowLabel` | string | "registros" | Sufixo do range (ex "contas") |
| `locale` | string | "pt-BR" | Locale pra formatar números do range |
| `hidePageSize` | boolean | false | Esconde select de page-size |
| `hideRange` | boolean | false | Esconde "1–10 de 87 registros" |
| `hideFirstLast` | boolean | false | Esconde botões « » |

## Exemplo mínimo
```tsx
<FooterTable
  totalCount={87}
  page={currentPage}
  pageSize={10}
  onPageChange={setPage}
  // reset de página é responsabilidade do handler (ver tabela acima)
  onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
  selectionCount={selectedIds.length}
/>
```

## FooterTableSkeleton
Estado loading do footer — usado pelo DataTable enquanto a primeira chamada de `fetchData` não retornou `totalCount`. Mantém a mesma silhueta do footer real pra evitar layout shift.

```tsx
import { FooterTableSkeleton } from "@/components/ui/FooterTable";

<FooterTableSkeleton pageButtonCount={5} />
```

| Prop | Tipo | Default | Função |
|---|---|---|---|
| `pageButtonCount` | number | 5 | Quantos botões de página simular |
| `className` | string | — | className extra no `<footer>` |

## Cuidados / Gotchas
- Calcula range "1–10 de 87 registros" automaticamente (sufixo customizável via `rowLabel`)
- Empilha vertical em mobile (`flex-col <sm`) — layout fixo, sem custom
- `selectionCount > 0` acrescenta "· N selecionado(s)" ao lado do range — NÃO substitui o range; pra esconder o range use `hideRange`
- Default `rowLabel = "registros"`. Até a versão desta mudança o default era `"rows"`, e o rodapé saía misto ("1–10 de 87 rows") — dentro do `DataTable` sem saída, porque ele não repassava a prop. Lá, use `paginationConfig.rowLabel`
- O range é `whitespace-nowrap` e não trunca: um `rowLabel` de ~19 caracteres ou mais estoura o rodapé na largura mínima em que ele aparece (640px). Use um substantivo ("transferências", "contas a receber" cabem), não uma frase
- Pra usar fora de tabela, pode ser standalone — props são puramente paginação
