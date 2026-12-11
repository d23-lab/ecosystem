# Project format convention (proposal)

Each app owns its schema. A project manifest should contain type, schemaVersion, title and app-specific data. Use integer schema versions; reject unsupported future versions with a helpful message. Do not silently discard unknown data.

Example (illustrative, not yet implemented):

```json
{"type":"d23-atlas","schemaVersion":1,"title":"Example","layers":[],"widgets":[],"layout":{}}
```

For projects with assets, use a ZIP containing project.json and relative asset paths. Validate types, sizes and paths before import; never execute imported content. Document migrations and preserve originals. Explicit export is the durable backup; browser storage is not.
