# Agent Skills

[![skills.sh](https://skills.sh/b/dennexequiel/skills)](https://skills.sh/dennexequiel/skills)

Agent skills that come with receipts. No skill here asks you to take its word.

Each skill explains when to use it and what evidence supports a result. Evaluation scenarios cover when to activate, when to stay out of the way, and how to handle missing checks. Repository tests validate packaging and the behavior of the included tools.

Every skill is independently installable and keeps its portable instructions separate from optional host integrations.

## Skills

<!-- catalog:start -->
| Skill | Status | Areas | Purpose |
| --- | --- | --- | --- |
| [Ace](skills/ace/) | deprecated | workflow, autonomy | Keep using Ace commands and saved missions. Choose Check That Work for new completion reviews. |
| [Check That Work](skills/check-that-work/) | experimental | workflow, verification | Check each requested outcome against the final work. Show what passed, what failed, and what still needs proof. |
| [Prep That Doc](skills/prep-that-doc/) | stable | documentation, writing | Review engineering Markdown with document-aware rules, protected content, and evidence before edits. |
| [Prep That Flow](skills/prep-that-flow/) | experimental | interface, interaction-design, usability | Design and verify how people start, repeat, interrupt and resume tasks across screens and devices. |
| [Prep That Slide](skills/prep-that-slide/) | experimental | presentations, documents, design | Design PDF, PowerPoint (PPTX), HTML and connected Google Slides presentations with available authoring and export tools. |
<!-- catalog:end -->

## Install A Skill

Choose a skill from the catalog and open its page for purpose, usage, compatibility, and exact installation guidance. The `skills` CLI can install a selected skill for its supported clients:

```sh
# Node.js
npx skills add dennexequiel/skills --skill SKILL_NAME

# Bun
bunx skills add dennexequiel/skills --skill SKILL_NAME
```

Replace `SKILL_NAME` with a name from the catalog. Use one package runner, not both. Host invocation and optional integrations vary by skill.

To install a selected skill globally for Claude Code without interactive prompts:

```sh
npx skills add dennexequiel/skills --skill SKILL_NAME --agent claude-code --global --yes
```

Claude Code can also take the whole collection as a plugin, which tracks this repository instead of copying editable files into your project:

```text
/plugin marketplace add dennexequiel/skills
/plugin install dennexequiel-skills
```

Pick one route. Installing both leaves you with every skill twice.

## Work On The Repository

Clone the repository to inspect, validate, or contribute to the collection:

```sh
git clone https://github.com/dennexequiel/skills.git
cd skills
bun install --frozen-lockfile
bun run check
```

The current skill bundles have no runtime package dependencies. Repository development uses pinned TypeScript and host API types. The full check validates TypeScript, skill metadata, bundle containment, references, routing fixtures, description collisions, generated catalog state, installer behavior, behavioral-case schemas, and the contract clauses each skill publishes. `bun run check` does not run behavioral cases against live models. Optional evaluation runners invoke the configured harness only when explicitly run.

## Structure

```text
skills/<name>/SKILL.md       Portable instructions and discovery metadata
skills/<name>/references/    Detail loaded only when the task needs it
skills/<name>/scripts/       Executables the skill ships to the user
evals/<name>/                Behavioral scenarios and expected outcomes
adapters/<runtime>/          Runtime-specific commands, plugins, and install notes
scripts/                     Repository validation, local installers, and host smoke checks
.claude-plugin/              Claude Code marketplace and plugin manifests
```

The skill package is the source of truth. Adapters may implement capabilities such as durable state or automatic continuation, but may not weaken the skill's behavioral, safety, or verification guarantees.

Areas and lifecycle states are catalog metadata, not directories. Canonical skill paths stay flat and stable as the collection grows. See [maintenance](docs/maintenance.md) and [compatibility](docs/compatibility.md).

Releases use verified repository-wide SemVer tags without publishing an npm package. See [releases](docs/releases.md).

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md) for the skill contract, required evaluations, and validation workflow. New skills stay at `skills/<name>/` so their install paths remain stable as the catalog grows.

## License

This repository is licensed under the [MIT License](LICENSE). Each skill bundles a copy so standalone installations retain the applicable terms.
