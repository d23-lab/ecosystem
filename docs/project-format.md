# Project formats

Each app owns its schema. A project manifest should contain type, schemaVersion, title and app-specific data. Use integer schema versions; reject unsupported future versions with a helpful message. Do not silently discard unknown data.

## Press v1

The portable file is UTF-8 JSON with a `.press.json` extension. Press checks the type, schema version, title, manuscript and layout before replacing a project. See the [runtime validator](../apps/press/src/model.ts). This is an empty publication.

```json
{"type":"d23-press","schemaVersion":1,"title":"Untitled publication","html":"<p></p>","layout":{"size":"A5","font":"Georgia","fontSize":11,"margin":15,"leading":1.5,"columns":1}}
```

The title allows 200 characters. Layout uses A4, A5, A6 or `Mini` (74.25 × 105 mm), a supported font, 8–24 pt type, 5–25 mm margins, 1–2 line spacing and one or two columns. Embedded images use base64 data URLs with optional width, alignment and caption attributes. The JSON limit is 30,000,000 bytes. Keep image originals and prior exports separately.

Optional layout booleans `numbering` (default true) and `headingBreaks` (default false) preserve older projects. Presets store their editable layout values. Output mode, imposed faces and blank padding are transient. Earlier Press versions may reject Mini or ignore the new flags. See the [eight-page example](../examples/press/fold-test.press.json).

IndexedDB database `d23-press` version 1 uses the `session` store. The `last` key holds project JSON, file state and a recovery revision. A separate `version` key avoids reading the entire manuscript during conflict checks. Neither recovery revision nor file state enters an exported file. See [recovery instructions](../apps/press/README.md#start-recover-and-export).

## Future formats

Illustrative Atlas example

```json
{"type":"d23-atlas","schemaVersion":1,"title":"Example","layers":[],"widgets":[],"layout":{}}
```

For projects with assets, use a ZIP containing project.json and relative asset paths. Validate types, sizes and paths before import; never execute imported content. Document migrations and preserve originals. Explicit export is the durable backup; browser storage is not.
