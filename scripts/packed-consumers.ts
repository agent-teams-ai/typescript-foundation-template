import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { packPackages, packedPackage, readObject, type PackedPackage } from "./artifacts.ts";
import { repositoryRoot, runNode, runPnpm } from "./command.ts";

function dependencyNames(report: unknown): readonly string[] {
  const names = new Set<string>();
  const visit = (value: unknown): void => {
    if (typeof value !== "object" || value === null) {
      throw new Error("Unexpected native pnpm dependency report.");
    }
    if (!("dependencies" in value)) {
      return;
    }
    const dependencies = value.dependencies;
    if (typeof dependencies !== "object" || dependencies === null || Array.isArray(dependencies)) {
      throw new Error("Unexpected native pnpm dependency entries.");
    }
    for (const [name, dependency] of Object.entries(dependencies)) {
      names.add(name);
      visit(dependency);
    }
  };
  if (!Array.isArray(report) || report.length !== 1) {
    throw new Error("Expected one isolated pnpm consumer.");
  }
  visit(report[0]);
  return [...names].toSorted();
}

async function qualify(
  parent: string,
  id: string,
  packages: readonly PackedPackage[],
  peers: Readonly<Record<string, string>>,
  portable: boolean,
): Promise<void> {
  const root = join(parent, id);
  await mkdir(root);
  const rootManifest = await readObject(join(repositoryRoot, "package.json"));
  const archives = Object.fromEntries(
    packages.map(({ name, archive }) => [name, `file:${archive}`]),
  );
  await writeFile(
    join(root, "package.json"),
    `${JSON.stringify(
      {
        name: `isolated-${id}`,
        private: true,
        type: "module",
        packageManager: rootManifest.packageManager,
        dependencies: { ...archives, ...peers },
      },
      null,
      2,
    )}\n`,
  );
  // These overrides route private 0.0.0 examples to their actual native archives.
  // They exist only in this consumer, never in the maintained runtime manifests.
  await writeFile(
    join(root, "pnpm-workspace.yaml"),
    `overrides:\n${Object.entries(archives)
      .map(([name, archive]) => `  ${JSON.stringify(name)}: ${JSON.stringify(archive)}`)
      .join("\n")}\n`,
  );
  const install = [
    "install",
    "--offline",
    "--ignore-scripts",
    "--strict-peer-dependencies",
    "--config.engine-strict=true",
  ];
  await runPnpm(install, root);
  await runPnpm([...install, "--frozen-lockfile"], root);
  const report = await runPnpm(["list", "--prod", "--depth", "Infinity", "--json"], root);
  const parsed: unknown = JSON.parse(report.stdout);
  assert.deepEqual(
    dependencyNames(parsed),
    [...Object.keys(archives), ...Object.keys(peers)].toSorted(),
  );
  await copyFile(join(repositoryRoot, "tests/consumers", `${id}.ts`), join(root, "consumer.ts"));
  await writeFile(
    join(root, "tsconfig.json"),
    `${JSON.stringify(
      {
        compilerOptions: {
          target: "ES2024",
          lib: portable ? ["ES2024"] : ["ES2024", "DOM"],
          module: "NodeNext",
          moduleResolution: "NodeNext",
          strict: true,
          exactOptionalPropertyTypes: true,
          noUncheckedIndexedAccess: true,
          skipLibCheck: false,
          noEmit: true,
          types: [],
          verbatimModuleSyntax: true,
        },
        files: ["consumer.ts"],
      },
      null,
      2,
    )}\n`,
  );
  await runNode(
    [
      join(repositoryRoot, "node_modules/typescript/bin/tsc"),
      "--project",
      join(root, "tsconfig.json"),
      "--pretty",
      "false",
    ],
    root,
  );
  const hook = join(root, "portable-hook.ts");
  if (portable) {
    await copyFile(join(repositoryRoot, "tests/consumers/portable-hook.ts"), hook);
  }
  await runNode([...(portable ? ["--import", hook] : []), join(root, "consumer.ts")], root);
  process.stdout.write(
    `${id}: native archive, frozen install, declarations, runtime and closure PASS\n`,
  );
}

const root = await mkdtemp(join(tmpdir(), "starter-packed-consumers-"));
try {
  const packages = await packPackages(join(root, "archives"));
  const contracts = packedPackage(packages, "document-contracts");
  const feature = packedPackage(packages, "document");
  const gm = packedPackage(packages, "document-gm");
  const peers: Record<string, string> = {};
  const manifest = await readObject(join(repositoryRoot, "packages/document-gm/package.json"));
  if (typeof manifest.peerDependencies !== "object" || manifest.peerDependencies === null) {
    throw new Error("The GM adapter must declare its compatible peers.");
  }
  for (const name of Object.keys(manifest.peerDependencies)) {
    const installed = await readObject(join(repositoryRoot, "node_modules", name, "package.json"));
    if (typeof installed.version !== "string") {
      throw new Error(`Missing installed peer version: ${name}`);
    }
    peers[name] = installed.version;
  }
  await qualify(root, "contracts", [contracts], {}, true);
  await qualify(root, "plain", [contracts, feature], {}, true);
  await qualify(root, "gm", [contracts, feature, gm], peers, false);
} finally {
  await rm(root, { recursive: true, force: true });
}
