import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  cp,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, sep } from "node:path";
import { docsInfoV2, docsInitApply, docsInitPlan } from "@agent-teams/docs-protocol";
import { prepareConsumerCopy } from "./copy-consumer.ts";
import { qualifyConsumerInstall, repositoryRoot, runNode, runPnpm } from "./command.ts";
import { inspectManagedCopySource } from "./managed-copy-source.ts";

const copyArguments = process.argv.slice(2);
const persistent = copyArguments[0] === "--persistent";
if (persistent) {
  copyArguments.shift();
}
if (copyArguments[0] === "--") {
  copyArguments.shift();
}
assert.ok(
  copyArguments.length === 3 || (!persistent && copyArguments.length === 0),
  "Usage: pnpm template:copy -- /absolute/new-directory project-id @scope/",
);
const [destination, requestedProject, requestedScope] = copyArguments;
const managedSource = await inspectManagedCopySource();

const authoringPath = ".docs-protocol/document-authoring.yaml";
const indexPath = "docs/decisions/README.md";
const createdDocs = [authoringPath, indexPath];
if (managedSource !== undefined) {
  createdDocs.unshift(managedSource.skillPath);
}
const omittedDocs = [...createdDocs, ...(managedSource?.omittedPaths ?? [])];
const sourceInfo = await docsInfoV2({
  consumerRoot: repositoryRoot,
  profilePath: managedSource?.profilePath ?? "docs.config.yaml",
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
// Native init owns its fixed targets. The managed owner has already checked its
// exact skill and route; only those assets and the consumer-owned ADR index differ.
const sourceConflicts = new Map([[indexPath, "PORTABLE_BOOTSTRAP_CONFLICT"]]);
if (managedSource !== undefined) {
  sourceConflicts.set(managedSource.skillPath, "PORTABLE_BOOTSTRAP_CONFLICT");
  sourceConflicts.set("AGENTS.md", "PORTABLE_BOOTSTRAP_INVALID_AGENTS_MARKERS");
}
assert.ok(
  sourcePlan.files.length === 17 &&
    sourcePlan.files.every(
      (file) =>
        file.writeState === "current" ||
        (sourceConflicts.has(file.path) &&
          file.ownership === (file.path === "AGENTS.md" ? "managed-block" : "create-only") &&
          file.writeState === "blocked"),
    ) &&
    sourcePlan.issues.every((issue) => sourceConflicts.get(issue.path) === issue.code) &&
    (await lstat(join(repositoryRoot, indexPath))).isFile(),
  "Portable Docs source contains unreviewed bootstrap changes.",
);
const indexBytes = await readFile(join(repositoryRoot, indexPath));

if (destination !== undefined) {
  assert.ok(isAbsolute(destination), "The copy destination must be absolute.");
  const destinationParent = await realpath(dirname(destination));
  const fromSource = relative(
    await realpath(repositoryRoot),
    join(destinationParent, basename(destination)),
  );
  assert.ok(
    fromSource.split(sep)[0] === ".." || isAbsolute(fromSource),
    "The copy destination must be outside its source.",
  );
  await assert.rejects(
    lstat(destination),
    { code: "ENOENT" },
    "The copy destination must not exist.",
  );
  assert.ok(
    requestedProject !== undefined && /^[a-z][a-z0-9-]{0,62}$/u.test(requestedProject),
    "Use a lowercase project ID of at most 63 letters, digits and hyphens.",
  );
  assert.ok(
    requestedScope !== undefined && /^@[a-z0-9][a-z0-9-]{0,62}\/$/u.test(requestedScope),
    "Use a lowercase npm scope ending with /, such as @acme/.",
  );
}

const copyConsumer = await prepareConsumerCopy(persistent);

// This is a real managed fixture checked by the same public owner before one
// damaged asset. A controller/runtime failure cannot satisfy the negative test.
if (!persistent && managedSource !== undefined) {
  const fixture = await mkdtemp(join(tmpdir(), "managed-copy-refusal-"));
  try {
    await copyConsumer(fixture);
    await cp(join(repositoryRoot, ".git"), join(fixture, ".git"), { recursive: true });
    await symlink(join(repositoryRoot, "node_modules"), join(fixture, "node_modules"), "junction");
    await runNode(
      [join(fixture, "scripts/managed-copy-source.ts")],
      fixture,
      [0],
      managedSource.controller,
    );
    const skill = join(fixture, managedSource.skillPath);
    await writeFile(
      skill,
      `${await readFile(skill, "utf8")}\nDamaged managed asset qualification control.\n`,
    );
    const protectedPaths = [
      ...new Set([...omittedDocs, "AGENTS.md", "package.json", "pnpm-lock.yaml"]),
    ];
    const preimages = await Promise.all(
      protectedPaths.map((path) => readFile(join(fixture, path))),
    );
    const rejected = await runNode(
      [join(fixture, "scripts/renamed-consumer.ts")],
      fixture,
      [1],
      managedSource.controller,
    );
    assert.match(rejected.stderr, /DOCS_CONSUMER_UNKNOWN_MANAGED_ASSET/u);
    assert.ok(rejected.stderr.includes(`"subject":"${managedSource.skillPath}"`));
    assert.match(rejected.stdout, /"role":"managed-source-controller","node":"26\.12\.1"/u);
    assert.doesNotMatch(rejected.stderr, /ERR_ACCESS_DENIED|Set TEMPLATE_DOCS_NODE26_EXECUTABLE/u);
    for (const [offset, path] of protectedPaths.entries()) {
      assert.deepEqual(await readFile(join(fixture, path)), preimages[offset]);
    }
    process.stdout.write(
      "Managed damaged-asset refusal: actual native diagnostic and source preservation PASS\n",
    );
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
}

const identity = randomUUID();
const projectId = requestedProject ?? `qualification-${identity}`;
const scope = requestedScope ?? `@qualification-${identity}/`;
// mkdir is exclusive: an existing entry (including a symlink) is never overwritten.
const root = destination ?? (await mkdtemp(join(tmpdir(), "renamed-foundation-consumer-")));
if (destination !== undefined) {
  await mkdir(root);
}
let completed = false;
const rewrittenSources: string[] = [];
try {
  await copyConsumer(root, omittedDocs);
  if (managedSource !== undefined) {
    await writeFile(join(root, "AGENTS.md"), managedSource.agentsBytes);
    await writeFile(join(root, "package.json"), managedSource.manifestBytes);
  }
  const rewrite = async (path: string): Promise<void> => {
    const bytes = await readFile(join(root, path), "utf8");
    await writeFile(
      join(root, path),
      bytes
        .replaceAll("@agent-teams/typescript-foundation-template", `${scope}${projectId}`)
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
  const actualRuntime = await runPnpm(["exec", "node", "-p", "process.versions.node"], root);
  assert.equal(actualRuntime.stdout.trim(), process.versions.node);
  process.stdout.write(
    `${JSON.stringify({ role: "portable-consumer", node: actualRuntime.stdout.trim() })}\n`,
  );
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
          createdDocs.includes(file.path)) ||
        (managedSource !== undefined &&
          file.path === "AGENTS.md" &&
          file.ownership === "managed-block" &&
          file.writeState === "replace"),
    ),
    "The copy may initialize only its selected absent Docs files and exact managed route.",
  );
  assert.deepEqual(
    initPlan.files.filter((file) => file.writeState === "create").map((file) => file.path),
    createdDocs,
  );
  assert.deepEqual(
    initPlan.files.filter((file) => file.writeState === "replace").map((file) => file.path),
    managedSource === undefined ? [] : ["AGENTS.md"],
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
  completed = true;
  if (destination !== undefined) {
    process.stdout.write(`Portable project retained at ${root}\n`);
  }
} finally {
  if (destination === undefined || !completed) {
    await rm(root, { recursive: true, force: true });
  }
}
