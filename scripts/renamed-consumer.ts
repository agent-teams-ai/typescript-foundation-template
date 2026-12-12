import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { lstat, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { docsInfoV2, docsInitApply, docsInitPlan } from "@agent-teams/docs-protocol";
import { copyConsumer } from "./copy-consumer.ts";
import { qualifyConsumerInstall, repositoryRoot, runPnpm } from "./command.ts";

// Managed inputs bind one real repository. Qualify a native portable-copy route
// from its actual managed snapshot before permitting that source to be renamed.
const managedSource = await lstat(
  join(repositoryRoot, "architecture/foundation/docs-consumer-integration.json"),
).then(
  () => true,
  (error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return false;
    }
    throw error;
  },
);
if (managedSource) {
  throw new Error(
    "Managed Docs source requires a qualified native managed-to-portable copy route before rename.",
  );
}

const authoringPath = ".docs-protocol/document-authoring.yaml";
const indexPath = "docs/decisions/README.md";
const omittedDocs = [authoringPath, indexPath];
const sourceInfo = await docsInfoV2({
  consumerRoot: repositoryRoot,
  profilePath: "docs.config.yaml",
});
assert.ok(
  sourceInfo.exitCode === 0 &&
    sourceInfo.envelope.outcome === "success" &&
    sourceInfo.envelope.diagnostics.length === 0,
  "Portable Docs source must have valid native authority before rename.",
);
const sourcePlan = await docsInitPlan({
  consumerRoot: repositoryRoot,
  projectId: sourceInfo.envelope.result.projectId,
  ownerId: "architecture",
});
// Native init owns its fixed targets. Only the consumer-owned ADR index may
// differ from that baseline; unknown profile or asset changes refuse before copy.
assert.ok(
  sourcePlan.files.length === 17 &&
    sourcePlan.files.every(
      (file) =>
        file.writeState === "current" ||
        (file.path === indexPath &&
          file.ownership === "create-only" &&
          file.writeState === "blocked"),
    ) &&
    sourcePlan.issues.every(
      (issue) => issue.path === indexPath && issue.code === "PORTABLE_BOOTSTRAP_CONFLICT",
    ) &&
    (await lstat(join(repositoryRoot, indexPath))).isFile(),
  "Portable Docs source contains unreviewed bootstrap changes.",
);
const indexBytes = await readFile(join(repositoryRoot, indexPath));

const root = await mkdtemp(join(tmpdir(), "renamed-foundation-consumer-"));
const identity = randomUUID();
const projectId = `qualification-${identity}`;
const scope = `@qualification-${identity}/`;
const rewrittenSources: string[] = [];
try {
  await copyConsumer(root, omittedDocs);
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
  // Only these owned architecture inputs change identity. Native state and
  // evidence elsewhere in architecture must never enter blanket replacement.
  for (const path of [
    "package.json",
    "pnpm-workspace.yaml",
    "foundation.config.yaml",
    "architecture/package-catalog.yaml",
    "architecture/foundation/scaffolding.yaml",
    "architecture/foundation/source-dependencies.yaml",
    "architecture/foundation/dependency-declarations.yaml",
  ]) {
    await rewrite(path);
  }
  for (const path of ["packages", "scripts", "tests"]) {
    await walk(path);
  }
  await qualifyConsumerInstall(root);
  const initInput = { consumerRoot: root, projectId, ownerId: "architecture" };
  const initPlan = await docsInitPlan(initInput);
  assert.equal(initPlan.writeState, "preview");
  assert.deepEqual(initPlan.issues, []);
  assert.equal(initPlan.files.length, 17);
  assert.ok(
    initPlan.files.every(
      (file) =>
        file.writeState === "current" ||
        (file.ownership === "create-only" &&
          file.writeState === "create" &&
          omittedDocs.includes(file.path)),
    ),
    "The copy may initialize only its absent authoring profile and ADR index.",
  );
  assert.deepEqual(
    initPlan.files.filter((file) => file.writeState === "create").map((file) => file.path),
    omittedDocs,
  );
  process.stdout.write(`${JSON.stringify({ projectId, docsInitPlan: initPlan })}\n`);
  const initReceipt = await docsInitApply({
    ...initInput,
    expectedPlanDigest: initPlan.planDigest,
  });
  assert.ok(
    "receiptOutcome" in initReceipt &&
      initReceipt.writeState === "applied" &&
      initReceipt.receiptOutcome === "applied",
    "The copy requires an actual applied native Docs init receipt.",
  );
  assert.equal(initReceipt.planDigest, initPlan.planDigest);
  assert.deepEqual(initReceipt.issues, []);
  process.stdout.write(`${JSON.stringify({ projectId, docsInitReceipt: initReceipt })}\n`);
  // Explicit reachability is consumer-owned. Preserve this exact reviewed index
  // after native init; native state, receipts and journals never enter this edit.
  await writeFile(join(root, indexPath), indexBytes);
  assert.deepEqual(await readFile(join(root, indexPath)), indexBytes);
  await runPnpm(["clean"], root);
  await runPnpm(["exec", "stack-toolchain", "fix", "--", ...rewrittenSources], root);
  await runPnpm(["quality:topology:write"], root);
  await runPnpm(["check:fast"], root);
  await runPnpm(["test"], root);
  await runPnpm(["foundation:check"], root);
  await runPnpm(["test:packed"], root);
  process.stdout.write(
    `${projectId} ${scope}: native Docs init, lock, frozen install, full source checks and installed consumers PASS\n`,
  );
} finally {
  await rm(root, { recursive: true, force: true });
}
