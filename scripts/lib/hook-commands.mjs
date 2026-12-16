/**
 * hook-commands — o `command` de cada hook do `.claude/settings.json` precisa rodar
 * independentemente do MODO do arquivo e do DIRETÓRIO atual.
 *
 * Dois modos de falha medidos em 2026-12-16, num clone macOS:
 *
 * - `.claude/hooks/x.sh` chamado direto depende do bit de execução. Os `.sh` são
 *   versionados como `100644` (o repo também é mantido em Windows, onde o bit não
 *   existe), então cada chamada dava `permission denied`, exit 126. Nenhum dos 6
 *   hooks rodava, nem os dois de proteção.
 * - path relativo depende do cwd do harness: de uma subpasta, exit 127.
 *
 * Forma aceita: interpretador explícito (`bash`/`node`) + path ancorado em
 * `$CLAUDE_PROJECT_DIR`. Funciona no Git Bash/Windows (L-044) e no Mac sem `chmod`.
 */

/** Todos os `command` de hook declarados num settings.json já parseado. */
export function hookCommands(settings) {
  const out = [];
  for (const groups of Object.values(settings?.hooks ?? {})) {
    for (const group of groups ?? []) {
      for (const hook of group?.hooks ?? []) {
        if (hook?.type === "command") out.push(hook.command);
      }
    }
  }
  return out;
}

const OK = /^(bash|node)\s+"?\$(CLAUDE_PROJECT_DIR|\{CLAUDE_PROJECT_DIR\})\//;

/** Devolve os commands que dependem do bit de execução ou do cwd. */
export function badHookCommands(commands) {
  return commands.filter((cmd) => !OK.test(String(cmd).trim()));
}
