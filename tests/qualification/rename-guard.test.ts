import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { repositoryRoot, runNode } from "../../scripts/command.ts";

await test("managed Docs source refuses rename before filesystem mutation", async () => {
  const root = await mkdtemp(join(tmpdir(), "starter-rename-guard-"));
  try {
    await mkdir(join(root, "scripts"));
    await mkdir(join(root, "architecture/foundation"), { recursive: true });
    for (const path of [
      "package.json",
      "scripts/renamed-consumer.ts",
      "scripts/copy-consumer.ts",
      "scripts/command.ts",
    ]) {
      await cp(join(repositoryRoot, path), join(root, path));
    }
    await symlink(join(repositoryRoot, "node_modules"), join(root, "node_modules"), "junction");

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
