# Installation options

To [install a skill in the current project](../README.md#install-a-skill), use the interactive installer. The options below let you choose an agent, install across projects or get the whole collection. Choose one installation method per agent to avoid duplicates.

## Choose an agent

Use `--agent` to select an agent and `--skill` to select a skill. For example, this installs Prep That Doc for Codex in the current project.

```sh
npx skills add dennexequiel/skills --skill prep-that-doc --agent codex
```

For a different skill, replace `prep-that-doc` with an [install name](../README.md#skills). With Bun, replace `npx` with `bunx`.

## Migrate a presentation workflow

[v0.8.1](https://github.com/dennexequiel/skills/tree/v0.8.1/skills/prep-that-slide) is the last release with `prep-that-slide`. For [Prep That Deck](../skills/prep-that-deck/), install `prep-that-deck` in the same scope. Add `--global` if you use a global installation.

```sh
npx skills add dennexequiel/skills --skill prep-that-deck
```

Update saved prompts and script paths to use `prep-that-deck`. Try the command on a copy of a presentation before retiring the old installation. Your slides need no conversion.

## Install across projects

Use `--global` for all your projects. This example installs Prep That Doc for Claude Code. Omit `--yes` if you want to review the prompts.

```sh
npx skills add dennexequiel/skills --skill prep-that-doc --agent claude-code --global --yes
```

Run `npx skills list --global` to confirm the skill is available across projects. Start a new session and try the [Prep That Doc example](../examples/README.md#prep-that-doc).

## Install the Claude Code plugin

Run these commands in Claude Code, one at a time.

```text
/plugin marketplace add dennexequiel/skills
/plugin install dennexequiel-skills@dennexequiel
```

The plugin installs the whole collection. Use the plugin name before the skill name to invoke a skill directly.

```text
/dennexequiel-skills:prep-that-doc Review README.md without editing it.
```

## Check compatibility

The [compatibility guide](compatibility.md) lists the commands and checks for each agent. The [OpenCode bundle](../adapters/opencode/) installs portable commands for OpenCode 1 and 2. [v0.8.1](https://github.com/dennexequiel/skills/tree/v0.8.1/adapters/opencode) is the last release with Ace automation. If you have saved missions, [back up your history, disable the plugin and prepare a handoff](../adapters/opencode/#keep-a-saved-mission) before upgrading.
