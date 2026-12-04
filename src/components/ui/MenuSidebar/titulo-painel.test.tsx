import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { LayoutGrid } from "lucide-react";

import { SidebarPanel } from "./sidebar-panel";
import type { SidebarContext } from "./sidebar.types";

const ctx: SidebarContext = {
  id: "seguros",
  label: "Seguros",
  icon: LayoutGrid,
  items: [{ name: "Início", href: "/" }],
};

describe("SidebarPanel — título", () => {
  it("não renderiza o título sem switcher nem onTitleClick", () => {
    render(<SidebarPanel context={ctx} contexts={[ctx]} onContextChange={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Seguros" })).toBeNull();
  });

  it("renderiza o título quando há onTitleClick", () => {
    render(<SidebarPanel context={ctx} onTitleClick={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Seguros" })).toBeTruthy();
  });
});
