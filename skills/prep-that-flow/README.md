# Prep That Flow

Use Prep That Flow when people get stuck, repeat work or lose their place in an app or website. It helps you review a single interaction, prototype a sequence of screens or fix an existing user interface (UI) flow. Start with what someone is trying to do and where the task breaks down.

For example, a search returns two jobs called Riverside. A job number beside each title helps a dispatcher choose. The same number in the editor confirms which job is open. When the results change order, the selection stays with that job.

## Install

From the repository root, list the available skills and install this one for the agents you choose.

```sh
npx skills add . --list
npx skills add . --skill prep-that-flow --global
```

To install from a published checkout, use the repository name.

```sh
npx skills add dennexequiel/skills --skill prep-that-flow --global
```

Choose one installation route per host. The collection's Claude Code plugin also includes this skill.

## Use

Include the task, the point of friction and any limits on the work. Name the surface when it matters.

```text
Use prep-that-flow to review our phone check-in.
What could a regular visitor skip? Give advice only.

Use prep-that-flow to prototype saving a report offline.
Let me leave the page, return and see what the server has confirmed.
Use fictional reports and simulate the network.

Use prep-that-flow to fix keyboard focus when an archived record
disappears from the filtered list in our desktop app.
```

A review explains a specific obstacle and how to check the proposed change. A prototype lets you try the task and its return path. An implementation uses the project's own state and navigation. The [skill instructions](SKILL.md) and [platform guidance](references/platforms.md) describe the decision criteria.

## Compatibility

The portable bundle needs no runtime script, package dependency or host adapter. The optional [interface metadata](agents/openai.yaml) provides a starting prompt for hosts that support it. Interaction checks use the preview, browser or device tools available to the host.

## Limitations

- A still image can show visual hierarchy. A working surface is needed to verify input, timing, focus and return behavior.
- A simulated save or browser preview cannot confirm native storage, external delivery or cross-device synchronization.
- Isolated style fixes, animation tuning and backend automation fall outside this workflow.

The [MIT license](LICENSE) covers this bundle.
