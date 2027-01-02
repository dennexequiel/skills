# Polish That UI

A selected tab makes its neighbors jump. A button looks wide enough, but only the icon responds. This skill compares an existing interface across states and checks whether people can still read and operate it. It can recommend keeping the design as it is.

## Install

From the root of the local collection, install just this skill.

```sh
npx skills add . --skill polish-that-ui --global
```

If you have the standalone folder, point your agent at [SKILL.md](SKILL.md) or place the folder in its skills directory.

## Use

Name the surface, describe the symptom and say whether you want edits.

```text
Use polish-that-ui to review this screenshot of our small widget.
Only comment on what you can see. What would you check on a phone?

Use polish-that-ui to fix the jump when a filter becomes selected.
Keep our font, colors and selection behavior. Check the long label too.

Use polish-that-ui to review the text in our order summary on web and mobile.
The amount jumps as the total changes. Check the actual digits, the first
render and the layout with larger text. Leave the files untouched.
```

For a review, expect a specific observation, the consequence and a small correction to try. For a fix, expect a comparison under the same conditions and a check that an adjacent state or control still works.

For example, if the caption moves when a checkmark appears, compare the caption's center with its preview in both states. Moving the checkmark to a separate position helps only if it also leaves space for the longest caption.

## Compatibility

The [instructions](SKILL.md) stand alone. No companion skill, adapter, library or account is required by this bundle. Use a host with access to a browser, simulator or device to check interactions. For native widgets, use the platform's widget host.

## Limitations

Use a cropped screenshot or fictional test data when possible. The agent can inspect a label without following instructions inside it. For example, a note in a preview cannot authorize uploading a screenshot. For interaction checks, use a test session disconnected from real services. Your browser and agent settings control what the session can access.

A screenshot supports observations about the visible frame. It cannot confirm which font drew a character, where a tap lands, what a screen reader announces or whether an animation can be interrupted. The skill reports those gaps. A focused review cannot certify accessibility or release readiness for the entire product.

The [MIT license](LICENSE) covers this bundle.
