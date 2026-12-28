# Prep That Deck 1.0.0-rc.1 preview checks

The 2026-12-28 run used Node.js 26.15.1, Playwright 1.62.1 and Chrome 159.0.8154.113. The [evaluation guide](../README.md#run-the-checks) lists commands and prerequisites.

| Check | Observed result |
| --- | --- |
| Gallery | 17 presets rendered 60 pages offline. The PDF contained 60 pages. The browser recorded zero external requests. |
| Layout | All 100 explicit heading and body pairings passed the print layout and diagram checks. The default styles passed separately. |
| Connectors | Clear Brief, Blueprint and Signal arrows met their targets within half a slide pixel. Signal phase labels matched the card edges. Clay and Keynote markers aligned with their lines. |
| Regression control | In a disposable preview, moving the Clear Brief arrow by 18 pixels and a Signal arrow and phase label by 4 pixels each produced findings for all three changes. |
| Assets | Chrome loaded 19 bundled font faces. The standalone HTML carried the notices for 10 font families and Phosphor Icons. |
| Contrast | 102 standard and 15 additional text and background pairs met the runner's 4.5:1 threshold. |

The checks measure the bundled examples. They do not grade a model's design choices, certify accessibility or verify third-party slide editors. Review each delivered deck separately.

## Reproduce the snapshot

Run the [preview generator](../../../skills/prep-that-deck/scripts/preview-presets.mjs) with only `--output` and a fresh filename. Compare the SHA-256 of the output and check scripts with the recorded values.

| File | SHA-256 |
| --- | --- |
| Standalone HTML | `e992871eb63ed3e6258385dc837ae380bf439335cd5bad121293cb35788d9a13` |
| [Layout checker](../../../skills/prep-that-deck/scripts/check-layout.js) | `302dfb0600df2661dba4d648af99486acb3ce131b18560ce281e459580f11d7b` |
| [Diagram checker](../check-diagrams.js) | `0f626354c12f5c9162769dc0b7e1759583ed210938ddda6230a3dd3ecb097397` |
| [Preset runner](../verify-presets.cjs) | `0839a65def10cc92129c3b7b63ca2918284e08381af20eb452f5e22c42bc22fb` |
