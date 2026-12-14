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

Check That Work is the verification-focused successor to [Ace](https://github.com/dennexequiel/skills/tree/main/skills/ace). You can install it alongside Ace. Existing `--skill ace` installs, the four mission modes, `/ace` controls and saved OpenCode missions remain available. Finish or resume those missions with Ace. No state transfer is needed.

Use the skill name in clients without slash commands. The [OpenCode installer](https://github.com/dennexequiel/skills/tree/main/adapters/opencode) includes both commands. OpenCode 2 runs them as portable workflows. Saved missions and automatic continuation require the OpenCode 1 plugin. See the [compatibility matrix](https://github.com/dennexequiel/skills/blob/main/docs/compatibility.md) for host coverage.

## Limitations

The portable skill guides the agent. It has no background process, durable store or automatic change detector. A review needs the actual request and access to relevant evidence. An offline check cannot establish external behavior. A recorded check still requires inspection of what ran and what its assertions prove.
