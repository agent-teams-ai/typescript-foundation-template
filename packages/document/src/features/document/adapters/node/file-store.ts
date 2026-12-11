import { randomUUID } from "node:crypto";
import { mkdir, open, readFile, rename, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import type {
  DocumentSnapshot,
  DocumentStore,
  ReadDocumentResult,
  RenameDocument,
  StoreRenameResult,
} from "@starter/document-contracts";
import { normalizeTitle } from "../../domain/title.js";

function isSnapshot(value: unknown): value is DocumentSnapshot {
  return (
    typeof value === "object" &&
    value !== null &&
    "title" in value &&
    typeof value.title === "string" &&
    normalizeTitle(value.title) === value.title &&
    "revision" in value &&
    typeof value.revision === "number" &&
    Number.isSafeInteger(value.revision) &&
    value.revision > 0
  );
}

/** One active adapter instance per path; restart follows completion of its pending calls. */
export function createFileDocumentStore(filename: string): DocumentStore {
  const path = resolve(filename);
  let tail = Promise.resolve(null);
  const serial = <T>(operation: () => Promise<T>): Promise<T> => {
    const result = tail.then(operation);
    tail = result.then(
      () => null,
      () => null,
    );
    return result;
  };

  const load = async (): Promise<ReadDocumentResult> => {
    try {
      const value: unknown = JSON.parse(await readFile(path, "utf8"));
      return isSnapshot(value)
        ? { status: "found", document: { title: value.title, revision: value.revision } }
        : { status: "unavailable" };
    } catch (error) {
      return error instanceof Error && "code" in error && error.code === "ENOENT"
        ? { status: "empty" }
        : { status: "unavailable" };
    }
  };

  const save = async (command: RenameDocument): Promise<StoreRenameResult> => {
    const current = await load();
    if (current.status === "unavailable") {
      return current;
    }
    const actualRevision = current.status === "found" ? current.document.revision : 0;
    if (actualRevision !== command.expectedRevision) {
      return { status: "conflict", actualRevision };
    }
    if (actualRevision === Number.MAX_SAFE_INTEGER) {
      return { status: "unavailable" };
    }
    const document = { title: command.title, revision: actualRevision + 1 };
    const temporary = `${path}.${randomUUID()}.tmp`;
    let ownsTemporary = false;
    try {
      await mkdir(dirname(path), { recursive: true });
      const handle = await open(temporary, "wx", 0o600);
      ownsTemporary = true;
      try {
        await handle.writeFile(`${JSON.stringify(document)}\n`, "utf8");
      } finally {
        await handle.close();
      }
      await rename(temporary, path);
      ownsTemporary = false;
      return { status: "saved", document };
    } catch {
      if (ownsTemporary) {
        try {
          await rm(temporary, { force: true });
        } catch {
          // The same typed refusal covers failed write and incomplete temporary cleanup.
          return { status: "unavailable" };
        }
      }
      return { status: "unavailable" };
    }
  };
  return {
    load: () => serial(load),
    renameIfRevision: ({ title, expectedRevision }) =>
      serial(() => save({ title, expectedRevision })),
  };
}
