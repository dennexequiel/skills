# Agent skills

[![skills.sh](https://skills.sh/b/dennexequiel/skills)](https://skills.sh/dennexequiel/skills)

A growing collection of portable skills for AI agents, with example prompts and ways to check the results.

## Skills

You can [install a single skill](#install-a-skill) or use the [Claude Code plugin](docs/installation.md#install-the-claude-code-plugin) for the whole collection. Open a skill below for examples, requirements and limitations.

<!-- catalog:start -->
| Skill | Tags | What it does | Install name | Status |
| --- | --- | --- | --- | --- |
| [Check That Work](skills/check-that-work/) | Workflow · Verification | Check each requested outcome against the final work. Show what passed, what failed, and what still needs proof. | `check-that-work` | experimental |
| [Make That Tangible](skills/make-that-tangible/) | UI · Visual design · Soft skeuomorphism | Compare a familiar physical cue with a plain control. Keep it only when it helps people predict or understand an action. | `make-that-tangible` | experimental |
| [Prep That Deck](skills/prep-that-deck/) | Presentations · Documents · Design | Create, review or revise slides for PDF, PowerPoint or HTML. Use a connected editor for Google Slides. | `prep-that-deck` | experimental |
| [Prep That Doc](skills/prep-that-doc/) | Documentation · Writing | Write or review technical docs in Markdown. Find missing steps, unclear instructions and broken links. | `prep-that-doc` | stable |
| [Prep That Flow](skills/prep-that-flow/) | UI · Interaction design · Usability | Design, review or prototype UI flows. Simplify repeated actions and help people pick up where they left off. | `prep-that-flow` | stable |

The installer also lists [deprecated skills](docs/deprecated-skills.md). Their commands still work. The guide explains what to use for new work.
<!-- catalog:end -->

For user interface (UI) work, choose [Prep That Flow](skills/prep-that-flow/) when someone gets stuck or loses their place during a task. Ask for [Make That Tangible](skills/make-that-tangible/) by name to explore whether a familiar physical cue makes one action clearer. You can use either skill on its own.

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

Suppose a team is adding saved drafts to a form. Each request below includes a way to judge the answer.

### Design the flow

> Use prep-that-flow to review two quick saves. I change the address twice. The first save finishes last.

The second address should stay visible. If the server can apply writes out of order, reopen the draft to check which address survived before showing "Saved".

### Clarify a control

> Use make-that-tangible to compare a bookmark with a plain "Save draft" button.

Give both controls the same label. Ask people what they expect to find when they return. If the bookmark suggests that only the page position survives, leave it out.

### Check the implementation

> Use check-that-work to verify that my answers survive a refresh. Review only.

A test that checks for a "Saved" message leaves recovery unverified. A useful check reloads the page and compares the answers with the saved values.

### Review the instructions

> Use prep-that-doc to review our recovery guide. It says to close the form, then check whether the last change synced.

The warning comes too late. The reader needs a way to check for unsaved work while the form is still open.

### Prepare a presentation

> Use prep-that-deck to brief the product team. Six of eight participants saw "Saved". We never asked them to reopen the draft.

"Six people saw confirmation" is supported. "Six people recovered their work" would need a different test. Put that gap on the evidence slide and ask the team to test reopening.

## Contributing

[Report an issue](https://github.com/dennexequiel/skills/issues) or read the [contribution guide](CONTRIBUTING.md) to set up the repository, add a skill and run the checks.

## License

The [MIT license](LICENSE) covers the project's own work. Each skill includes a copy. Prep That Deck bundles [fonts](skills/prep-that-deck/assets/fonts/manifest.json) under the SIL Open Font License and [Phosphor icons](skills/prep-that-deck/assets/icons/phosphor/LICENSE.txt) under their own MIT license.
