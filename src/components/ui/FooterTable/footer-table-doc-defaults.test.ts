/**
 * A `PropsTable` do showcase do FooterTable é escrita à mão, e o `api-doc-check`
 * confere se cada prop EXISTE na doc, não se o default declarado bate com o do
 * componente. Quando o default de `rowLabel` virou "registros", a página seguiu
 * afirmando "rows" com o CI verde (review do PR #384).
 *
 * Este teste lê as duas fontes e compara, prop a prop, o default declarado no
 * `FooterTableDoc.tsx` com o default da desestruturação em `footer-table.tsx`.
 * Prop sem default no componente (os `hide*`, que são `undefined`) fica de fora:
 * não há valor no código pra comparar.
 */
import { describe, expect, it } from "vitest";
// `?raw` (Vite) em vez de node:fs: o tsconfig de src/ não tem tipos do Node.
import componentSrc from "./footer-table.tsx?raw";
import docSrc from "../../../preview/pages/FooterTableDoc.tsx?raw";

/** `nome = valor,` da desestruturação de `export function FooterTable({ … })`. */
function componentDefaults(src: string): Map<string, string> {
  const start = src.indexOf("export function FooterTable(");
  const end = src.indexOf("}: FooterTableProps", start);
  const params = src.slice(start, end);
  const out = new Map<string, string>();
  for (const m of params.matchAll(/^\s+(\w+)\s*=\s*(.+?),\s*$/gm)) {
    let value = m[2].trim();
    // Constante do módulo (`DEFAULT_PAGE_SIZES`): resolve pro literal.
    const constant = new RegExp(`const ${value}\\s*=\\s*(.+?);`).exec(src);
    if (constant) value = constant[1].trim();
    out.set(m[1], value);
  }
  return out;
}

/** `{ name: "x", type: "…", defaultVal: '…' }` da `PROPS` do showcase. */
function docDefaults(src: string): Map<string, string> {
  const out = new Map<string, string>();
  const entry = /\{\s*name:\s*"(\w+)",[^}]*?defaultVal:\s*(['"])(.*?)\2\s*\}/g;
  for (const m of src.matchAll(entry)) out.set(m[1], m[3]);
  return out;
}

describe("FooterTableDoc — defaults da PropsTable", () => {
  const fromComponent = componentDefaults(componentSrc);
  const fromDoc = docDefaults(docSrc);

  it("o parser acha TODOS os defaults do componente", () => {
    // O teste abaixo só compara o que o parser achou. Se a linha de um default
    // deixar de casar (quebrada em duas linhas, por exemplo), a prop sairia da
    // comparação em silêncio e o teste seguiria verde. Por isso a lista é exata:
    // default que some, ou default novo no componente, reprova aqui.
    expect([...fromComponent.keys()].sort()).toEqual([
      "locale",
      "pageSizeLabel",
      "pageSizeOptions",
      "rowLabel",
      "selectionCount",
    ]);
    expect(fromComponent.get("pageSizeOptions")).toBe("[10, 25, 50, 100]");
    expect(fromDoc.size).toBeGreaterThanOrEqual(fromComponent.size);
  });

  it("cada default do componente aparece igual na doc", () => {
    for (const [name, value] of fromComponent) {
      expect({ name, doc: fromDoc.get(name) }).toEqual({ name, doc: value });
    }
  });
});
