# Agent skills

[![skills.sh](https://skills.sh/b/dennexequiel/skills)](https://skills.sh/dennexequiel/skills)

A growing collection of portable skills for AI agents, with example prompts and ways to check the results.

## Skills

You can [install a single skill](#install-a-skill) or use the [Claude Code plugin](docs/installation.md#install-the-claude-code-plugin) for the whole collection. Open a skill below for examples, requirements and limitations.

<!-- catalog:start -->
| Skill | What it does | Install name | Status |
| --- | --- | --- | --- |
| [Check That Work](skills/check-that-work/) | Check each requested outcome against the final work. Show what passed, what failed, and what still needs proof. | `check-that-work` | experimental |
| [Prep That Deck](skills/prep-that-deck/) | Create, review or revise slides for PDF, PowerPoint or HTML. Use a connected editor for Google Slides. | `prep-that-deck` | experimental |
| [Prep That Doc](skills/prep-that-doc/) | Write or review technical docs in Markdown. Find missing steps, unclear instructions and broken links. | `prep-that-doc` | stable |
| [Prep That Flow](skills/prep-that-flow/) | Design and verify how people start, repeat, interrupt and resume tasks across screens and devices. | `prep-that-flow` | experimental |

The installer also lists [deprecated skills](docs/deprecated-skills.md). Their commands still work. The guide explains what to use for new work.
<!-- catalog:end -->

## Install a skill

From your project directory, run the [skills installer](https://github.com/vercel-labs/skills#install-a-skill) with Node.js 22.20 or later. If you use Bun, replace `npx` with `bunx` in the commands below.

```sh
npx skills add dennexequiel/skills
```

Use the install names in the table to find the skills you want. Press Space to select each one and Enter to confirm. Choose your agent when prompted. The installer defaults to the current project.

To skip the skill picker, pass an install name to `--skill`. For example, this command selects Check That Work.

```sh
npx skills add dennexequiel/skills --skill check-that-work
```

Run `npx skills list` to confirm the skill appears in your project. Start a new session with your agent and try an [example](#examples).

For a global install or a specific agent, see [installation options](docs/installation.md). The [compatibility guide](docs/compatibility.md) lists supported commands and what each agent can do.

## Examples

Suppose you're adding saved drafts to a form. Pick the request that fits your task and give your agent the files or notes it needs. Each example uses one skill.

### Design the flow

> Use prep-that-flow to design how someone saves a draft on their phone and comes back to it. Show what they see if the connection drops during the save.

### Check the implementation

> Use check-that-work to verify that a saved draft survives a page refresh on this branch. Run the relevant tests and tell me what they prove. Leave the code unchanged.

If a test only checks for the "Saved" message, the review should flag the refresh as unverified. To check that the draft survived, reload the page and compare the answers with what you saved.

### Review the instructions

> Use prep-that-doc to review the draft recovery section of our help guide. Can a returning user find the draft and tell which changes were saved? Flag missing steps without editing the file.

### Prepare a presentation

> Use prep-that-deck to brief the product team. Six of eight participants saw "Saved". We never asked them to reopen the draft.

"Six people saw confirmation" is supported. "Six people recovered their work" would need a different test. Put that gap on the evidence slide and ask the team to test reopening.

## Contributing

[Report an issue](https://github.com/dennexequiel/skills/issues) or read the [contribution guide](CONTRIBUTING.md) to set up the repository, add a skill and run the checks.

## License

The [MIT license](LICENSE) covers the project's own work. Each skill includes a copy. Prep That Deck bundles [fonts](skills/prep-that-deck/assets/fonts/manifest.json) under the SIL Open Font License and [Phosphor icons](skills/prep-that-deck/assets/icons/phosphor/LICENSE.txt) under their own MIT license.
