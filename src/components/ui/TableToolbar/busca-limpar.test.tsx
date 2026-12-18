import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ToolbarSearch } from "./parts/toolbar-search";

describe("ToolbarSearch — botão Limpar busca", () => {
  it("limpa pelo onChange e devolve o foco ao campo", async () => {
    const onChange = vi.fn();
    render(<ToolbarSearch value="maria" onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: "Limpar busca" }));

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ target: { value: "" } }),
    );
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Buscar" }));
  });

  it("não aparece com o campo vazio nem sem onChange", () => {
    const { rerender } = render(<ToolbarSearch value="" onChange={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Limpar busca" })).toBeNull();

    rerender(<ToolbarSearch value="maria" readOnly />);
    expect(screen.queryByRole("button", { name: "Limpar busca" })).toBeNull();
  });
});
