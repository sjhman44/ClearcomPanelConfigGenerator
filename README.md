# Clear-Com EHX Panel Configurator

One page for building key configs for the VPanel (12-channel rack panel), the FSII beltpack (4-channel) and the FSE beltpack (8-channel). All panels are drawn in code, so there are no image files.

## Folder layout

    index.html            the page
    help.html             how-to for crew (linked from the page header)
    css/styles.css        styling
    js/core/              the app itself, loaded in this order:
      state.js            panel definitions, per-panel state, helpers
      draw.js             SVG drawings of the panels
      editor.js           target autocomplete, key editor, bulk fill, page menu
      partylines.js       partyline list, list editor, share link, QR
      export.js           EHX XML, checks before download, download
      import.js           .ccl import and compare
      extras.js           print sheet, config link, templates, undo
      main.js             panel switching and start-up
    js/features/          optional add-ons, each in its own file (csv, dnd, usage, offline, ids, labels, diff, help)
    js/vendor/            QRious (QR codes), bundled so it works offline
    sw.js, manifest.webmanifest, icons/   offline support and app install
    tests/                browser tests and sample .ccl fixtures
    data/targets.json     optional: your own list, loaded for everyone who opens the page

All scripts are plain browser scripts sharing one global scope, so there is no build step. A feature file hooks in by wrapping a core function (for example `drawBP` or `refresh`) rather than editing it.

## Partylines

Click "Choose File" on the page and upload your matrix partyline JSON, in this shape:

    {"targets":[{"value":"CNF.0.3","label":"Audio"}]}

It is saved in your browser only. Or put the same file at `data/targets.json`.

You can also build the list on the page: click "Edit list", then add rows, add a range (for example CNF.0.1 to CNF.0.12), or paste a list. Targets are not limited to partylines: use whatever ID EHX writes, such as GRP.0.1 for a group. "Download JSON" saves the list in the shape above.

With a list loaded, the target fields autocomplete from it (type "Car" to see Car6, Car7 and so on) and only accept entries from it. With no list loaded, any text is accepted. A list from your matrix is recommended, because its IDs are what actually work in the system.

## Run locally

    python3 -m http.server 8000

Then open http://localhost:8000
Opening index.html by double-clicking will not load the partyline files.

## File format

Files follow real EHX exports: `ExportKeySets` > `keysets` > one `keyset` per panel, UTF-16.
Supported panel types: `V1RURotary` (VPanel, 12 channels, pages 0 to 8), `FreeSpeakIIBeltpack` (keys 0 to 4), `FreeSpeakEdgeBeltpack` (keys 0 to 8).
VPanel keys: knob = listen (activation 2), lever = talk (activation 1). Top row listen keys are 0 to 5 and talk keys 6 to 11; bottom row 12 to 17 and 18 to 23.
A blank VPanel has REPLY1 on channel 7 of every page, and a blank FSE has REPLY1 on key 4, as in EHX.

Importing a file and downloading it again without changes gives back the same bytes. A `BinauralEntities` block in an imported file is kept as is.

## Combined export (Advanced)

Advanced > Combined export writes several panels' key sets into one file, one `keyset` per panel.

## Saving and multiple keysets

- Your work (every panel, page and Panel ID) is saved automatically in this browser and restored when you reopen the page. It never leaves your computer. **Reset** clears the current panel.
- If an imported file holds more than one keyset of the same type (for example two FSE beltpacks), a selector next to Panel ID lets you switch between them. Combined export writes all of them.
- Imported key settings (colour override, `dtl`, `tfl` and the other attributes) are kept on every panel type, including the VPanel.

- Changing a target's ID in **Edit list** also moves every key already assigned to it, on all panels.
- On phones and tablets the drawing keeps a usable size and scrolls sideways inside its frame.
- **Add another keyset** creates a second keyset of the same panel type (for example a second FSE beltpack). **Remove this keyset** appears once there are two or more.
- On the VPanel, **Copy this page to…** duplicates the current page, including its page name, onto another page.

## More tools

- **Undo / Redo** (buttons, or Ctrl+Z and Ctrl+Y): up to 100 steps across every panel. Switching panel or page is not a step.
- **VPanel key behaviour:** each channel has a listen-key and talk-key behaviour, using the same settings as the beltpack modes. Imported settings are kept.
- **Fill several keys at once:** assigns the partyline list in order to the channels on the current page (or the keys of a beltpack), starting from any target. **Clear all keys here** empties them.
- **Checks before download:** warns about targets that are not in your list, an empty Panel ID, a panel with no keys, or a Panel ID used twice in a combined file.
- **Print / PDF sheet:** a one-page-per-panel (or per VPanel page) sheet of what each key does. Use the browser's Save as PDF.
- **Copy link to this config:** a link holding every panel and your partyline list. It lives in the URL fragment, so nothing goes to a server.
- **Compare with a file** (Advanced): lists what differs between your current config and a .ccl, without loading it.
- **Templates** (Advanced): save the whole config in this browser and load it later.

## Even more tools

- **Drag and drop:** drop a .ccl or a partyline .json anywhere on the page to load it. Drag one key onto another to swap them; hold Alt (or Ctrl) while dropping to copy instead. Works with touch.
- **Where each target is used:** a searchable table of every panel, page and key each target is on, with unused list entries and targets not in your list marked. Click a location to jump to that key. When a key is selected, other keys on screen with the same target get a dashed outline.
- **Spreadsheet** (Advanced): Export CSV of every panel and keyset, edit it in Excel or Google Sheets, and Import CSV back (matched by Panel ID, one undo step). **Download each keyset separately** saves one .ccl per keyset.
- **Keyboard:** arrow keys move between keys, Delete clears the selected key, Page Up / Page Down change VPanel page, and ? shows the shortcuts.
- **Works offline:** after one visit over https the page keeps working with no connection, and can be installed as an app from the browser menu. Online it always fetches the latest files, so deploying needs no extra step. The QR library is bundled in `js/vendor`.

## Newest tools

- **Panel IDs:** a table of every keyset's Panel ID, editable in place, with a renumber tool (pick a panel type, start ID and step). Duplicate IDs are shown in red.
- **Display label length:** set how many characters each panel type shows (default 10, adjustable because it varies by device and firmware). Long names are flagged in the list editor and the key editor, and **Show labels as the panel will** cuts the drawing's labels to that length.
- **Side by side** (in Compare with a file): draws your current config and the file next to each other with the differing keys outlined, page by page on the VPanel.
- **Help:** link at the top of the page.

## Tests

`npm install`, `npx playwright install chromium`, then `npm test`. It opens the page in headless Chromium, checks that the sample files in `tests/fixtures` re-export byte for byte, and exercises the features above (one file per feature in `tests/`). GitHub Actions runs it on every push (`.github/workflows/test.yml`). The fixtures are real exported configs, so remove them if the repo is public and the partyline names are sensitive.
