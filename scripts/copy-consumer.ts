import assert from "node:assert/strict";
import { cp, lstat, realpath } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { repositoryRoot, runGit } from "./command.ts";

/** Inspect source selection before creating a destination; never rewrite its index or bytes. */
export async function prepareConsumerCopy(persistent = false, sourceRoot = repositoryRoot) {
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
  const metadata = await lstat(join(sourceRoot, ".git")).catch((error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return;
    }
    throw error;
  });
  let selected: Set<string> | undefined;
  if (metadata !== undefined) {
    const root = await runGit(["rev-parse", "--show-toplevel"], sourceRoot);
    assert.equal(
      await realpath(root.stdout.trimEnd()),
      await realpath(sourceRoot),
      "The copy source must be its Git working tree root.",
    );
    if (persistent) {
      const untracked = await runGit(
        ["ls-files", "-z", "--others", "--exclude-standard"],
        sourceRoot,
      );
      assert.equal(
        untracked.stdout,
        "",
        "Permanent copies require no nonignored untracked files. Stage or commit maintained project files; remove or ignore local files before template:copy.",
      );
    }
    const files = await runGit(
      ["ls-files", "-z", "--cached", ...(persistent ? [] : ["--others"]), "--exclude-standard"],
      sourceRoot,
    );
    selected = new Set([""]);
    for (const path of files.stdout.split("\0").filter(Boolean)) {
      const parts = path.split("/");
      for (let length = 1; length <= parts.length; length += 1) {
        selected.add(parts.slice(0, length).join("/"));
      }
    }
  }
  // A portable source without Git retains its explicit directory-copy contract.
  return async (destination: string, omittedPaths: readonly string[] = []): Promise<void> => {
    const omitted = new Set([".docs-protocol/cache", ...omittedPaths]);
    await cp(sourceRoot, destination, {
      recursive: true,
      verbatimSymlinks: true,
      filter: (source) => {
        const parts = relative(sourceRoot, source).split(sep);
        const path = parts.join("/");
        return (
          !omitted.has(path) &&
          parts.every((part) => !excluded.has(part)) &&
          (selected === undefined || selected.has(path))
        );
      },
    });
  };
}

/** Each qualification owns a fresh external directory; local authority is never rewritten. */
export async function copyConsumer(
  destination: string,
  omittedPaths: readonly string[] = [],
): Promise<void> {
  await (
    await prepareConsumerCopy()
  )(destination, omittedPaths);
}
