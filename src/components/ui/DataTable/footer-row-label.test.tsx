/**
 * O texto do intervalo no rodapé ("1–3 de 3 …").
 *
 * Até aqui o `DataTable` montava o `FooterTable` sem repassar `rowLabel`, e o
 * padrão do `FooterTable` era "rows": todo consumidor via "1–25 de 87 rows",
 * em inglês, no meio de um rodapé que já é pt-BR ("Linhas", "de", locale
 * pt-BR) — e não havia prop nenhuma pra trocar.
 */
import { describe, expect, it, beforeAll, vi } from "vitest";
import { render } from "@testing-library/react";
import { DataTable } from "./data-table";
import { FooterTable } from "../FooterTable";
import type { DataTableColumnDef } from "./data-table.types";

beforeAll(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
});

type Row = { id: string; nome: string };

const LINHAS: Row[] = [
  { id: "1", nome: "Alfa" },
  { id: "2", nome: "Beta" },
  { id: "3", nome: "Gama" },
];

/** O intervalo é um <span> com dois <strong> dentro: lê o texto inteiro dele. */
const intervalo = (container: HTMLElement) =>
  [...container.querySelectorAll("span")]
    .map((e) => (e.textContent ?? "").replace(/\s+/g, " ").trim())
    .find((t) => /^\d+–\d+ de \d+/.test(t)) ?? null;

const COLUNAS: DataTableColumnDef<Row>[] = [
  { field: "id", headerName: "ID" },
  { field: "nome", headerName: "Nome" },
];

describe("rodapé — o substantivo do intervalo", () => {
  it("o DataTable diz 'registros' quando a tela não escolhe nada", () => {
    const { container } = render(
      <DataTable<Row> rows={LINHAS} columns={COLUNAS} getRowId={(r) => r.id} />,
    );

    expect(intervalo(container)).toBe("1–3 de 3 registros");
  });

  it("o DataTable usa o substantivo que a tela passa em paginationConfig.rowLabel", () => {
    const { container } = render(
      <DataTable<Row>
        rows={LINHAS}
        columns={COLUNAS}
        getRowId={(r) => r.id}
        paginationConfig={{ rowLabel: "contas" }}
      />,
    );

    expect(intervalo(container)).toBe("1–3 de 3 contas");
  });

  it("o FooterTable sozinho também nasce em pt-BR", () => {
    const { container } = render(
      <FooterTable
        totalCount={87}
        page={1}
        pageSize={10}
        onPageChange={() => {}}
        onPageSizeChange={() => {}}
      />,
    );

    expect(intervalo(container)).toBe("1–10 de 87 registros");
  });
});
