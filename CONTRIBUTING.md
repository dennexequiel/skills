# Contributing

Keep each skill self-contained so people can install it on its own. To use a skill without working on the repository, see [installation options](docs/installation.md).

## Set up the repository

Use Git and Bun. Run checks in a clone. Installer and evaluation tests use disposable Git repositories.

```sh
git clone https://github.com/dennexequiel/skills.git
cd skills
bun install --frozen-lockfile
bun run check
```

The repository pins TypeScript and Bun types for development. Run `bun audit` to check the locked dependencies. The skill bundles have no runtime package dependencies.

`bun run check` validates types, skill metadata, links, bundled files, generated catalogs and installer behavior. It also checks the rules each skill defines and looks for overlapping skill descriptions.

The checks validate the structure of the prompts and expected results in `evals/` without sending them to a model. Run live evaluations separately to see how an agent responds.

To check whether the skill helps, choose a realistic request and write down what a correct answer must do. Run it in two fresh sessions with the same model, tools and inputs. Enable the skill in just one session. Hide which answer used the skill, compare both against the criteria and record ties and regressions. Include an easy request where extra steps would waste the user's time. Keep the model, settings and results with the review.

## Where files belong

| Path | Contents |
| --- | --- |
| `skills/<name>/SKILL.md` | When to use the skill, what it does and how to check the result. |
| `skills/<name>/references/` | Details the agent reads as needed. |
| `skills/<name>/scripts/` | Scripts installed with the skill. |
| `evals/<name>/` | Example requests, expected behavior and cases where the skill should stay out of the way. |
| `adapters/<runtime>/` | Commands, plugins and setup instructions for a specific agent. |
| `scripts/` | Repository checks, installers and checks that run in a host agent. |
| `tests/` | Tests for skill behavior, installation and repository conventions. |
| `.claude-plugin/` | Claude Code plugin and marketplace manifests. |

An adapter must preserve the user's permissions and the skill's required checks. Document what the installer writes, how to back up private state and what a user must do to migrate. See the [security policy](SECURITY.md).

## Public content

Publish maintained instructions, reproducible evaluation evidence and reviewed examples. Keep client material, raw conversations, research scratchpads, temporary outputs and machine-specific paths in the ignored `.local/` directory unless their publication is explicitly authorized and their content is reviewed.

Before a commit or push, inspect the files being published, including image content and metadata. For public results, include artifacts readers can inspect or source files they can run. Keep private paths out of the evidence. Preview images should use fictional or approved content. Preserve required third-party licenses and attribution.

## Add or change a skill

1. Keep the canonical path at `skills/<name>/SKILL.md`.
2. Include Agent Skills fields `name` and `description`, set `license: MIT`, and add repository catalog metadata for `display-name`, `summary`, `status`, and `areas`.
3. Use an `experimental`, `stable`, or `deprecated` status. Write areas as unique, comma-separated kebab-case values. The README shows these areas as tags. Use `interface` first for user interface (UI) skills, followed by specific topics such as `interaction-design`. The catalog keeps each original value.
4. Add `skills/<name>/README.md` with `Install`, `Use`, `Compatibility`, and `Limitations` sections.
5. Bundle a copy of the root `LICENSE` and keep runtime resources inside the skill directory with direct links from `SKILL.md`.
6. Add positive, negative, and ambiguous trigger cases under `evals/<name>/triggers.json`.
7. Add at least five behavioral cases with expected behavior and anti-patterns under `evals/<name>/evals.json`. Each case needs a distinct name and prompt; near-duplicates fail the check.
8. Record each claimed host in the per-skill [compatibility matrix](docs/compatibility.md). Each claim column takes `Yes`, `No`, `Not yet`, or `Unverified`, one row per skill and host. A smoke claim reads ``Yes (`bun run <script>`)`` and the script must exist in `package.json`. Use `Unverified` instead of implying untested support.
9. Add the skill to the `skills` array in `.claude-plugin/plugin.json`. Keep existing installation paths available when a skill is deprecated.
10. Run `bun run generate:catalog` after metadata changes. Check the active catalog and the [migration guidance](docs/maintenance.md#lifecycle).
11. List each active skill once in [skills.sh.json](skills.sh.json). Follow the [directory rules](docs/maintenance.md#lifecycle) for renames and deprecations.
12. Give each active skill a [self-contained example](examples/README.md). Link the heading to its README's Use section, include the install name in the prompt and show how to check the answer.
13. Run `bun run check`.
14. Confirm the installer discovers the skill with `npx skills add . --list`, and the frontmatter with `npx skills-ref validate ./skills/<name>`. Repository checks validate this project's schema, not the installer's or the specification's.
15. Run the smoke command for any host whose row claims one, currently `bun run smoke:opencode`, `bun run smoke:agy`, and `bun run smoke:claude-code`. They need that host installed, so `bun run check` cannot run them.

Keep adapter dependencies and installation logic outside the skill bundle. Before adding dependencies, host adapters, generated copies of instructions or release tooling, explain the maintenance problem they solve.

## Open a pull request

Use Conventional Commit prefixes such as `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, and `perf:`. Keep each commit focused on one concern. Use the same form for pull request titles: `<type>(<optional-kebab-scope>): <imperative lower-case subject>`. Pull request titles have a 72-character limit, no consecutive spaces, and no trailing punctuation.

The [maintenance guide](docs/maintenance.md) explains how to keep install paths stable across releases. We use one [release tag](docs/releases.md) for the repository and do not publish an npm package.
