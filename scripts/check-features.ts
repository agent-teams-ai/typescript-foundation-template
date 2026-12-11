import { STANDARD, type LayerRole } from "@agent-teams/feature-module-standard";
import {
  checkFeatureModuleOnDisk,
  formatNodeReport,
} from "@agent-teams/feature-module-standard/node";
import { fileURLToPath } from "node:url";
import { readFeatureProfile } from "./feature-profile.ts";

function role(value: string): LayerRole {
  switch (value) {
    case "domain":
    case "application":
    case "contracts":
    case "adapters":
    case "composition":
    case "testing":
      return value;
    default:
      throw new Error(`Unknown adopted FMS role: ${value}`);
  }
}

const profile = await readFeatureProfile();
if (
  profile.standard.id !== STANDARD.id ||
  profile.standard.version !== STANDARD.version ||
  profile.standard.digest !== STANDARD.digest
) {
  throw new Error("Installed FMS does not match the adopted immutable standard.");
}
const root = fileURLToPath(new URL("..", import.meta.url));
for (const module of profile.modules) {
  const report = await checkFeatureModuleOnDisk({
    consumerRoot: root,
    sourceRoots: [module.sourceRoot],
    structure: {
      featureRoots: module.features.map((feature) => feature.root),
      roleRoots: module.features.flatMap((feature) =>
        feature.layers.map((layer) => ({
          root: layer.root,
          role: role(layer.role),
        })),
      ),
    },
    surfaces: { public: module.publicApi, compositionSurface: module.compositionSurfaces },
    moduleComposition: module.moduleComposition,
  });
  process.stdout.write(`${module.id}: ${formatNodeReport(report)}\n`);
  if (!report.ok) {
    process.exitCode = 1;
  }
}
