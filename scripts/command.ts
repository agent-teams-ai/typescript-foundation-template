import { createProcessExecutor } from "node-or-bun";
import { createNodeProcessAdapter } from "node-or-bun/node";
import { fileURLToPath } from "node:url";

export const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));
const executor = createProcessExecutor(createNodeProcessAdapter());

/** Finite qualification commands use the shared explicit Node execution adapter. */
export async function runNode(
  args: readonly string[],
  cwd = repositoryRoot,
  acceptedCodes: readonly number[] = [0],
) {
  const cancellation = new AbortController();
  const cancel = () => {
    cancellation.abort();
  };
  process.once("SIGINT", cancel);
  process.once("SIGTERM", cancel);
  try {
    const result = await executor.run({
      command: process.execPath,
      args,
      cwd,
      signal: cancellation.signal,
      timeoutMs: 120_000,
      maxCaptureBytesTotal: 2 * 1024 * 1024,
      strictUtf8: true,
    });
    if (result.exitCode === null || !acceptedCodes.includes(result.exitCode)) {
      throw new Error(
        `Node command failed (${String(result.exitCode)}): ${result.stderr}\n${result.stdout}`,
      );
    }
    return result;
  } finally {
    process.removeListener("SIGINT", cancel);
    process.removeListener("SIGTERM", cancel);
  }
}

export async function runPnpm(args: readonly string[], cwd = repositoryRoot) {
  const executable = process.env.npm_execpath;
  if (executable === undefined || !executable.includes("pnpm")) {
    throw new Error("Run this qualification through the pinned pnpm package script.");
  }
  return runNode([executable, ...args], cwd);
}
