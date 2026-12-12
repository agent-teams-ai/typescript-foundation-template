# TypeScript Foundation template

A maintained Node/TypeScript starting point with one useful headless feature,
replaceable storage adapters, actual Get Modular composition and the shared Agent
Teams engineering tools. Every npm package is private. A copied project selects
its own product scope, owners and runtime profiles.

**Maintained public template:** GitHub's **Use this template** setting is enabled.
The published Foundation scaffold correction and portable copy route passed the
complete hosted Node 24/26 checks after [PR #5](https://github.com/agent-teams-ai/typescript-foundation-template/pull/5)
and [PR #6](https://github.com/agent-teams-ai/typescript-foundation-template/pull/6).
This source now adopts its genuinely qualified managed Docs cohort through native
Plan/Apply. The [qualification record](BOOTSTRAP.md#qualification-record) preserves
the exact earlier source and native operation evidence. Central census, hosted
managed admission and remote required-check enforcement remain separate gates.
The example qualifies its declared static Node profile; additional product
profiles need their own evidence.

## Start here

Read [BOOTSTRAP.md](BOOTSTRAP.md) for identity changes, component applicability and
maintenance. Read [AGENTS.md](AGENTS.md) for the agent workflow and
[docs/README.md](docs/README.md) for portable documentation navigation. The
[implementation plan](IMPLEMENTATION_PLAN.md) states the bounded delivery scope.

The root manifest owns the exact package manager and development tools; the
workspace catalog owns the selected GM peer versions. Use the pinned Node version
in `.node-version` or the other qualified CI matrix entry. For the managed source,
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
When running this managed source on Node 24, set `TEMPLATE_DOCS_NODE26_EXECUTABLE`
to an existing absolute Node 26.12.1 binary. CI installs both roles explicitly.
A missing or wrong controller fails before the destination is created. A portable
copy has no managed source binding and needs only its selected consumer runtime.

## A small feature with three independent consumers

| Package | Responsibility | Public entrypoints |
| --- | --- | --- |
| `@starter/document-contracts` | Application-owned API, storage port and typed results | `.` |
| `@starter/document` | Input validation and semantic use case; memory and Node file implementations of the port | `.`, `./memory`, `./node` |
| `@starter/document-gm` | Optional Get Modular declarations and outer Host composition | `.`, `./host` |

The ordinary API accepts a `DocumentStore` and exposes `read` and `rename`.
Neither its contract nor its portable behavior imports an ORM, Node or GM. A
consumer chooses the memory adapter, Node file adapter or its own implementation.
MikroORM belongs inside a selected PostgreSQL adapter when the project needs
PostgreSQL. Its entities, queries and transaction handles stay inside that adapter.

Three separately installed consumers justify these package boundaries. Internal
domain, application and adapter folders stay inside one feature package. Get
Modular prepares explicit wiring before activation; the Host owns the borrowed
store and closes the activation scope. Reusing that store across activations
preserves state without making a live-update claim.

The [owner document](docs/owners/starter.md),
[ADR-0001](docs/decisions/0001-portable-library-and-optional-composition.md) and
[full FMS v1.1 adoption profile](architecture/feature-module-standard.json) describe
these boundaries and their limits. This is the Universal SDK **Library** profile:
ordinary compilation, explicit exports and real installed archive consumers.

## Native checks and tools

| Command | What it establishes |
| --- | --- |
| `pnpm check:changed` | The Foundation agent workflow selects the native route for changed files |
| `pnpm check:fast` | Build, strict typing, formatting, FMS, coverage, typed lint and Docs authority |
| `pnpm test` | Shared store semantics, persistence/restart and actual GM preparation/activation |
| `pnpm test:packed` | Three isolated archive installations, frozen locks, public declarations, runtime behavior and dependency closure |
| `pnpm test:boundaries` | Native source policy rejects forbidden portable/root imports and missing source/package ownership |
| `pnpm test:rename` | Disposable native managed-to-portable or portable copy, real runtime checks and a damaged managed-asset refusal |
| `pnpm template:copy -- DESTINATION PROJECT_ID @scope/` | The same native copy path, retaining a successful permanent project at an absent absolute destination |
| `pnpm check` / `pnpm sdk:check` | The complete local qualification route |
| `pnpm sdk:pack` | Clean compiler output and actual native package archives |
| `pnpm docs:find --text document` | Portable Docs discovery before reading or changing an owned document |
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

Sync Foundation, Extension Foundation, Live Module Updates, browser, Desktop and
production database adoption are explicit next tracks in
[BOOTSTRAP.md](BOOTSTRAP.md#architecture-and-applicability). They are added for a
real consumer journey with their own owner contracts and evidence.
