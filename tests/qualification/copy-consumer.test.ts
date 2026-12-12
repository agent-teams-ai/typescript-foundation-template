import assert from "node:assert/strict";
import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readlink,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runGit } from "../../scripts/command.ts";
import { prepareConsumerCopy } from "../../scripts/copy-consumer.ts";

await test("Git copies live maintained files and refuses untracked permanent inputs", async () => {
  const root = await mkdtemp(join(tmpdir(), "starter-git-copy-"));
  const source = join(root, "source");
  const metadata = join(root, "metadata");
  try {
    await mkdir(source);
    // Native Git creates a .git file, as it does for separate working trees.
    await runGit(["init", "--separate-git-dir", metadata], source);
    await mkdir(join(source, "src"));
    await mkdir(join(source, ".docs-protocol/cache"), { recursive: true });
    await writeFile(join(source, ".gitignore"), "local-note.txt\n.docs-protocol/cache/\n");
    await writeFile(join(source, "src/tracked.txt"), "staged bytes\n");
    await writeFile(join(source, "src/omitted.txt"), "inert selected omission\n");
    await writeFile(join(source, "tracked-now-ignored.txt"), "maintained bytes\n");
    await writeFile(join(source, "src/line\nbreak.txt"), "NUL-delimited name\n");
    await symlink("src/tracked.txt", join(source, "relative-link"));
    await runGit(["add", "--", "."], source);
    await writeFile(join(source, "src/tracked.txt"), "live working-tree bytes\n");
    await writeFile(join(source, "src/new.txt"), "new maintained bytes\n");
    await writeFile(
      join(source, ".gitignore"),
      "local-note.txt\n.docs-protocol/cache/\ntracked-now-ignored.txt\n",
    );
    await writeFile(join(source, "local-note.txt"), "inert ignored local marker\n");
    await writeFile(join(source, ".docs-protocol/cache/entry.txt"), "inert Docs cache marker\n");
    const index = await readFile(join(metadata, "index"));

    await assert.rejects(prepareConsumerCopy(true, source), /no nonignored untracked files/u);
    const disposable = join(root, "disposable");
    await (
      await prepareConsumerCopy(false, source)
    )(disposable, ["src/omitted.txt"]);
    assert.equal(
      await readFile(join(disposable, "src/tracked.txt"), "utf8"),
      "live working-tree bytes\n",
    );
    assert.equal(await readFile(join(disposable, "src/new.txt"), "utf8"), "new maintained bytes\n");
    assert.equal(
      await readFile(join(disposable, "tracked-now-ignored.txt"), "utf8"),
      "maintained bytes\n",
    );
    assert.equal(
      await readFile(join(disposable, "src/line\nbreak.txt"), "utf8"),
      "NUL-delimited name\n",
    );
    assert.equal(await readlink(join(disposable, "relative-link")), "src/tracked.txt");
    for (const path of [".git", "local-note.txt", ".docs-protocol/cache", "src/omitted.txt"]) {
      await assert.rejects(lstat(join(disposable, path)), { code: "ENOENT" });
    }
    assert.deepEqual(await readFile(join(metadata, "index")), index);
    assert.equal(
      await readFile(join(source, "src/tracked.txt"), "utf8"),
      "live working-tree bytes\n",
    );
    assert.equal(
      await readFile(join(source, "local-note.txt"), "utf8"),
      "inert ignored local marker\n",
    );

    await runGit(["add", "--", "src/new.txt"], source);
    const stagedIndex = await readFile(join(metadata, "index"));
    const permanent = join(root, "permanent");
    await (
      await prepareConsumerCopy(true, source)
    )(permanent);
    assert.equal(await readFile(join(permanent, "src/new.txt"), "utf8"), "new maintained bytes\n");
    assert.equal(
      await readFile(join(permanent, "src/tracked.txt"), "utf8"),
      "live working-tree bytes\n",
    );
    assert.deepEqual(await readFile(join(metadata, "index")), stagedIndex);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

await test("portable directory copies omit owned cache; invalid Git metadata never falls back", async () => {
  const root = await mkdtemp(join(tmpdir(), "starter-portable-copy-"));
  const source = join(root, "source");
  try {
    await mkdir(join(source, ".docs-protocol/cache"), { recursive: true });
    await writeFile(join(source, ".gitignore"), "local-note.txt\n");
    await writeFile(join(source, "local-note.txt"), "explicit directory-copy input\n");
    await writeFile(join(source, ".docs-protocol/cache/entry.txt"), "inert Docs cache marker\n");
    const destination = join(root, "copy");
    await (
      await prepareConsumerCopy(true, source)
    )(destination);
    assert.equal(
      await readFile(join(destination, "local-note.txt"), "utf8"),
      "explicit directory-copy input\n",
    );
    await assert.rejects(lstat(join(destination, ".docs-protocol/cache")), { code: "ENOENT" });

    await mkdir(join(source, ".git"));
    await assert.rejects(prepareConsumerCopy(true, source), /Git command failed/u);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
