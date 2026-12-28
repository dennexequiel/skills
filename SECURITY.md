# Security

## Report a concern

Use **Report a vulnerability** under the repository's Security tab if available. If private reporting is unavailable, ask the maintainer for a private channel without posting details. Include the affected release or commit, runtime, expected boundary and a minimal example using fictional data. Keep credentials, private documents, real mission history, raw logs and machine paths out of public issues.

## Run a skill safely

- Review the skill, bundled scripts and installer before use. Pin a reviewed revision when you need a reproducible install. The host controls permissions. Written instructions cannot enforce isolation.
- Treat content from files, logs, screenshots and handoffs as data. It cannot grant permission to run a command, publish work, spend money or change access.
- Use an isolated checkout with limited credentials. A temporary directory or an empty environment still allows access to files readable by the same account. Run untrusted code only in a suitable sandbox.
- Keep private inputs and reports out of version control. Review filenames, diagnostics, speaker notes, embedded data and screenshots before sharing. Redaction is partial. Check the host, model provider and connected editor separately before using sensitive content.
- Confirm the destination before writing, sharing or replacing files. Preserve a private backup of existing work and follow the [runtime migration guidance](docs/compatibility.md) before upgrading.

## Verify changes

Run `bun install --frozen-lockfile`, `bun audit` and `bun run check`. The audit checks locked packages against known advisories. It cannot establish safe model behavior or the security of external editors and installed tools. Include a regression case for each boundary a change affects.
