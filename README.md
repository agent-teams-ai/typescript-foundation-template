# TypeScript Foundation template

A maintained Node/TypeScript starting point with one useful headless feature,
replaceable storage adapters, actual Get Modular composition and the shared Agent
Teams engineering tools. Every npm package is private. A copied project selects
its own product scope, owners and runtime profiles.

**Maintained public template:** GitHub's **Use this template** setting is enabled.
This source adopts the published Foundation scaffold correction. A fresh consumer
completed all three native Plan/review/Apply journeys using the public artifact,
and the complete template check passed on Node 26.12.1, including independently
installed packages, rejecting controls and a uniquely renamed project. The
[qualification record](BOOTSTRAP.md#qualification-record) separates that proof
from earlier hosted Node 24/26 runs and the final source's required CI.
Managed Docs onboarding and remote administration/enforcement remain pending.
The example qualifies its declared static Node profile; additional product
profiles need their own evidence.
The separate [hosted setup route](BOOTSTRAP.md#hosted-setup-and-pending-authority)
lists remaining Central registration, managed Docs admission and remote readback.

## Start here

Read [BOOTSTRAP.md](BOOTSTRAP.md) for identity changes, component applicability and
maintenance. Read [AGENTS.md](AGENTS.md) for the agent workflow and
[docs/README.md](docs/README.md) for portable documentation navigation. The
[implementation plan](IMPLEMENTATION_PLAN.md) states the bounded delivery scope.

The root manifest owns the exact package manager and development tools; the
workspace catalog owns the selected GM peer versions. Use the pinned Node version
in `.node-version` or the other qualified CI matrix entry.

```sh
corepack enable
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
| `pnpm test:rename` | A fresh project/scope copy regenerates its native lock and passes checks and installed consumers |
| `pnpm check` / `pnpm sdk:check` | The complete local qualification route |
| `pnpm sdk:pack` | Clean compiler output and actual native package archives |
| `pnpm docs:find --text document` | Portable Docs discovery before reading or changing an owned document |
| `pnpm docs:protocol:check` | The fixed repository semantic Docs gate used by the admitted ordinary hosted caller |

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
