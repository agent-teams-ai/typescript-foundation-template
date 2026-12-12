# Agent navigation

Read README.md, BOOTSTRAP.md and docs/README.md, then follow the canonical
[Engineering Quality Standard](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md)
and [repository bootstrap](https://github.com/agent-teams-ai/.github/blob/main/docs/repository-admission.md#new-repository-bootstrap).

**Live-update-first:** read the
[owned rule and executable examples](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md#live-update-first-start-here)
before applicable module work. State and pending operations belong to the Host;
adopt LMU only for the actual qualified target profile. Keep temporary static or
restart profiles explicit. A pure helper needs no lifecycle manager.

Use narrow owner-defined contracts. Domain/application code and contract packages
must not import MikroORM, database drivers, Node, UI, transport or GM machinery.
Use MikroORM inside the selected PostgreSQL adapter when that profile is added;
keep entities, EntityManager and ORM transaction handles inside that adapter.
Do not introduce a generic ORM facade or shared business repository hierarchy.

Follow the [node-or-bun process rule](https://github.com/agent-teams-ai/.github/blob/main/docs/development-tools.md#node-or-bun-process-execution)
for finite external commands. Use exact installed tools and the selected Node
adapter; qualify any specialist process-lifetime exception at its owner.

Foundation, FMS, Stack and Docs are development tools. Their configuration lives
in this repository; production consumers never install Foundation as a runtime
dependency. Follow the
[Universal SDK standard](https://github.com/agent-teams-ai/.github/blob/main/docs/universal-sdk-standard.md)
and the selected Library profile for the packed example.

While editing run `pnpm check:changed`; before handoff run `pnpm check:fast`;
before delivery run the complete `pnpm check`. Do not infer success from a
preview, skipped check, template copy or package installation. Read the maintained
upgrade route before changing exact pins, policies or qualification evidence.

<!-- agent-teams:portable-docs:start -->
<!-- agent-teams-docs:route/v1 begin -->
Use [.agents/skills/docs-authoring/SKILL.md](.agents/skills/docs-authoring/SKILL.md) for documentation.
<!-- agent-teams-docs:route/v1 end -->
<!-- agent-teams:portable-docs:end -->
