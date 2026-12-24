import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { AppShell } from "./app-shell";
import type { SidebarContext } from "@/components/ui/MenuSidebar";

/**
 * `AppShell` com a sidebar de menu (o default) — a marca no topo do rail.
 *
 * O `MenuSidebar` aceita `brand` desde sempre, mas o shell não repassava: um sistema que
 * monta pelo `AppShell` (o caminho canônico) ficava preso à marca da iGreen no rail, sem
 * forma de pôr a própria logo. O que se garante:
 *
 * 1. `brand` passado ao shell aparece no rail, no lugar da marca da iGreen.
 * 2. Sem `brand`, continua a marca da iGreen (o default não muda pra quem já usa).
 */

const Dummy = (() => null) as unknown as SidebarContext["icon"];

const CONTEXTS: SidebarContext[] = [
  { id: "app", label: "App", icon: Dummy, items: [{ name: "Início", href: "#/inicio" }] },
];

function montar(extra: Record<string, unknown> = {}) {
  return render(
    <AppShell
      contexts={CONTEXTS}
      activeContextId="app"
      breadcrumb={[{ label: "Sistema" }]}
      defaultMenuCollapsed={false}
      user={{ name: "Sérgio", email: "s@igreen.com" }}
      {...extra}
    >
      <div data-testid="corpo" />
    </AppShell>,
  );
}

beforeEach(() => {
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: false, // desktop
    media: q,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
});
afterEach(() => vi.unstubAllGlobals());

describe("AppShell sidebar=menu — marca no rail", () => {
  it("mostra o `brand` passado ao shell, no lugar da marca da iGreen", () => {
    montar({ brand: <span data-testid="marca-do-sistema" /> });
    expect(screen.getByTestId("marca-do-sistema")).toBeTruthy();
    expect(screen.queryByLabelText("iGreen")).toBeNull();
  });

  it("sem `brand`, continua a marca da iGreen", () => {
    montar();
    expect(screen.getByLabelText("iGreen")).toBeTruthy();
  });
});
