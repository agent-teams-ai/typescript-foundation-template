---
id: architecture.starter
type: explanation
status: active
owner: architecture
summary: Ownership and bounded qualification of the TypeScript starter example.
related: []
---

# Starter example ownership

The template owns one headless document-title capability and its teaching
example. Its public contracts describe useful operations, typed rejection and
conditional state updates. Its portable implementation owns validation and use
cases. The selected store adapter owns its representation and IO. The runnable
Host selects the adapter, owns its canonical state and closes acquired resources.

The contract package is independently consumable without an implementation.
The ordinary implementation is usable without GM. The optional GM package adds
only outer composition and declares the compatible GM peers supplied by its
Host. Independent installed consumers must verify all three claims.

Memory and file-backed adapters implement the same semantic storage contract.
The file adapter demonstrates one Host's persisted state and restart only; it
does not claim multi-process writes, production database durability or tenant
authorization. A PostgreSQL profile must implement the same semantic port with
adapter-local MikroORM and independently qualify concurrency, transactions,
tenant isolation and recovery. No ORM types enter these contracts.

This initial profile is static trusted Node composition. Browser, Desktop,
untrusted extension containment and live A/B replacement need their owning
qualified profiles before they can be advertised. Preserve state and pending
operations outside a replaceable feature generation from the beginning.

## Contract semantics

An absent document has revision zero. A valid write trims the title, requires one
to 120 UTF-16 code units and an expected nonnegative safe integer revision, then asks
the store to compare and write atomically within its declared concurrency scope.
A successful write advances the revision by one. A stale command returns
`conflict` with the current revision and leaves the state intact. Storage failure,
invalid persisted state or an exhausted safe integer revision returns
`unavailable`. Invalid input is rejected before storage is called.
The store port receives these application-validated values; it does not repeat
the application's input policy in each infrastructure implementation.

Snapshots are detached values. A caller changing a returned object's properties
must not mutate retained storage state. Adapters must not resolve a write as
successful before its selected persistence operation completes. This port owns
those semantic promises; a database adapter chooses its private schema and
implementation of compare-and-write.

## Source and package ownership

| Consumer | Public entry | Dependencies it selects |
| --- | --- | --- |
| Contract-only consumer | `@starter/document-contracts` | Application-owned types only |
| Ordinary application | `@starter/document` and `@starter/document/memory` | Contract and portable implementation |
| Node persistence Host | `@starter/document/node` | Explicit Node file adapter |
| Get Modular Host | `@starter/document-gm` and optional `/host` | Actual GM composition and declared compatible peers |

The [FMS adoption profile](../../architecture/feature-module-standard.json) owns
the actual module and role facts. The Foundation source policy owns allowed
imports. The quality topology is generated from those facts through FMS's public
mapper and checked for drift; it is not a second manually maintained graph.
Runtime code cannot import the development-only root tooling or its dependencies.

The Host lives in the GM package's outer composition directory. It selects a
store, supplies its capability and closes the GM scope. It retains no file handle
between calls. Construction of the file adapter performs no IO before preparation.
The store is borrowed by the feature and remains owned by the caller.

## Qualification and change ownership

`pnpm check` owns the complete local route. It includes native source and quality
checks, the same store contract for both adapters, real process restart, GM
preparation refusal, three separately installed packed consumers, rejecting
source-policy controls and a renamed project/scope. No check may silently skip an
unavailable prerequisite or treat a generic tool execution error as an expected
architecture rejection.

The prepared template's delivery status is recorded in
[BOOTSTRAP.md](../../BOOTSTRAP.md#qualification-record). Future consumer projects
own their own tests, target profiles and runtime promises. The
[accepted decision](../decisions/0001-portable-library-and-optional-composition.md)
records the package rationale; the
[Central maintained starter guide](https://github.com/agent-teams-ai/.github/blob/main/docs/development/maintained-typescript-starter.md)
owns the cross-repository maintenance obligation. Template maintainers must update
this example and its evidence when an applicable producer or owner rule changes.
