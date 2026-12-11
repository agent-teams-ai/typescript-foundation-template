import { assemblyFor, declareModule, input } from "@get-modular/assembly";
import { createScope } from "@get-modular/resources";
import type {
  DocumentStore,
  RenameDocument,
  RenameDocumentResult,
} from "@starter/document-contracts";
import {
  documentEntry,
  StoreCapability,
  type DocumentCapabilities,
} from "../features/document/composition/module.js";

/** The Host owns the store; each prepared feature instance borrows it. */
export async function runDocument(
  store: DocumentStore,
  { title, expectedRevision }: RenameDocument,
): Promise<RenameDocumentResult> {
  const borrowed = input<DocumentCapabilities>()(
    declareModule({
      moduleId: "starter/host-store",
      implementationId: "starter/host-store/selected",
      owner: { authority: "starter", path: ["node-host"] },
      provides: [StoreCapability.provide()],
      slots: [],
    }),
  );
  const preparation = await assemblyFor<DocumentCapabilities>().prepare({
    profileId: "starter/node",
    modules: [documentEntry],
    roots: { document: documentEntry },
    inputs: { store: borrowed },
  });
  if (preparation.status !== "prepared") {
    throw new Error("Document composition was refused.");
  }
  const lifetime = createScope({ name: "document-host" });
  await using control = lifetime.control;
  void control;
  const result = await preparation.prepared.run({
    scope: lifetime.resources,
    inputs: { store: { [StoreCapability.id]: store } },
  });
  if (result.status !== "succeeded") {
    throw new Error("Document activation failed.");
  }
  return await result.roots.document.rename({ title, expectedRevision });
}
