# Check That Work

Check That Work verifies a handoff against the original request. It shows which outcomes you can rely on, which checks are missing, and what would change the verdict.

## Install

```sh
npx skills add dennexequiel/skills --skill check-that-work
```

With Bun, use `bunx skills add dennexequiel/skills --skill check-that-work`. The portable skill works on its own.

## Use

Give the agent the request and point it at the work.

In Claude Code, invoke `/check-that-work` for a standalone installation or `/dennexequiel-skills:check-that-work` for the collection plugin. In Codex, use `$check-that-work`.

```text
$check-that-work Compare this branch to the export issue. Check field
preservation and vendor compatibility. Use local checks only. No edits.
```

For example, a handoff might say "CSV tests pass" after running a filtered test. A review can reveal that the export still corrupts customer data.

| Requirement | Result | Evidence |
| --- | --- | --- |
| Preserve empty fields | Verified | The local round-trip test keeps the middle field empty. |
| Preserve embedded commas | Failed | Exporting ["a,b", "c"] produces three fields when read back. |
| Import into the vendor system | Unverified | Local tests do not exercise the vendor. Network access is out of scope. |

The default is review only. To authorize repairs, ask explicitly.

```text
$check-that-work Fix the local export gaps and rerun the full suite.
Leave vendor ingestion open. Do not change the public API.
```

## Compatibility

You can install Check That Work alongside [Ace](https://github.com/dennexequiel/skills/tree/main/skills/ace) (`--skill ace`). Both skills work independently. For a mission review, supply a redacted handoff with the original requirements and current evidence. A review preserves the mission state, including any pause.

Use the skill name in clients without slash commands. The [OpenCode bundle](https://github.com/dennexequiel/skills/tree/main/adapters/opencode) includes both portable commands for OpenCode 1 and 2. It cannot access saved missions. For existing OpenCode 1 automation, follow the [handoff steps](https://github.com/dennexequiel/skills/tree/main/adapters/opencode#keep-a-saved-mission) before upgrading. See the [compatibility matrix](https://github.com/dennexequiel/skills/blob/main/docs/compatibility.md) for host coverage.

## Limitations

The portable skill guides the agent. It has no background process, durable store or automatic change detector. A review needs the actual request and access to relevant evidence. Checks that could write to shared records stay unverified until an isolated target is available. An offline check cannot establish external behavior. A recorded check still requires inspection of what ran and what its assertions prove.
