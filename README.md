# TypeScript backend template

This is the Node/TypeScript **backend and library** profile (formerly
`typescript-foundation-template`). A browser, React Native and Electron profile
is planned as a separate `typescript-frontend-template`; shared concerns come from
owned libraries, not from copying files between the two templates.

A maintained Node/TypeScript starting point with one useful headless feature,
replaceable storage, Get Modular composition, a live-update preparation adapter,
an independent plugin-author exercise and the shared Agent Teams engineering
tools. The examples use private packages and explicitly selected profiles. A
copied project owns its product scope, authority and runtime qualification.

**Maintained public template:** GitHub's **Use this template** setting is enabled.
The modular starter and native managed Docs adoption were delivered through
[PR #7](https://github.com/agent-teams-ai/typescript-foundation-template/pull/7)
and admitted through [Central #611](https://github.com/agent-teams-ai/.github/pull/611).
[PR #9](https://github.com/agent-teams-ai/typescript-foundation-template/pull/9)
updated the qualified EF author cohort. The [qualification record](BOOTSTRAP.md#qualification-record)
retains exact source, artifact and execution evidence. A new project follows the
[copy route](BOOTSTRAP.md#starting-another-project) for its own identity and portable
Docs, then completes its own registration and remote settings. Select the actual
runtime and trust profile below; copying source does not transfer qualification.

## Start here

Read [BOOTSTRAP.md](BOOTSTRAP.md) for identity changes, component applicability and
maintenance. Read [AGENTS.md](AGENTS.md) for the agent workflow and
[docs/README.md](docs/README.md) for portable documentation navigation. The
[implementation plan](IMPLEMENTATION_PLAN.md) states the bounded delivery scope.
Before building a capability, use the [owner guide's decision path](docs/owners/starter.md#choose-the-work-and-profile)
to select its public contract, composition, update and infrastructure boundaries.

**Build features; reuse owned libraries.** Start with the
[feature/module/library decision](docs/owners/starter.md#choose-a-feature-module-or-library),
the [small Document feature card](packages/document/src/features/document/README.md)
and the [recipe for adding a second capability](docs/owners/starter.md#add-a-second-feature-and-extract-a-library).
They show where domain rules, use cases, ports, adapters and assembly belong,
when a concern becomes a shared library, and how to prove its public contract.
Read the linked original FMS/CMS and organization rules before choosing a boundary.

The root manifest owns the exact package manager and development tools; the
workspace catalog owns the selected GM peer versions. Use the pinned controller
in `.node-version` for the simplest first run. CI qualifies Node 24.22.3 and
26.12.1: the public LMU release requires this exact runtime tuple. Adopt newer
patches after its upstream owner qualifies them; keep strict engine checks.
For the managed source,
start on Node 26.12.1 on Linux x64; the Node 24 consumer option is described below.
If the pinned pnpm is not already installed, install it using npm from that Node
installation. [Corepack is no longer bundled with Node 25 and newer](https://nodejs.org/download/release/v25.8.0/docs/api/corepack.html).

```sh
npm install --global --ignore-scripts pnpm@11.28.10
pnpm --version
pnpm install --frozen-lockfile --ignore-scripts --config.engine-strict=true --strict-peer-dependencies
pnpm check
pnpm demo memory 0 "First document"
pnpm demo file 0 "Persisted title" .qualification/document.json
pnpm demo file 1 "After restart" .qualification/document.json
```

The Node profile records an explicit build decision for Stack's optional
`bun@1.4.3` dependency in `pnpm-workspace.yaml`: its installer is not needed by
this profile. This also permits the ordinary frozen installation used by the
hosted Docs gate without approving unrelated dependency lifecycle scripts.
Reassess that exact decision when updating Stack or adopting a Bun runtime.

The two file commands start separate Node processes. The second command updates
the retained document to revision two. A repeated expected revision returns a
typed conflict and exit code two. The file adapter demonstrates sequential
process restart and one active adapter instance per file; concurrent independent
writers require a database adapter.

For a permanent project, run the same native copy path with an absent absolute
destination, your project ID and package scope:

```sh
pnpm template:copy -- /absolute/existing-parent/my-project my-project @my-org/
```

The command validates the source, initializes the copy's own portable Docs identity,
regenerates its native lock and executes its source checks and independently
installed consumers. It retains the successful directory. A Git source exports
tracked working-tree files and refuses non-ignored untracked inputs; commit or
stage maintained additions and remove unrelated local inputs before copying.
`pnpm test:rename` executes that path with a unique temporary identity, also checks
damaged managed assets and removes its directory. Permanent creation retains the
positive validation without running that deliberately damaged fixture.
Read [Starting another project](BOOTSTRAP.md#starting-another-project) for the
GitHub template workflow, destination rules and registration of your own repository.

Managed source inspection requires the qualified Node 26.12.1 controller on
Linux x64. The final consumer checks run on the selected Node 24 or 26 process.
When running this managed source on a consumer other than Node 26.12.1, set `TEMPLATE_DOCS_NODE26_EXECUTABLE`
to an existing absolute Node 26.12.1 binary. CI installs both roles explicitly.
A missing or wrong controller fails before the destination is created. A portable
copy has no managed source binding and needs only its selected consumer runtime.

## A small feature with independent consumers

| Package | Responsibility | Public entrypoints |
| --- | --- | --- |
| `@starter/document-contracts` | Application-owned API, storage port and typed results | `.` |
| `@starter/document` | Input validation and semantic use case; memory and Node file implementations of the port | `.`, `./memory`, `./node` |
| `@starter/document-gm-contracts` | Inert GM capability descriptors and types, independently usable without the implementation | `.` |
| `@starter/document-gm` | GM implementation entries, outer Host composition and optional LMU preparation adapter | `.`, `./host`, `./live` |

The ordinary API accepts a `DocumentStore` and exposes `read` and `rename`.
Neither its contract nor its portable behavior imports an ORM, Node or GM. A
consumer chooses the memory adapter, Node file adapter or its own implementation.
MikroORM belongs inside a selected PostgreSQL adapter when the project needs
PostgreSQL. Its entities, queries and transaction handles stay inside that adapter.

Separately installed consumers justify these package boundaries. Internal domain,
application and adapter folders stay inside one feature package. Get Modular
prepares explicit wiring before activation; the Host owns the borrowed store and
closes the activation scope. The static path demonstrates repeated construction;
the live path separately holds A work while B serves new calls.

The [owner document](docs/owners/starter.md),
[ADR-0001](docs/decisions/0001-portable-library-and-optional-composition.md) and
[FMS profile](architecture/feature-module-standard.json) and
[CMS profile](architecture/consumer-module-standard.json) describe these
boundaries and their accepted scope. This is the Universal SDK **Library** profile:
ordinary compilation, explicit exports and real installed archive consumers.

## Live modules and independently authored plugins

Choose the profile that matches the work:

| Profile | Starting point | Real check |
| --- | --- | --- |
| Ordinary portable feature | [Installed ordinary consumer](tests/consumers/plain.ts) | `pnpm test:packed` |
| Static GM Host | [Installed GM consumer](tests/consumers/gm.ts) | `pnpm demo memory 0 "Composed document"` |
| Live GM capability | [Host and resource exercise](tests/document-gm/live-document.test.ts), public `@starter/document-gm/live` | `pnpm test:live` |
| Independent Review/Quota author | [Editable plugin source](examples/plugin-author), [maintained EF author-kit guide](https://github.com/agent-teams-ai/extension-foundation/blob/main/packages/README.md#build-a-contract-only-review-author) | `pnpm test:plugin-author` |
| Project-owned plugin integration | The retained kit's editable `project/` and [EF project guide](https://github.com/agent-teams-ai/extension-foundation/blob/main/packages/README.md#start-a-project-owned-plugin-integration) | The same native author command qualifies its separate installed project-source journey |

The live adapter uses public `live-module-updates@0.4.0`, selected by the native
catalog and frozen lock with [exact release provenance](tests/fixtures/live-module-updates-provenance.json).
It returns LMU's existing preparation port. The Host uses LMU's
original authority, operation handles, publication observation, reconciliation
and close APIs. Its canonical state stays outside replaceable generations; the
test exercises held A work, useful B, incompatible-candidate refusal and exact
native resource release. This is a trusted cooperative, finite-work Node profile.

The plugin author writes ordinary TypeScript against a pure semantic contract.
The private EF kit checks and packs that source, verifies the resulting artifact
and invokes it through its installed GM/LMU Host. Its current contract is
receiver-free: export closures, ordinary functions or explicitly bound methods;
do not depend on an implicit `this`. The kit has its own frozen toolchain and
package cohort, isolated from the root's pnpm/LMU selection.
On Linux x64, provide existing absolute Node 26.12.1 and pnpm 11.20.0 executable
paths and an absent absolute output directory:

```sh
pnpm plugin:author --output /absolute/new-review-profile \
  --node /absolute/node26.12.1 --pnpm /absolute/pnpm11.20.0
```

The retained output contains `author/` (editable source and its contract-only
lock), `kit/` (isolated frozen tools/Host) and `result/` (archive and evidence).
`kit/project/` is the owner's editable project integration. The native journey
copies it into a separate install root and qualifies its real public EF/GM/Effect
imports and LMU 0.4.0 operation. The retained compiled TEST Host continues to use
its separate LMU 0.2.0 profile. The two locks and their evidence stay independent.
Pass `--source /absolute/my-author/src` to qualify another ordinary author source.
The runner installs the kit's pinned native tools unless `--tools` selects an
existing verified tool directory. The E2E command accepts those same tool paths
through `TEMPLATE_PLUGIN_NODE`, `TEMPLATE_PLUGIN_PNPM` and optional
`TEMPLATE_PLUGIN_TOOLS`; the kit and contract identities are retained in
[one provenance record](tests/fixtures/plugin-author/provenance.json).
Set `TEMPLATE_PLUGIN_EVIDENCE` to an absent absolute directory to retain the
positive artifact/receipt, the rejecting-control receipt and that provenance.
This exercise does not publish a stable product SPI or qualify hostile-code containment.

To begin a project Host, copy the original packet to an absent destination with
an existing parent. With the packet's selected Node and exact pnpm executable:

```sh
cp -R /absolute/new-review-profile/kit/project /absolute/new-plugin-host
cd /absolute/new-plugin-host
/absolute/pnpm11.20.0 install --frozen-lockfile --ignore-scripts --ignore-pnpmfile
/absolute/pnpm11.20.0 check
/absolute/pnpm11.20.0 build
```

Edit its ordinary `src/` and connect the project-owned selection, configuration,
state, authority and resource ports. The [retained packet's exact guide](https://github.com/agent-teams-ai/extension-foundation/blob/7cbfc64d16f4fbffd4330a05eb9249a7b0243b3d/fixtures/composed-review-consumer/README.md)
explains the graph actually supplied by this template. `check` and `build`
compile that source; its executed selected-plan/update/custody journey is recorded
separately by `test:plugin-author`. The selected EF #100 packet contains independent
Review and Quota domains and a shared inert dependency. The native gate checks
sibling independence, old executable/declaration compatibility with a reissued
signed envelope, and the opt-in locked `strip-ansi-v1` dependency profile.
The default template author stays semantic-contract-only. For the optional
dependency profile use the retained kit's native `review-author.mjs` command with
`--dependency-profile strip-ansi-v1`; the exact owner guide owns its flags and
scope. Do not add another plugin coordinator or general npm loader.

The [current EF two-domain guide](https://github.com/agent-teams-ai/extension-foundation/blob/main/fixtures/composed-review-consumer/README.md#compose-independent-domains-in-one-project)
is a separate moving owner reference. EF #100 also has a provider-only PostgreSQL
reconstruction qualification; the template's Node journey does not establish
that production durability guarantee. See the
[cohort adoption plan](IMPLEMENTATION_PLAN.md#current-ef-multi-plugin-adoption--13-december-2026)
for source-bound evidence and delivery status.

The [owner guide](docs/owners/starter.md#use-the-complete-supported-lifecycle)
explains state, grants, effects, cancellation, resource custody and migrations.
Use the existing owner APIs when those concerns apply; a second updater or a
reduced facade would hide the operation and recovery contracts agents need.

## Native checks and tools

| Command | What it establishes |
| --- | --- |
| `pnpm check:changed` | The Foundation agent workflow selects the native route for changed files |
| `pnpm check:fast` | Build, strict typing, formatting, FMS, coverage, typed lint and Docs authority |
| `pnpm test` | Shared store semantics, persistence/restart and actual GM preparation/activation |
| `pnpm test:packed` | Isolated archive installations, frozen locks, public declarations, runtime behavior and dependency closure |
| `pnpm test:live` | The actual GM/LMU live Host profile, retained work, refusal and native resource observations |
| `pnpm test:plugin-author` | The independent semantic author and exact private EF author-kit journey |
| `pnpm plugin:author --output PATH --node PATH --pnpm PATH` | Retain an editable independent author project, its isolated kit and newly executed artifact evidence |
| `pnpm test:boundaries` | Native source policy rejects forbidden portable/root imports and missing source/package ownership |
| `pnpm test:rename` | Native disposable copy, managed-asset refusal and starter-only native scaffold and feature/library growth |
| `pnpm template:copy -- DESTINATION PROJECT_ID @scope/` | Native copy and baseline checks, retaining a permanent project without the disposable growth fixture |
| `pnpm check` / `pnpm sdk:check` | Complete ordinary source/consumer/copy route; the isolated plugin author gate is separate |
| `pnpm sdk:pack` | Clean compiler output and actual native package archives |
| `pnpm docs:find -- --text document` | Portable Docs discovery before reading or changing an owned document |
| `pnpm docs:protocol:check` | The fixed repository semantic Docs gate; hosted admission and enforcement require their own owner evidence |

Foundation, FMS, Stack, Docs and `node-or-bun` remain development dependencies.
Source policy v3 includes both production packages and root development tooling.
The plain consumer refuses Node and GM imports while it executes the installed
public entrypoints. A renamed copy does not replay the template's historical
scaffold plans or inherit its remote permissions.

## Maintain this starter

The [Central maintained starter guide](https://github.com/agent-teams-ai/.github/blob/main/docs/development/maintained-typescript-starter.md)
and [local maintenance route](BOOTSTRAP.md#maintaining-the-template) assign producer
impact reviews, released cohort updates and fresh consumer qualification. The
inherited Central Renovate preset owns routine dependency proposals; its reserved
Docs/Foundation cohort rules still require their owner qualification route.
Changes to shared components must review this template and link the outcome.

The [applicability record](BOOTSTRAP.md#architecture-and-applicability) and
[infrastructure selection guide](docs/owners/starter.md#select-infrastructure-at-its-real-boundary)
keep PostgreSQL/MikroORM, offline Sync, browser, Desktop and stronger execution
profiles explicit. Add the applicable adapter for a real feature and qualify its
actual target. The current Node and private author exercises remain bounded by
their own contracts and evidence.
