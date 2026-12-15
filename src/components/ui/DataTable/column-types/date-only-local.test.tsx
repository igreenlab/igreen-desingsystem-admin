import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// O defeito só existe fora de UTC. O fuso é fixado ANTES de carregar os módulos,
// porque o `Intl.DateTimeFormat` do chip resolve o fuso quando é criado.
vi.hoisted(() => {
  (globalThis as unknown as { process: { env: Record<string, string> } }).process.env.TZ =
    "America/Sao_Paulo";
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DateColumnType } from "./definitions/date-column-type";
import { DatetimeColumnType } from "./definitions/datetime-column-type";
import { toDateMs } from "./_shared";

/**
 * O filtro de data mostra o dia que foi escolhido, não o anterior.
 *
 * O filtro guarda o dia como "YYYY-MM-DD" (`toIsoDate`, no fuso local) e o relia com
 * `new Date("YYYY-MM-DD")`, que o JavaScript trata como meia-noite em **UTC**. Em
 * Brasília (UTC-3) isso é 21h do dia anterior: o operador escolhia 10/12 e o chip e o
 * calendário mostravam 09/12. Medido no backoffice do iGreenPay (filtro "Última
 * atualização" das transações): escolher 10 → o chip dizia "entre 09 de dez".
 *
 * Pior que a tela: no período, o segundo clique parte do `from` já relido em 09/12 21h,
 * e o `toIsoDate` desse `from` grava "2026-12-09" — o valor do filtro muda sozinho.
 */

const HOJE = new Date(2026, 11, 15, 12, 0);

describe("data sem hora é lida no fuso local", () => {
  it("'2026-12-10' é meia-noite local de 10/12, não 21h de 09/12", () => {
    expect(toDateMs("2026-12-10")).toBe(new Date(2026, 11, 10).getTime());
  });

  it("data com hora ou com fuso continua como veio", () => {
    expect(toDateMs("2026-12-10T00:00:00Z")).toBe(Date.UTC(2026, 11, 10));
    expect(toDateMs("2026-12-10T08:30:00")).toBe(new Date(2026, 11, 10, 8, 30).getTime());
  });

  it("texto que parece data mas não é continua inválido", () => {
    expect(toDateMs("2026-13-45")).toBeNull();
    expect(toDateMs("2026-02-30")).toBeNull();
  });
});

describe("type: date — o chip mostra o dia escolhido", () => {
  it("um dia", () => {
    expect(DateColumnType.renderChipValue?.("2026-12-10")).toBe("10 de dez");
  });

  it("um período", () => {
    expect(DateColumnType.renderChipValue?.(["2026-12-10", "2026-12-15"])).toBe(
      "10 de dez → 15 de dez",
    );
  });

  it("datetime usa o mesmo leitor", () => {
    expect(DatetimeColumnType.renderChipValue?.("2026-12-10")).toContain("10");
    expect(DatetimeColumnType.renderChipValue?.("2026-12-10")).not.toContain("09");
  });
});

describe("type: date — o filtro local compara o dia certo", () => {
  it("lançamento de 10/12 às 15h passa no filtro 'é 10/12'", () => {
    const celula = new Date(2026, 11, 10, 15, 0).getTime();
    expect(DateColumnType.matchesFilter?.(celula, "2026-12-10", "equals")).toBe(true);
  });

  it("lançamento de 09/12 às 22h NÃO passa no período 10/12 → 15/12", () => {
    const celula = new Date(2026, 11, 9, 22, 0).getTime();
    expect(
      DateColumnType.matchesFilter?.(celula, ["2026-12-10", "2026-12-15"], "between"),
    ).toBe(false);
  });
});

describe("type: date — o calendário do período não desloca o valor", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(HOJE);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("com 10/12 marcado, o calendário marca o 10", async () => {
    const user = userEvent.setup();
    render(
      <>
        {DateColumnType.renderFilterInput({
          value: ["2026-12-10", null],
          onChange: () => {},
          operator: "between",
        } as never)}
      </>,
    );
    await user.click(screen.getByRole("button", { name: /desde 10 de dez/ }));
    // Só com o início escolhido, o react-day-picker marca o dia como selecionado.
    const marcados = [...document.querySelectorAll('td[aria-selected="true"]')].map((td) =>
      td.getAttribute("data-day"),
    );
    expect(marcados).toEqual(["2026-12-10"]);
  });

  it("escolher o 15 depois do 10 grava 10 → 15, sem trocar o 10 por 09", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        {DateColumnType.renderFilterInput({
          value: ["2026-12-10", null],
          onChange,
          operator: "between",
        } as never)}
      </>,
    );
    await user.click(screen.getByRole("button", { name: /desde 10 de dez/ }));
    const dia15 = [...document.querySelectorAll("[data-slot=calendar] button")].find(
      (b) => b.textContent === "15" && !b.closest("[data-outside]"),
    );
    expect(dia15).toBeDefined();
    await user.click(dia15 as HTMLElement);
    expect(onChange).toHaveBeenLastCalledWith(["2026-12-10", "2026-12-15"]);
  });
});
