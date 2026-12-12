import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { repositoryRoot, runNode } from "../../scripts/command.ts";

async function copyRenameEntrypoint(root: string): Promise<void> {
  await mkdir(join(root, "scripts"));
  for (const path of [
    "package.json",
    "scripts/renamed-consumer.ts",
    "scripts/copy-consumer.ts",
    "scripts/command.ts",
  ]) {
    await cp(join(repositoryRoot, path), join(root, path));
  }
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
      /Managed Docs source requires a qualified native managed-to-portable copy route before rename\./u,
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
    for (const path of ["AGENTS.md", "docs.config.yaml", ".agents", ".docs-protocol", "docs"]) {
      await cp(join(repositoryRoot, path), join(root, path), { recursive: true });
    }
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
