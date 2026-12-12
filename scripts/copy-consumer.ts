import { cp } from "node:fs/promises";
import { relative, sep } from "node:path";
import { repositoryRoot } from "./command.ts";

/** Each qualification owns a fresh external directory; local authority is never rewritten. */
export async function copyConsumer(
  destination: string,
  omittedPaths: readonly string[] = [],
): Promise<void> {
  const excluded = new Set([
    ".git",
    "node_modules",
    ".qualification",
    ".foundation",
    ".agent-teams-local",
    ".foundation-retired-evidence-",
    ".cache",
    "coverage",
  ]);
  await cp(repositoryRoot, destination, {
    recursive: true,
    filter: (source) => {
      const parts = relative(repositoryRoot, source).split(sep);
      return !omittedPaths.includes(parts.join("/")) && parts.every((part) => !excluded.has(part));
    },
  });
}
