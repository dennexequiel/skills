# Make That Tangible

Soft skeuomorphism borrows a familiar object's behavior to help someone predict what a control will do. A tab that stays attached to a section can explain which section is open. A shadow on every row may add nothing. This skill compares one physical cue with a plain version and can recommend leaving the interface alone.

## Install

From the repository root, list the skills and choose this one.

```sh
npx skills add . --list
npx skills add . --skill make-that-tangible --global
```

For the published version, use the repository name.

```sh
npx skills add dennexequiel/skills --skill make-that-tangible --global
```

Choose one installation route per host.

## Use

Invoke the skill explicitly. Include the control, what people misunderstand and how far you want the agent to go.

```text
Use make-that-tangible to review adding an item to a collection.
People worry that the original will disappear. Advice only.

Use make-that-tangible to prototype a folding route map on a phone.
Compare it with a plain expander using the same fictional trip.

Use make-that-tangible to implement a page marker in our reader.
Check what happens after the font size changes and with motion off.
```

A review compares both options at the same scale. A prototype uses simulated data. An implementation connects the chosen treatment to the existing control and checks its behavior. See the [skill instructions](SKILL.md) for the decision criteria.

## Compatibility

The portable skill works independently of any other skill, adapter or runtime script. Hosts that honor the [invocation policy](agents/openai.yaml) require explicit selection, such as `$make-that-tangible`. Other hosts use their own routing rules. A browser, preview or device is useful for checking a working interface.

## Limitations

- General flow reviews, color changes, raised surface styling and animation tuning fall outside this skill.
- A static comparison can suggest a clearer design. Verifying how people interpret it takes observation.
- A prototype cannot verify real persistence, remote decisions or device behavior.

The [MIT license](LICENSE) covers this bundle.
