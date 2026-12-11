import { cp } from "node:fs/promises";
import { relative, sep } from "node:path";
import { repositoryRoot } from "./command.ts";

/** Each qualification owns a fresh external directory; local authority is never rewritten. */
export async function copyConsumer(destination: string): Promise<void> {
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
    filter: (source) =>
      relative(repositoryRoot, source)
        .split(sep)
        .every((part) => !excluded.has(part)),
  });
}
