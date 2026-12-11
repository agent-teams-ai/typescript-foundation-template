import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createDocument } from "@starter/document";
import { createMemoryDocumentStore } from "@starter/document/memory";
import { createFileDocumentStore } from "@starter/document/node";
import type { DocumentStore } from "@starter/document-contracts";

const adapters: Readonly<Record<string, (path: string) => DocumentStore>> = {
  memory: () => createMemoryDocumentStore(),
  file: (path) => createFileDocumentStore(path),
};

for (const [name, createStore] of Object.entries(adapters)) {
  await test(`${name}: the store snapshots a mutable command before deferring work`, async (context) => {
    const root = await mkdtemp(join(tmpdir(), "starter-command-snapshot-"));
    context.after(() => rm(root, { recursive: true, force: true }));
    const store = createStore(join(root, "document.json"));
    const command = { title: "Accepted input", expectedRevision: 0 };
    const pending = store.renameIfRevision(command);
    command.title = "Changed after invocation";
    command.expectedRevision = 50;
    assert.deepEqual(await pending, {
      status: "saved",
      document: { title: "Accepted input", revision: 1 },
    });
    assert.deepEqual(await store.load(), {
      status: "found",
      document: { title: "Accepted input", revision: 1 },
    });
  });

  await test(`${name}: the same public contract rejects stale writes and retains one successor`, async (context) => {
    const root = await mkdtemp(join(tmpdir(), "starter-store-contract-"));
    context.after(() => rm(root, { recursive: true, force: true }));
    const api = createDocument(createStore(join(root, "document.json")));
    assert.deepEqual(await api.read(), { status: "empty" });
    assert.deepEqual(await api.rename({ title: "  ", expectedRevision: 0 }), {
      status: "invalid",
      field: "title",
    });
    assert.deepEqual(await api.rename({ title: "First", expectedRevision: -1 }), {
      status: "invalid",
      field: "expectedRevision",
    });
    assert.deepEqual(await api.read(), { status: "empty" });

    const initial = await api.rename({ title: " First ", expectedRevision: 0 });
    assert.ok(initial.status === "saved");
    assert.deepEqual(initial.document, { title: "First", revision: 1 });
    Reflect.set(initial.document, "title", "mutated outside the adapter");
    assert.deepEqual(await api.read(), {
      status: "found",
      document: { title: "First", revision: 1 },
    });
    assert.deepEqual(await api.rename({ title: "Stale", expectedRevision: 0 }), {
      status: "conflict",
      actualRevision: 1,
    });

    const concurrent = await Promise.all([
      api.rename({ title: "Next A", expectedRevision: 1 }),
      api.rename({ title: "Next B", expectedRevision: 1 }),
    ]);
    assert.deepEqual(concurrent.map((result) => result.status).toSorted(), ["conflict", "saved"]);
    const snapshot = await api.read();
    assert.ok(snapshot.status === "found");
    assert.equal(snapshot.document.revision, 2);
    assert.ok(["Next A", "Next B"].includes(snapshot.document.title));
  });
}

await test("invalid input is rejected before the application calls storage", async () => {
  const store: DocumentStore = {
    load() {
      throw new Error("Storage must not be called.");
    },
    renameIfRevision() {
      throw new Error("Storage must not be called.");
    },
  };
  const api = createDocument(store);
  assert.deepEqual(await api.rename({ title: "x".repeat(121), expectedRevision: 0 }), {
    status: "invalid",
    field: "title",
  });
  assert.deepEqual(
    await api.rename({ title: "Valid", expectedRevision: Number.POSITIVE_INFINITY }),
    { status: "invalid", field: "expectedRevision" },
  );
});

await test("a new file adapter restores the completed state after the previous instance is discarded", async (context) => {
  const root = await mkdtemp(join(tmpdir(), "starter-restart-"));
  context.after(() => rm(root, { recursive: true, force: true }));
  const path = join(root, "document.json");
  const first = createDocument(createFileDocumentStore(path));
  assert.equal((await first.rename({ title: "Retained", expectedRevision: 0 })).status, "saved");
  const restarted = createDocument(createFileDocumentStore(path));
  assert.deepEqual(await restarted.read(), {
    status: "found",
    document: { title: "Retained", revision: 1 },
  });
  assert.deepEqual(await restarted.rename({ title: "After restart", expectedRevision: 1 }), {
    status: "saved",
    document: { title: "After restart", revision: 2 },
  });
});

await test("corrupt persisted state is reported unavailable and preserved without a replacement", async (context) => {
  const root = await mkdtemp(join(tmpdir(), "starter-corrupt-"));
  context.after(() => rm(root, { recursive: true, force: true }));
  const path = join(root, "document.json");
  const corrupt = '{"title":"retained invalid state","revision":-1}\n';
  await writeFile(path, corrupt);
  const api = createDocument(createFileDocumentStore(path));
  assert.deepEqual(await api.read(), { status: "unavailable" });
  assert.deepEqual(await api.rename({ title: "Do not overwrite", expectedRevision: 0 }), {
    status: "unavailable",
  });
  assert.equal(await readFile(path, "utf8"), corrupt);
});

await test("an IO failure preserves the completed file and leaves no owned temporary file", async (context) => {
  const root = await mkdtemp(join(tmpdir(), "starter-io-refusal-"));
  context.after(() => rm(root, { recursive: true, force: true }));
  // The supported Linux filesystem accepts this basename; its longer private temporary does not fit NAME_MAX.
  const filename = `${"d".repeat(235)}.json`;
  const path = join(root, filename);
  const retained = '{"title":"Retained before IO failure","revision":1}\n';
  await writeFile(path, retained);
  const api = createDocument(createFileDocumentStore(path));
  assert.deepEqual(await api.rename({ title: "Refused replacement", expectedRevision: 1 }), {
    status: "unavailable",
  });
  assert.equal(await readFile(path, "utf8"), retained);
  assert.deepEqual(await readdir(root), [filename]);
});
