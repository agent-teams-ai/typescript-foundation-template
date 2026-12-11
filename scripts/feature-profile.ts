import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { repositoryRoot } from "./command.ts";

function isRecord(candidate: unknown): candidate is Record<string, unknown> {
  return typeof candidate === "object" && candidate !== null && !Array.isArray(candidate);
}

function record(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error("Expected an object in the repository-owned FMS profile.");
  }
  return value;
}

function text(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error("Expected nonempty text in the repository-owned FMS profile.");
  }
  return value;
}

function items(value: unknown): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new Error("Expected a list in the repository-owned FMS profile.");
  }
  return value;
}

/** Decode only the fields consumed by native APIs; FMS retains all rule ownership. */
export async function readFeatureProfile() {
  const raw: unknown = JSON.parse(
    await readFile(join(repositoryRoot, "architecture/feature-module-standard.json"), "utf8"),
  );
  const profile = record(raw);
  const standard = record(profile.standard);
  const topology = record(profile.topology);
  return {
    raw,
    standard: {
      id: text(standard.id),
      version: text(standard.version),
      digest: text(standard.digest),
    },
    sourcePolicy: text(topology.sourcePolicy),
    modules: items(profile.modules).map((value) => {
      const module = record(value);
      return {
        id: text(module.id),
        root: text(module.root),
        sourceRoot: text(module.sourceRoot),
        publicApi: items(module.publicApi).map(text),
        compositionSurfaces: items(module.compositionSurfaces).map(text),
        moduleComposition: items(module.moduleComposition).map(text),
        features: items(module.features).map((featureValue) => {
          const feature = record(featureValue);
          return {
            root: text(feature.root),
            layers: items(feature.layers).map((layerValue) => {
              const layer = record(layerValue);
              return { root: text(layer.root), role: text(layer.role) };
            }),
          };
        }),
      };
    }),
  };
}
