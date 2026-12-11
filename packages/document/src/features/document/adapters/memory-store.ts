import type { DocumentSnapshot, DocumentStore } from "@starter/document-contracts";

export function createMemoryDocumentStore(): DocumentStore {
  let document: DocumentSnapshot | undefined;
  return {
    load: () =>
      Promise.resolve(
        document === undefined
          ? { status: "empty" }
          : { status: "found", document: { ...document } },
      ),
    renameIfRevision: ({ title, expectedRevision }) => {
      const actualRevision = document?.revision ?? 0;
      if (actualRevision !== expectedRevision) {
        return Promise.resolve({ status: "conflict", actualRevision });
      }
      if (actualRevision === Number.MAX_SAFE_INTEGER) {
        return Promise.resolve({ status: "unavailable" });
      }
      document = { title, revision: actualRevision + 1 };
      return Promise.resolve({ status: "saved", document: { ...document } });
    },
  };
}
