import assert from "node:assert/strict";
import { cp, lstat, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { docsInfoV2, docsInitApply, docsInitPlan } from "@agent-teams/docs-protocol";
import { repositoryRoot, runGit, runNode } from "../../scripts/command.ts";

async function copyRenameEntrypoint(root: string): Promise<void> {
  await mkdir(join(root, "scripts"));
  for (const path of [
    "scripts/renamed-consumer.ts",
    "scripts/managed-copy-source.ts",
    "scripts/copy-consumer.ts",
    "scripts/command.ts",
  ]) {
    await cp(join(repositoryRoot, path), join(root, path));
  }
  await writeFile(
    join(root, "package.json"),
    '{"name":"template-rename-guard","private":true,"type":"module"}\n',
  );
  await symlink(join(repositoryRoot, "node_modules"), join(root, "node_modules"), "junction");
}

await test("managed Docs source refuses rename before filesystem mutation", async () => {
  const root = await mkdtemp(join(tmpdir(), "starter-rename-guard-"));
  try {
    await copyRenameEntrypoint(root);
    await mkdir(join(root, "architecture/foundation"), { recursive: true });

    // Deliberately opaque control: this is not a native profile or admission receipt.
    const profile = join(root, "architecture/foundation/docs-consumer-integration.json");
    const profileBytes = "Managed identity rejecting control; never parse or rewrite.\n";
    const unrelated = join(root, "architecture/foundation/unselected-copy-control.json");
    const unrelatedBytes = '{"controlOnly":true,"source":"typescript-foundation-template"}\n';
    await writeFile(profile, profileBytes);
    await writeFile(unrelated, unrelatedBytes);

    // Read-only execution distinguishes the intended refusal from an attempted
    // copy/mkdtemp failing later with ERR_ACCESS_DENIED.
    const result = await runNode(
      ["--permission", "--allow-fs-read=*", join(root, "scripts/renamed-consumer.ts")],
      root,
      [1],
    );
    assert.match(
      result.stderr,
      /Managed Docs source requires a valid schema-4 native integration profile before rename\./u,
    );
    assert.doesNotMatch(result.stderr, /ERR_ACCESS_DENIED/u);
    assert.equal(await readFile(profile, "utf8"), profileBytes);
    assert.equal(await readFile(unrelated, "utf8"), unrelatedBytes);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

await test("unreviewed portable Docs authority refuses rename before filesystem mutation", async () => {
  const root = await mkdtemp(join(tmpdir(), "starter-portable-rename-guard-"));
  try {
    await copyRenameEntrypoint(root);
    const input = {
      consumerRoot: root,
      projectId: "portable-rename-guard",
      ownerId: "architecture",
    };
    const initial = await docsInitPlan(input);
    assert.equal(initial.writeState, "preview");
    assert.deepEqual(initial.issues, []);
    const applied = await docsInitApply({ ...input, expectedPlanDigest: initial.planDigest });
    assert.ok("receiptOutcome" in applied && applied.receiptOutcome === "applied");
    const info = await docsInfoV2({ consumerRoot: root, profilePath: "docs.config.yaml" });
    assert.equal(info.exitCode, 0);
    assert.equal(info.envelope.outcome, "success");
    assert.deepEqual(info.envelope.diagnostics, []);
    const baseline = await docsInitPlan(input);
    assert.equal(baseline.writeState, "current");
    assert.equal(baseline.files.length, 17);
    assert.ok(baseline.files.every((file) => file.writeState === "current"));
    assert.deepEqual(baseline.issues, []);
    const profile = join(root, ".docs-protocol/document-authoring.yaml");
    const originalProfile = await readFile(profile, "utf8");
    // A valid custom exclusion must not be silently discarded by fresh init.
    const profileBytes = originalProfile.replace(
      "excludedPrefixes: [.docs-protocol]",
      "excludedPrefixes: [.docs-protocol, docs/archive]",
    );
    assert.notEqual(profileBytes, originalProfile);
    await writeFile(profile, profileBytes);
    const index = join(root, "docs/decisions/README.md");
    const indexBytes = await readFile(index);

    const result = await runNode(
      ["--permission", "--allow-fs-read=*", join(root, "scripts/renamed-consumer.ts")],
      root,
      [1],
    );
    assert.match(result.stderr, /Portable Docs source contains unreviewed bootstrap changes\./u);
    assert.doesNotMatch(result.stderr, /ERR_ACCESS_DENIED/u);
    assert.equal(await readFile(profile, "utf8"), profileBytes);
    assert.deepEqual(await readFile(index), indexBytes);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

await test("permanent CLI refuses untracked inputs before destination writes", async () => {
  const root = await mkdtemp(join(tmpdir(), "starter-permanent-copy-guard-"));
  const source = join(root, "source");
  const destination = join(root, "destination");
  try {
    await mkdir(source);
    await copyRenameEntrypoint(source);
    const input = {
      consumerRoot: source,
      projectId: "portable-copy-guard",
      ownerId: "architecture",
    };
    const plan = await docsInitPlan(input);
    const applied = await docsInitApply({ ...input, expectedPlanDigest: plan.planDigest });
    assert.ok("receiptOutcome" in applied && applied.receiptOutcome === "applied");
    await writeFile(join(source, ".gitignore"), "node_modules\n");
    await runGit(["init"], source);
    await runGit(["add", "--", "."], source);
    await writeFile(join(source, "local-note.txt"), "inert untracked marker\n");
    const index = await readFile(join(source, ".git/index"));

    const result = await runNode(
      [
        "--permission",
        "--allow-fs-read=*",
        "--allow-child-process",
        join(source, "scripts/renamed-consumer.ts"),
        "--persistent",
        destination,
        "portable-copy-guard",
        "@guard/",
      ],
      source,
      [1],
    );
    assert.match(result.stderr, /Permanent copies require no nonignored untracked files/u);
    assert.doesNotMatch(result.stderr, /ERR_ACCESS_DENIED/u);
    await assert.rejects(lstat(destination), { code: "ENOENT" });
    assert.deepEqual(await readFile(join(source, ".git/index")), index);
    assert.equal(
      await readFile(join(source, "local-note.txt"), "utf8"),
      "inert untracked marker\n",
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
