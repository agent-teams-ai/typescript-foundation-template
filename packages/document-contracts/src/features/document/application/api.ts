/** Application-owned values; no entity, query builder or framework crosses this boundary. */
export interface DocumentSnapshot {
  readonly title: string;
  readonly revision: number;
}

export interface RenameDocument {
  readonly title: string;
  /** Zero creates an absent document; positive values select an observed revision. */
  readonly expectedRevision: number;
}

export type ReadDocumentResult =
  | { readonly status: "empty" }
  | { readonly status: "found"; readonly document: DocumentSnapshot }
  | { readonly status: "unavailable" };

export type StoreRenameResult =
  | { readonly status: "saved"; readonly document: DocumentSnapshot }
  | { readonly status: "conflict"; readonly actualRevision: number }
  | { readonly status: "unavailable" };

/** One aggregate. The adapter atomically compares the revision and writes its successor. */
export interface DocumentStore {
  load(): Promise<ReadDocumentResult>;
  /** Receives a normalized title and a safe nonnegative revision from the application. */
  renameIfRevision(command: RenameDocument): Promise<StoreRenameResult>;
}

export type RenameDocumentResult =
  | StoreRenameResult
  | { readonly status: "invalid"; readonly field: "title" | "expectedRevision" };

export interface DocumentApi {
  read(): Promise<ReadDocumentResult>;
  rename(command: RenameDocument): Promise<RenameDocumentResult>;
}
