/**
 * shadow-tokens-compose — toda sombra do tema precisa poder ser SOMADA a outra.
 *
 * ## O defeito
 *
 * `sh-none` valia `none`. Sozinho, `box-shadow: none` é válido; só que o Tailwind v4
 * nunca escreve a sombra sozinha. Ele compõe numa lista:
 *
 *   box-shadow: …, var(--tw-ring-shadow), var(--tw-shadow)
 *
 * e `none` não pode aparecer DENTRO de uma lista. A declaração inteira vira inválida e o
 * navegador usa o valor inicial — o ring de foco some junto. Medido no browser com foco
 * de teclado: todo elemento com `dark:shadow-sh-none` + `focus-visible:ring-*` (Button
 * secondary/outline, item ativo da sidebar, busca do Gantt) ficava em `box-shadow: none`
 * no tema escuro. Sem erro, sem aviso, `tsc` e testes verdes.
 *
 * O `shadow-none` do próprio Tailwind usa `0 0 #0000` pelo mesmo motivo.
 *
 * ## Por que mede o CSS gerado
 *
 * É o artefato que os canais leem (L-066). O jsdom não serve aqui: ele não resolve
 * `var()` nem descarta a lista inválida, então o teste de componente passaria com o
 * defeito de volta.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "../..");
const css = readFileSync(join(RAIZ, "src/styles/theme/tailwind-theme.css"), "utf8");

/** Todas as declarações `--ds-sh-*: valor;` do tema, na ordem (claro, depois escuro). */
const sombras = [...css.matchAll(/^\s*--ds-sh-([\w-]+):\s*([^;]+);/gm)].map(
  ([, nome, valor]) => ({ nome, valor: valor.trim() }),
);

/** Palavras que só valem quando são o valor INTEIRO de `box-shadow`. */
const SO_SOZINHA = /^(none|initial|inherit|unset|revert|revert-layer)$/i;

describe("sombras do tema — somam com o ring de foco", () => {
  it("acha as sombras dos dois temas (senão o teste passaria sobre lista vazia)", () => {
    expect(sombras.filter((s) => s.nome === "none")).toHaveLength(2);
    expect(sombras.filter((s) => s.nome === "sm")).toHaveLength(2);
  });

  it("nenhuma usa palavra que invalida a lista e apaga o ring", () => {
    expect(sombras.filter((s) => SO_SOZINHA.test(s.valor))).toEqual([]);
  });
});
