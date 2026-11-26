# Advanced Templates

An Obsidian plugin for timestamp IDs, folder templates, a note type menu, and template variables.
This entire thing was vibecoded to address a small problem I had with Obsidian
templating, don't expect this to be supported or updated.

## Features

### Timestamp ID prefix

New notes are named `YYYYMMDDHHmm-title.md`. A note titled "hi" created on 2026-11-25 at 22:31 becomes `202611252231-hi.md`.

- IDs stay unique. If another note already uses an ID, the next free minute is used.
- **Keep the ID when renaming**: renaming `202611252231-Untitled` to `hi` gives `202611252231-hi`.
- The **Add ID to current note** command adds an ID based on the file's creation time.
- Notes in the template folder never get an ID.

### Note types: folders linked to templates

Each note type has a name, a folder, and an optional template. A new note in that folder, or in any of its subfolders, is filled with that template. When folders are nested, the closest one wins. The defaults are **Inbox**, **Input**, and **Output**.

### Create new note command

**Create new note** asks "What kind of note is this?" and lists the note types (plus **Other (default location)**). It then asks for a title and creates the note in the type's folder, with the ID, template, and creation date already filled in. Turn off **Ask for the note type** to skip the menu.

To use it as your new-note shortcut, open **Settings → Hotkeys**, remove Cmd/Ctrl+N from **Create new note** (the core command), and assign it to **Advanced Templates: Create new note**.

### Template variables

| Variable | Output |
| --- | --- |
| `{{title}}` | Title in Title Case, with hyphens turned into spaces: "the-lord-of-the-rings" → "The Lord of the Rings" |
| `{{title:lower}}`, `{{title:upper}}`, `{{title:sentence}}` | Lowercase, uppercase, sentence case (hyphens also turned into spaces) |
| `{{title:raw}}` | Title exactly as typed, hyphens kept |
| `{{date}}`, `{{date:YYYY-MM-DD}}` | Creation date, in the default or a [Moment.js format](https://momentjs.com/docs/#/displaying/format/) |
| `{{date+7d}}`, `{{date-1M:YYYY-MM}}` | Date offset. Units: `y` `Q` `M` `w` `d` `h` `m` `s` |
| `{{time}}`, `{{time:HH:mm:ss}}` | Creation time (offsets work too) |
| `{{id}}` | The note's ID |
| `{{folder}}` | Name of the note's folder |
| `{{type}}` | Name of the note type |
| `{{cursor}}` | Puts the cursor here after the note is created |

Unknown variables are left unchanged. Templates cannot run code.

Example template:

```markdown
---
created: {{date}}
review: {{date+7d}}
type: {{type}}
---
# {{title}}

{{cursor}}
```

### Creation date in frontmatter

With **Add a creation date** on, every new note gets a `created` property, even without a template. A value set by the template is kept. You can change the property name and format.

## How notes created elsewhere are handled

Notes created with the core new-note command, by clicking an unresolved link, or from the file explorer get the ID, folder template, and creation date. Two exceptions:

- Only empty notes are changed. Notes that arrive with content (sync, imports, other plugins) are never renamed or modified.
- `{{title}}` uses the name the note had when it was created, which is usually "Untitled" for the core command. Use **Create new note** to set the title first.

## Development

```bash
npm install
npm run dev     # watch build
npm run build   # type check + production build
npm run lint
```

To install manually, copy `main.js`, `manifest.json`, and `styles.css` to `<Vault>/.obsidian/plugins/advanced-templates/`, then enable the plugin in **Settings → Community plugins**.
