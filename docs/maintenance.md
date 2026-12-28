# Maintenance

The repository optimizes for stable install paths, self-contained skills, small context footprints, and verification that scales with the catalog.

## Canonical Layout

Keep skills flat at `skills/<name>/`. Areas and lifecycle states belong in frontmatter metadata and the generated catalog. Moving a skill between subject areas must not change its install path.

Every skill is an independent package. Its runtime references, scripts, assets, and license stay inside its directory. Every first-party skill uses MIT and bundles a copy of the root `LICENSE`. Repository-level evaluations and authoring tools may remain outside because clients do not need them to run the skill.

## Lifecycle

Use one status:

- `experimental`: behavior or compatibility is still gathering evidence.
- `stable`: supported behavior has representative evals and smoke tests.
- `deprecated`: retained for migration, with a replacement or removal plan.

Keep the installation path and command name intact when deprecating a skill. Use its summary to tell existing users what still works and where to start new work.

The [README](../README.md#skills) and [discovery catalog](../catalog.json) list stable and experimental skills. The README links to [deprecated skills](deprecated-skills.md) when any exist. Keep deprecated skill names, commands, and paths out of root files except for the `hidden` list in [skills.sh.json](../skills.sh.json).

List each active skill in one directory group. Put deprecated install names in `hidden` and map renamed skills directly to their active names in `redirects`. [Skills.sh](https://www.skills.sh/docs/customize) reads the configuration from the default branch after a CLI install with telemetry enabled. The public page can take time to refresh.

The [deprecated catalog](deprecated-skills.json) uses the same JSON schema and repository-relative paths as the discovery catalog. Tools that need the full inventory can combine the two `skills` arrays from the same release. Skill discovery, command support and automatic execution are distinct capabilities. Document each separately in the [compatibility guide](compatibility.md). Installers that scan skill directories can still list deprecated skills.

Keep evaluations, tests and scripts at their usual paths while the skill ships. When the catalog's coverage changes, include both catalog links in the release notes.

For a breaking change, identify the last compatible release and verify how users can retain or migrate saved work. Keep portable commands and shared fixtures independent of optional runtime components.

## Versioning

The repository uses one version and immutable Git tags when releases begin. Installer content hashes identify the exact installed bundle. Persisted state schemas keep their own integer version because storage compatibility differs from release compatibility.

Do not add per-skill versions unless consumers can independently pin and update those skills. Add Changesets only when multiple contributors or packages create recurring release-note and version-coordination errors. Changesets is not a substitute for checking every version-bearing manifest.

## Generated Files

Generate the README skill table, both JSON catalogs and the migration page from `SKILL.md` frontmatter.

```sh
bun run generate:catalog
```

Do not edit generated catalog content manually. `bun run check` fails when it is stale.

All repository TypeScript uses the strict root `tsconfig.json`. Installers, scripts and tests share one type check. CI also audits the lockfile and runs the offline slide layout check in Chrome.

## Evaluation

Every skill needs:

- positive trigger prompts,
- negative trigger prompts,
- ambiguous routing cases,
- behavioral cases with expected behavior and anti-patterns,
- checks for every relative resource,
- a host smoke test before a compatibility claim advances.

Trigger tests and behavioral tests are distinct. Correct instructions do not help if a host never selects the skill, and correct selection does not prove the workflow succeeds.

Live model evals are intentionally optional until the catalog and release cadence justify their cost. When introduced, compare with-skill runs against no-skill baselines and record the host and model used.

## Review Cadence

Prefer stable principles and primary-source links over copied host documentation. Review compatibility claims when a host integration changes or a smoke test fails, not on a calendar alone. Remove obsolete alternatives instead of accumulating historical branches in the operative skill.
