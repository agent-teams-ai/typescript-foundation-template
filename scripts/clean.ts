import { rm } from "node:fs/promises";

for (const name of ["document-contracts", "document", "document-gm"]) {
  for (const output of ["dist", ".cache"]) {
    await rm(new URL(`../packages/${name}/${output}`, import.meta.url), {
      recursive: true,
      force: true,
    });
  }
}
