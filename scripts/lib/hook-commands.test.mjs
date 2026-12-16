import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { badHookCommands, hookCommands } from "./hook-commands.mjs";

const ROOT = join(import.meta.dirname, "..", "..");
const SETTINGS = join(ROOT, ".claude", "settings.json");

describe("hook-commands — regra", () => {
  it("reprova script chamado direto (depende do bit de execução)", () => {
    expect(badHookCommands([".claude/hooks/block-rm-rf.sh"])).toHaveLength(1);
  });

  it("reprova path relativo ao cwd mesmo com interpretador", () => {
    // `bash .claude/hooks/x.sh` roda com 100644, mas quebra (exit 127) quando o
    // cwd do harness não é a raiz do repo.
    expect(badHookCommands(["bash .claude/hooks/x.sh"])).toHaveLength(1);
  });

  it("aceita interpretador explícito + $CLAUDE_PROJECT_DIR", () => {
    expect(
      badHookCommands([
        'bash "$CLAUDE_PROJECT_DIR/.claude/hooks/block-rm-rf.sh"',
        'node "$CLAUDE_PROJECT_DIR/.claude/hooks/protect-ds.mjs"',
      ]),
    ).toEqual([]);
  });

  it("não confunde `bashx` com `bash`", () => {
    expect(badHookCommands(['bashx "$CLAUDE_PROJECT_DIR/a.sh"'])).toHaveLength(1);
  });
});

describe("hook-commands — .claude/settings.json do repo", () => {
  const settings = JSON.parse(readFileSync(SETTINGS, "utf8"));
  const cmds = hookCommands(settings);

  it("declara os 6 hooks", () => {
    expect(cmds).toHaveLength(6);
  });

  it("nenhum command depende do modo do arquivo nem do cwd", () => {
    expect(badHookCommands(cmds)).toEqual([]);
  });
});
