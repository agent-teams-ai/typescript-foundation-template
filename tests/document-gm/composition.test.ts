import assert from "node:assert/strict";
import test from "node:test";
import { assemblyFor, declareModule, implement } from "@get-modular/assembly";
import { createMemoryDocumentStore } from "@starter/document/memory";
import { documentEntry, type DocumentCapabilities } from "@starter/document-gm";
import { runDocument } from "@starter/document-gm/host";

await test("the GM Host snapshots a mutable command before preparation", async () => {
  const store = createMemoryDocumentStore();
  const command = { title: "Accepted before preparation", expectedRevision: 0 };
  const pending = runDocument(store, command);
  command.title = "Changed after invocation";
  command.expectedRevision = 50;
  assert.deepEqual(await pending, {
    status: "saved",
    document: { title: "Accepted before preparation", revision: 1 },
  });
});

await test("two GM activations borrow the same Host-owned store and preserve its revision", async () => {
  const store = createMemoryDocumentStore();
  assert.deepEqual(await runDocument(store, { title: "First activation", expectedRevision: 0 }), {
    status: "saved",
    document: { title: "First activation", revision: 1 },
  });
  assert.deepEqual(await runDocument(store, { title: "Second activation", expectedRevision: 1 }), {
    status: "saved",
    document: { title: "Second activation", revision: 2 },
  });
  assert.deepEqual(await store.load(), {
    status: "found",
    document: { title: "Second activation", revision: 2 },
  });
});

await test("missing required store wiring is refused before any factory executes", async () => {
  let factoryCalls = 0;
  const probe = implement<DocumentCapabilities>()(
    declareModule({
      moduleId: "test/probe",
      implementationId: "test/probe/default",
      owner: { authority: "test", path: ["preparation"] },
      provides: [],
      slots: [],
    }),
    async () => {
      factoryCalls += 1;
      return { instance: {}, capabilities: {} };
    },
  );
  const result = await assemblyFor<DocumentCapabilities>().prepare({
    profileId: "test/missing-store",
    modules: [documentEntry, probe],
    roots: { document: documentEntry, probe },
    inputs: {},
  });
  assert.equal(result.status, "failed");
  assert.equal(factoryCalls, 0);
});
