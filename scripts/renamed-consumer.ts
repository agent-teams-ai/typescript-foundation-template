import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { copyConsumer } from "./copy-consumer.ts";
import { runPnpm } from "./command.ts";

const root = await mkdtemp(join(tmpdir(), "renamed-foundation-consumer-"));
const identity = randomUUID();
const projectId = `qualification-${identity}`;
const scope = `@qualification-${identity}/`;
const rewrittenSources: string[] = [];
try {
  await copyConsumer(root);
  const rewrite = async (path: string): Promise<void> => {
    const bytes = await readFile(join(root, path), "utf8");
    await writeFile(
      join(root, path),
      bytes
        .replaceAll("@agent-teams/typescript-foundation-template", `@example/${projectId}`)
        .replaceAll("@starter/", scope)
        .replaceAll("typescript-foundation-template", projectId),
    );
    if (path.endsWith(".ts")) {
      rewrittenSources.push(path);
    }
  };
  const walk = async (path: string): Promise<void> => {
    for (const entry of await readdir(join(root, path), { withFileTypes: true })) {
      const target = join(path, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== "dist") {
          await walk(target);
        }
      } else if (entry.isFile() && /\.(?:json|yaml|ts)$/.test(entry.name)) {
        await rewrite(target);
      }
    }
  };
  // Native plans/receipts and upstream owner links remain historical identities.
  for (const path of [
    "package.json",
    "pnpm-workspace.yaml",
    "foundation.config.yaml",
    "docs.config.yaml",
    ".docs-protocol/document-authoring.yaml",
  ]) {
    await rewrite(path);
  }
  for (const path of ["packages", "architecture", "scripts", "tests"]) {
    await walk(path);
  }
  const install = [
    "install",
    "--offline",
    "--ignore-scripts",
    "--strict-peer-dependencies",
    "--config.engine-strict=true",
  ];
  await runPnpm([...install, "--lockfile-only"], root);
  await runPnpm([...install, "--frozen-lockfile"], root);
  await runPnpm(["clean"], root);
  await runPnpm(["exec", "stack-toolchain", "fix", "--", ...rewrittenSources], root);
  await runPnpm(["quality:topology:write"], root);
  await runPnpm(["check:fast"], root);
  await runPnpm(["test"], root);
  await runPnpm(["foundation:check"], root);
  await runPnpm(["test:packed"], root);
  process.stdout.write(
    `${projectId} ${scope}: native lock, frozen install, full source checks and installed consumers PASS\n`,
  );
} finally {
  await rm(root, { recursive: true, force: true });
}
