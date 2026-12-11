import {
  declareModule,
  defineContract,
  implement,
  type CapabilitiesOf,
} from "@get-modular/assembly";
import { required } from "@get-modular/core";
import { createDocument } from "@starter/document";
import type { DocumentApi, DocumentStore } from "@starter/document-contracts";

export const DocumentCapability = defineContract<DocumentApi>()({
  id: "starter/document",
  revision: 1,
});
export const StoreCapability = defineContract<DocumentStore>()({
  id: "starter/document-store",
  revision: 1,
});
export type DocumentCapabilities = CapabilitiesOf<
  typeof DocumentCapability | typeof StoreCapability
>;

export const documentEntry = implement<DocumentCapabilities>()(
  declareModule({
    moduleId: "starter/document",
    implementationId: "starter/document/portable",
    owner: { authority: "starter", path: ["document"] },
    provides: [DocumentCapability.provide()],
    slots: [StoreCapability.slot("store", required())],
  }),
  async ({ store }) => {
    const instance = createDocument(store);
    return { instance, capabilities: { [DocumentCapability.id]: instance } };
  },
);
