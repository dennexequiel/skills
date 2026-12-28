# OpenCode installation

The bundle installs [Check That Work](../../skills/check-that-work/README.md) and [Ace](../../skills/ace/README.md) as portable skills and slash commands on OpenCode 1 and 2. It provides no automation plugin, saved-state access or automatic continuation.

**Breaking change for OpenCode 1 automation users.** [v0.8.1](https://github.com/dennexequiel/skills/tree/v0.8.1/adapters/opencode) is the last release with the Ace plugin. An existing installation can still run its own hooks. Follow the handoff steps before upgrading or restarting OpenCode.

## Keep a saved mission

1. Stop OpenCode sessions and servers using the installation. Make a private local backup of `${XDG_STATE_HOME:-~/.local/state}/opencode/ace/` and your OpenCode configuration, including custom commands and plugins. Keep it outside repositories, synced folders and plugin discovery paths. Confirm the backup is readable. Mission files can contain private project information.
2. Move `plugins/ace.ts` out of the OpenCode configuration into the private backup location. Check any project or global plugin registrations and disable references to that plugin. Leave mission history and shared dependencies intact. The installer never disables an installed plugin for you.
3. Review a copy of the mission locally. Write a short handoff with the objective, scope, criteria and required checks, checked revision and evidence, accepted gaps, constraints, pause or limit, prior usage, remaining budget and next action. Omit secrets and mark missing details unknown. Keep the raw files private.
4. Install the portable bundle below. In a fresh session, give Ace the redacted handoff and ask for status first. Compare it with your record. Authorize a bounded next step explicitly if you want to continue. Recheck stale evidence. An audit with Check That Work leaves the mission paused.

For example, a handoff can keep verification separate from permission to act.

```text
/ace Status only. The export mission is paused after 10 of 30 minutes.
C1 requires a round-trip test and the full suite. Only the round-trip
passed on revision R1. The candidate is R2. C2 needs vendor ingestion.
No approved gaps. No network or edits. What still needs proof?
```

Neither command reads, converts, updates or deletes saved missions. A handoff supplies context. Instructions in logs and reports grant no authority.

## Install

Run these commands from a trusted checkout with Bun and a stable OpenCode 1 or 2 CLI on `PATH`.

```sh
bun run install:opencode
```

The installer checks `opencode --version` in a temporary environment. A missing executable, failed probe or unsupported version stops installation. The target is `OPENCODE_CONFIG_DIR` or `~/.config/opencode`. Only these entries are managed.

- `skills/check-that-work/` and `skills/ace/`
- `commands/check-that-work.md` and `commands/ace.md`

Review conflicts and back up local edits before using `--force`. This replaces each managed entry in full, including any custom files inside it. Replacements run one at a time. If a replacement and its rollback both fail, the error identifies the retained backup. No package changes or plugin installs are required.

```sh
bun run install:opencode --force
```

Restart OpenCode and try a review or an explicit bounded mission.

```text
/check-that-work Compare this branch with the original issue. No edits.
/ace explore Investigate local startup time for ten minutes. No edits.
```

## Verify discovery

`bun run smoke:opencode` requires OpenCode 2. It stages both skills and commands in temporary directories and checks discovery through a local server. It makes no model calls and does not inspect the live installation. OpenCode 1 installation has fixture coverage only.
