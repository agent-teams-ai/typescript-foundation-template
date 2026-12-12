import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { createProcessExecutor } from "node-or-bun";
import { createNodeProcessAdapter } from "node-or-bun/node";
import { fileURLToPath } from "node:url";

export const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));
const executor = createProcessExecutor(createNodeProcessAdapter());

/** Finite qualification commands share cancellation and bounded native execution. */
async function runCommand(
  executable: string,
  args: readonly string[],
  cwd: string,
  acceptedCodes: readonly number[],
  name: "Node" | "Git",
) {
  const cancellation = new AbortController();
  const cancel = () => {
    cancellation.abort();
  };
  process.once("SIGINT", cancel);
  process.once("SIGTERM", cancel);
  try {
    const result = await executor.run({
      command: executable,
      args,
      cwd,
      signal: cancellation.signal,
      timeoutMs: 120_000,
      maxCaptureBytesTotal: 2 * 1024 * 1024,
      strictUtf8: true,
    });
    if (result.exitCode === null || !acceptedCodes.includes(result.exitCode)) {
      throw new Error(
        `${name} command failed (${String(result.exitCode)}): ${result.stderr}\n${result.stdout}`,
      );
    }
    return result;
  } finally {
    process.removeListener("SIGINT", cancel);
    process.removeListener("SIGTERM", cancel);
  }
}

export async function runNode(
  args: readonly string[],
  cwd = repositoryRoot,
  acceptedCodes: readonly number[] = [0],
  executable = process.execPath,
) {
  assert.ok(isAbsolute(executable), "The selected Node executable must be absolute.");
  return runCommand(executable, args, cwd, acceptedCodes, "Node");
}

export async function runGit(args: readonly string[], cwd = repositoryRoot) {
  return runCommand("git", args, cwd, [0], "Git");
}

export async function runPnpm(args: readonly string[], cwd = repositoryRoot) {
  const executable = process.env.npm_execpath;
  if (executable === undefined || !executable.includes("pnpm")) {
    throw new Error("Run this qualification through the pinned pnpm package script.");
  }
  return runNode([executable, ...args], cwd);
}

/** Resolve a fresh consumer online, then verify its exact native lock offline. */
export async function qualifyConsumerInstall(cwd: string): Promise<void> {
  const install = [
    "install",
    "--ignore-scripts",
    "--strict-peer-dependencies",
    "--config.engine-strict=true",
  ];
  await runPnpm([...install, "--lockfile-only"], cwd);
  const lock = await readFile(join(cwd, "pnpm-lock.yaml"));
  await runPnpm([...install, "--frozen-lockfile"], cwd);
  await runPnpm([...install, "--frozen-lockfile", "--offline"], cwd);
  assert.deepEqual(await readFile(join(cwd, "pnpm-lock.yaml")), lock);
}
