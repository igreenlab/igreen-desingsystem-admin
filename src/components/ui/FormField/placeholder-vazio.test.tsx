import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { FormFieldSelect } from "./form-field-select";

/**
 * `value=""` sem opção vazia é "nada escolhido" — e tem que mostrar o placeholder.
 *
 * A sentinela do #249 (`valor-orfao.test.tsx`) existe pra opção "nenhum" com
 * `value: ""`. Aplicada a TODO `""`, ela esconde o placeholder de quem usa `""`
 * como "nada escolhido" — o idioma do react-hook-form, que nasce com `""`.
 *
 * Medido no backoffice do iGreenPay ao subir de 0.37.3 para 0.72.0: o campo
 * Cargo de "Novo operador" passou a abrir em branco, sem "Selecione um cargo".
 * São 10 selects com placeholder naquela base.
 */

const CARGOS = [
  { value: "adm", label: "Administrador" },
  { value: "n1", label: "Atendimento N1" },
];

const FILAS = [
  { value: "", label: "Sem fila padrão" },
  { value: "9", label: "Atendimento" },
];

function gatilho() {
  return screen.getByRole("combobox", { name: "Cargo" });
}

describe("FormFieldSelect — placeholder com value vazio", () => {
  it("sem opção vazia, value='' mostra o placeholder", () => {
    render(
      <FormFieldSelect
        label="Cargo"
        options={CARGOS}
        value=""
        onValueChange={vi.fn()}
        placeholder="Selecione um cargo"
      />,
    );

    expect(gatilho().textContent).toContain("Selecione um cargo");
    expect(gatilho().hasAttribute("data-placeholder")).toBe(true);
  });

  it("volta ao placeholder quando o formulário limpa o valor", () => {
    const { rerender } = render(
      <FormFieldSelect
        label="Cargo"
        options={CARGOS}
        value="n1"
        onValueChange={vi.fn()}
        placeholder="Selecione um cargo"
      />,
    );
    expect(gatilho().textContent).toContain("Atendimento N1");

    rerender(
      <FormFieldSelect
        label="Cargo"
        options={CARGOS}
        value=""
        onValueChange={vi.fn()}
        placeholder="Selecione um cargo"
      />,
    );

    expect(gatilho().textContent).toContain("Selecione um cargo");
  });

  it("dentro de <form>, value='' sem opção vazia não dispara onValueChange", () => {
    // O eco do SelectBubbleInput só existe dentro de form (ver valor-orfao).
    // Passar "" direto ao Radix não pode reabrir o defeito do #249.
    const aoMudar = vi.fn();
    const { rerender } = render(
      <form>
        <FormFieldSelect label="Cargo" options={CARGOS} value="adm" onValueChange={aoMudar} />
      </form>,
    );
    rerender(
      <form>
        <FormFieldSelect label="Cargo" options={CARGOS} value="" onValueChange={aoMudar} />
      </form>,
    );

    expect(aoMudar).not.toHaveBeenCalled();
  });

  it("com opção vazia, value='' continua mostrando o rótulo dela (o caso do #249)", () => {
    render(
      <FormFieldSelect
        label="Cargo"
        options={FILAS}
        value=""
        onValueChange={vi.fn()}
        placeholder="Selecione uma fila"
      />,
    );

    expect(gatilho().textContent).toContain("Sem fila padrão");
    expect(gatilho().hasAttribute("data-placeholder")).toBe(false);
  });
});
