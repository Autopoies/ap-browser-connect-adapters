# Google Slides adapter (`google-slides`)

Full-functionality reader, author, layout editor, and presentation manager for
Google Slides **presentations** in the user's logged-in Chrome (43 commands).
Type-locked: every command starts with `lib.js`, which throws unless the target
is `docs.google.com/presentation/d/<id>`. Docs, Sheets, Forms, and Drawings URLs,
tabs, and IDs are rejected (`TYPE_MISMATCH` / `EXPORT_FAILED`); `--type` accepts
only `presentation` (`UNSUPPORTED_TYPE` otherwise). Every result carries
`doc_type: "presentation"`.

## Commands

### 1. Read, render & inspection (9)

| Command | Kind | What it does |
| --- | --- | --- |
| `status` | read | title, slide count, current slide index/id, dimensions, editability, save state (`save_state`: saved/saving/unsaved/unknown), comment count |
| `read` | read | Markdown (default), `--as text`, or `--as blocks` (structured JSON with shape geometry and notes); `--slide <n\|n-m\|last\|id>`, `--include_notes true\|false` |
| `outline` | read | slide list with 1-based index, `slide_id`, title, element count, notes preview, and `#slide=id.<id>` deep links |
| `elements` | read (live) | list live shapes, placeholders, tables, and images on `--slide` with `element_id`, semantic `slot` (`title`, `subtitle`, `body`, `image`, `table`), text, screen `rect`, and slide-relative inch coordinates (`x_in`, `y_in`, `w_in`, `h_in`) |
| `cells` | read (live) | read a table by `--table <element_id\|"table"\|index>` with `rows`/`cols`, 1-based `row`/`col`/`cell` (A1) addressing, `row_span`/`col_span`, accurate cell `text`, inch geometry, and optional `--range B2:D3` filter |
| `render-slide` | read | render one slide **server-side** to PNG via `/presentation/d/<id>/export/png?pageid=<slide_id>`; returns `slide_index`, `slide_id`, `rev`, `width`, `height`, `bytes`, `mime`, and `png_b64` (base64 PNG) |
| `sync` | read (live) | compare the open tab against the latest server-rendered presentation: slide list order, per-slide element text + tolerant geometry drift, `save_state`, `stale` / `stale_slides`, `recommended_action`; optional `--reload true` reloads only when `save_state` is `saved` (otherwise fails `UNSAVED_EDITS`), `--all true` scans every slide |
| `comments` | read (live) | list open (or `--include_resolved true`) comment threads across all slides via the live comment stream |
| `find <text>` | read (live) | exact, case-sensitive match count across the live presentation (`--regex true` supported) |

### 2. Text editing, formatting & comments (6)

| Command | Kind | What it does |
| --- | --- | --- |
| `batch-update --items <json>` | write | apply up to 10 set-text edits across slides in one call (`[{"slide":1,"target":"title","text":"...","html":false}, ...]`); returns per-item `ok` / `failed` / `unverified` / `not_executed` results, one final `htmlpresent` verification pass, and `succeeded`/`failed`/`unverified`/`not_executed` counts |
| `replace <find> --with <text>` | write | replace a unique match; `--all true` for every match; `--delete true` to remove; `--regex true` for regex (`\n`, `\t`, `\s+`) |
| `insert <text> --after <anchor>` | write | insert single-line text at the exact character right after a unique anchor anywhere in the deck (preserves surrounding text) |
| `append <text>` | write | append plain text or rich HTML (`--html true`, `--inline true`) to the end of a slide shape (`--slide`, `--target body\|title\|0\|<id>`) |
| `format <on> ...` | write | format the text shape containing a unique anchor: `--font`, `--size`, `--bold/--italic/--underline true\|false`, `--text_color`, `--highlight`, `--align left\|center\|right\|justify`, `--valign top\|middle\|bottom`, `--list bullet\|numbered\|none`, `--line_spacing single\|1.15\|1.5\|double`, `--clear true` |
| `comment <text> --on <anchor>` | write | add a comment anchored on the shape containing unique text anywhere in the presentation |

### 3. Content creation — text, images, shapes, tables, links, notes (9)

| Command | Kind | What it does |
| --- | --- | --- |
| `set-text <text>` | write | write or replace text (plain or `--html true`) in a slide placeholder or shape (`--slide`, `--target title\|subtitle\|body\|body2\|0\|1\|<element_id>`) |
| `textbox <text>` | write | create a new text box on `--slide` and populate with plain text or rich HTML (`--html true`) |
| `image <url>` | write | insert an image from a public HTTP(S) URL (`Insert -> Image -> By URL`); verifies it is not a broken `warning.png` placeholder and returns its `element_id` and coordinates |
| `upload-image <b64>` | write | insert a local image from base64 bytes (`--name`, `--mime` for PNG/JPEG/WEBP/GIF) via native `File` paste with no OS file dialog; returns `element_id` and coordinates |
| `shape <kind>` | write | insert a native shape, arrow, or callout (`rectangle`, `rounded-rectangle`, `oval`, `triangle`, `diamond`, `star`, `arrow-right`, `callout-rounded`, …) with optional `--text`; returns `element_id` and coordinates |
| `table <data>` | write | insert a native Google Slides table on `--slide` from HTML `<table>...</table>`, JSON 2D array, or pipe/tab-delimited rows (`--no_header true`) |
| `set-cell` | write | set one table cell's text (plain or `--html true`, newlines become paragraphs in the cell) by `--table <id>` + `--row`/`--col` (1-based) or `--cell B2`; verifies the rendered cell and preserves the cell's styling |
| `link <url> --target <el>` | write | attach a hyperlink URL to a slide element (shape, text box, or image) via `#insertLinkButton` |
| `notes` | read/write | read (no flags), replace (`--set <text>`), append (`--append <text>`), or clear (`--clear true`) speaker notes on `--slide` |

### 4. Visual layout, positioning, styling & element lifecycle (5)

| Command | Kind | What it does |
| --- | --- | --- |
| `transform <target> ...` | write | exact positioning (`--x`, `--y` in inches from Top-left), resizing (`--width`, `--height`, `--scale_x`, `--scale_y`, `--lock_aspect`), rotation (`--rotate <deg>`), flip (`--flip horizontal\|vertical`), and image opacity (`--opacity 0..100`) via Format options |
| `arrange <target> ...` | write | Z-order (`--order front\|forward\|backward\|back`), page centering (`--center horizontal\|vertical`), and 90° rotate/flip (`--rotate cw90\|ccw90\|flip-h\|flip-v`) via Arrange menu |
| `style-element <target> ...` | write | shape/textbox/image styling: `--fill <#RRGGBB\|transparent>`, `--border_color <#RRGGBB\|transparent>`, `--border_weight 1\|2\|3\|4\|8\|12\|16\|24`, `--border_dash solid\|dot\|dash\|dash-dot\|long-dash\|long-dash-dot` |
| `duplicate-element <target>` | write | duplicate a specific element (`Edit -> Duplicate`); returns the new `element_id` and coordinates |
| `delete-element <target>` | write | delete a specific shape, text box, image, or table (`Edit -> Delete`) |

### 5. Slide management, themes, transitions & history (14)

| Command | Kind | What it does |
| --- | --- | --- |
| `title <text>` | write | rename the presentation title |
| `goto <slide>` | nav | jump the live editor to a slide by 1-based index, `last`, or `slide_id` |
| `add-slide` | write | insert a new slide (optional `--after <n\|last\|id>`, `--layout <name>`) |
| `import-slides <file>` | write | import slides from a local PowerPoint file (`--file <path>`, `.pptx`/`.ppt`) via File → Import slides: choose `--pages "1,3-5"` (default all), insert `--after <n\|last\|id>` (default current slide), `--keep_theme false` to drop the source theme; returns new `imported_slides` (`slide_index`, `slide_id`, `title`). Requires CLI+extension 0.3.0 (`upload` step); Google copies the source file into My Drive as part of its Upload flow |
| `duplicate-slide` | write | duplicate the current or specified `--slide` |
| `delete-slide` | write | delete the current or specified `--slide` |
| `move-slide <to>` | write | reorder `--slide` with `<to>` = `up`, `down`, `start`, or `end` |
| `skip-slide` | write | skip (`--skip true`, default) or unskip (`--skip false`) `--slide` (idempotent) |
| `layout <name>` | write | apply one of the 11 standard layouts (`title`, `section`, `title-body`, `two-columns`, `title-only`, `one-column`, `main-point`, `section-description`, `caption`, `big-number`, `blank`) |
| `background <color>` | write | set slide background color (`#RRGGBB` snapped to nearest palette swatch, or `reset`; `--apply_all true` for Add to theme) |
| `theme <name>` | write | apply a built-in Google Slides theme (e.g. `"Simple Dark"`, `"Swiss"`, `"Momentum"`), or pass `list` to list all available themes |
| `transition <effect>` | write | set slide transition (`none`, `dissolve`, `fade`, `slide-right`, `slide-left`, `flip`, `cube`, `gallery`; optional `--apply_all true`) |
| `undo` | write | undo the most recent edit (`#undoButton`) |
| `redo` | write | redo the most recently undone edit (`#redoButton`) |

All commands accept `--doc <url|id>` (default: the operated tab's presentation) and `--type presentation`.
Do not confuse `--slide` (presentation slide selector) with the CLI's global `--tab` (browser tab ID), or `--as` with the CLI's global `--format`.

**Use flags for everything except the first argument.** Each command declares at most one `required` arg because the CLI maps positionals onto required args in no fixed order.

## Write contract

- **Direct edits**: unlike Google Docs, Google Slides has no Suggesting mode — writes apply directly to the presentation. Use `undo` / `redo` to revert visual edits.
- **Coordinates (`transform` / `elements`)**: standard 16:9 widescreen slides are `10.0` in wide × `5.625` in tall, measured from Top-left `(0, 0)`. `elements`, `image`, `upload-image`, `shape`, and `duplicate-element` all return `element_id` plus `x_in`, `y_in`, `w_in`, `h_in` so you can immediately pass them to `transform`, `arrange`, or `style-element`.
- **Overlapping elements**: selection prefers a native click on a hit-testable node, and falls back to synthetic mouse events dispatched on the element's own SVG node when its center is covered — so `transform`/`style-element`/`delete-element`/`set-text` work on occluded shapes, text boxes, placeholders, and images (`selectSynthetic` in `lib.js`).
- **Multi-edit batching**: `batch-update --items '<json>'` accepts up to 10 set-text edits (`slide`, `target`, `text`, optional `html`) in one call, validates each item independently, reports per-item `ok` / `failed` / `unverified` / `not_executed` plus `succeeded`/`failed` counts, and runs one final `htmlpresent` verification pass. Per-item failure does not stop later edits; `set-text` on a single shape takes ~8 s, while a 3-edit batch takes ~6–7 s total.
- **Table cells**: live table geometry comes from the transparent per-cell hit paths (`pointer-events="visiblePainted"`, `fill-opacity="0"`); cell text is read from the server `htmlpresent` rows (live SVG text mangles word spacing). `set-cell` clicks the cell path, selects the cell text with Edit ▸ Select all, pastes plain/HTML text, and verifies the rendered cell.
- **Anchors are exact text**: case-sensitive, single line by default, and must match exactly once across the deck (`AMBIGUOUS` reports the count, `NOT_FOUND` otherwise).
- **Verified, fail-closed**: dialog fields, match counts, focus, broken image placeholders (`warning.png`), and slide state are checked before/after mutations. Every write reports `status`, `verified`, `saved`, and `hint`.
- **Live commands need the presentation open in the operated tab.** A tab showing a *different* presentation is never navigated (`DOC_MISMATCH`); a non-presentation Docs/Slides page (what an auto-opened tab lands on) is navigated to `--doc`. Prefer opening the presentation once and passing `--tab <id>`; writes set `keep_tab: true`.
- Works in background (`--silent`) tabs.

### Visual composition workflow

```bash
# 1. Add slide & title
ap-browser google-slides add-slide --layout title-only --tab $TAB
ap-browser google-slides set-text "Q4 Architecture" --target title --tab $TAB
# 2. Insert image (by URL or local base64) and place precisely
ap-browser google-slides image "https://example.com/diagram.png" --tab $TAB
ap-browser google-slides transform image --x 5.5 --y 1.3 --width 4.0 --tab $TAB
# 3. Insert styled callout shape and link it
ap-browser google-slides shape rounded-rectangle --text "Core API" --tab $TAB
ap-browser google-slides transform last --x 0.6 --y 1.5 --width 4.2 --height 1.2 --tab $TAB
ap-browser google-slides style-element last --fill "#e8f0fe" --border_color "#1a73e8" --border_weight 2 --tab $TAB
ap-browser google-slides link "https://example.com/docs" --target last --tab $TAB
# 4. Always inspect rendered output visually
ap-browser screenshot --tab $TAB --out /tmp/slide.png
```

## How it works (selectors and pitfalls)

**Read path** — same-origin `GET /presentation/d/<id>/htmlpresent?_=<ts>`.
- Trusted Types blocks `DOMParser`; `XMLHttpRequest` with `responseType = "document"` parses the response cleanly without cross-origin redirects.
- Each `.slide` contains `<section class="slide-content">` (with `pageid=<id>`, `rev=<n>`, `width`/`height` in its inline `style`), `.shape` divs with exact geometry and inline styles, native `<table class="table">` elements, and `<aside class="slide-notes">` speaker notes.
- Inline styles on `<p>`/`<li>` are inherited and overridden by child `<span>` elements; embedded `<style>` nodes inside `<ul>`/`<ol>` are skipped.

**Live editor & write path** — Slides renders the slide and filmstrip as SVG, while sharing Google Docs's Closure menu/dialog/text-input layer plus GM3 sidebars.
- **Filmstrip DOM order is creation order, not slide order.** `.punch-filmstrip-thumbnail` elements must be sorted by `.punch-filmstrip-thumbnail-pagenumber` (and `/htmlpresent` always returns true 1..N order).
- **Slide navigation**: `location.hash = "#slide=id." + slideId` switches both canvas and active slide without reloading, even in large virtualized decks.
- **SVG hit-test safety**: `ap-browser`'s native click falls back to `el.click()` if the center point is occluded, which throws on SVG elements (`SVGGElement` has no `.click()`). `clickableTarget(el)` verifies `elementFromPoint` and searches non-occluded child nodes (`g, path, rect, text, image`).
- **Text-edit vs object selection**: clicking a non-empty text shape enters text-caret mode (disabling `Edit -> Duplicate` / `Edit -> Delete`), whereas `Escape` exits to object selection; clicking images/tables/empty shapes selects them as objects directly. `set-text`/`append` press `Enter` before `Select all` to guarantee text-edit mode; `delete-element`/`duplicate-element` use `Escape` + `object-reselect.js` to guarantee object selection for every element kind.
- **Images**: `Insert -> Image -> By URL` (`.google-url-picker .picker-urlview-inner-input`) specifically listens for a `paste` ClipboardEvent to validate the URL and enable `.picker-urlview-insertbutton`; local files (`upload-image`) paste a native `File` object into `iframe.docs-texteventtarget-iframe` via `ClipboardEvent('paste')`. `image-verify.js` fails closed if Google renders `//ssl.gstatic.com/docs/common/warning.png`.
- **Format options (`transform`)**: `.appsElementsCollapsibleListItem` holds fixed positional sections (`[3]` Size & rotation: Width, Height, Scale X, Scale Y, Angle + Lock aspect ratio + Flip H/V; `[4]` Position: X, Y; `[7]` Adjustments: Opacity/Brightness/Contrast). Size & rotation are applied before Position so final Top-left `(x, y)` is exact even when rotated.
- **Find & Replace**: `.appsDocsUiWizFindandreplacedialogContainer` (the visible instance is selected; hidden containers are ignored), except typing into Find leaves counter at `"0 of N"` until `Next` (`buttons[3]`) is clicked. Closing Find & Replace selects the whole text shape containing the match. Aborts (`NOT_FOUND`, `AMBIGUOUS`, …) are **soft**: the failure is recorded, the dialog input is focused, the remaining steps no-op, a native Escape closes the dialog, and `result.js` re-throws the original error — so a failed search never leaves the dialog stuck or makes the next command see `UI_CHANGED / Find and replace dialog did not open`. Find-based commands also focus any visible dialog and press Escape before `begin.js` (which guards with `BUSY_UI` if a dialog is still open).
- **Format options (`transform`)**: expanding a collapsible section waits (polling, up to 4 s) for its numeric inputs to become visible and re-queries the section list, because hidden/silent tabs pause rAF animations; a fixed sleep raced with the expand click and caused `UI_CHANGED / expected Format options numeric input is not visible`. `setNumber` reports which field was missing.
- **Server render**: `render-slide` fetches `/presentation/d/<id>/export/png?pageid=<slide_id>` via same-origin XHR (`responseType="arraybuffer"` follows the redirect to `googleusercontent.com`), validates the PNG signature, reads IHDR width/height, and returns base64; the trailing `rev` is the `htmlpresent` revision at render time.
- **Sync**: `sync` compares the filmstrip slide list with the server slide list, then matches server elements to live elements by tolerant geometry (0.22 in tolerance; ~0.1 in noise from live-vs-server rounding) and text similarity; this avoids false alarms from the extra server-side blocks. It exposes `save_state` (`saved`/`saving`/`unsaved`/`unknown`; an empty save badge is `unknown`, not proof of saved) and `--reload true` refuses with `UNSAVED_EDITS` unless `save_state` is exactly `saved`.
- **Language-agnostic selectors**: toolbar IDs, `#punch-slide-menu` and `#sketchy-arrange-menu` icon classes (`.docs-icon-editors-ia-*`), alignment icons (`.docs-icon-align-*-20`, `.docs-icon-valign-*-20`), menu accelerators (`+H`, `A`, `D`, `+M`), and positional indices for layout palette (0..10), Move slide (0..3), Arrange submenus, Border weight (0..7), Border dash (0..5), Transition dropdown (0..7), and Format options sections.
- **Import slides**: File → Import slides opens the Google Picker in a same-origin `docs.google.com/picker/v2/home` iframe. Clicking its `Upload` tab exposes a hidden `input[type=file][accept=".pptx,.ppt"]`; the adapter's `upload` step calls the extension's `DOM.setFileInputFiles` directly on that input (page-JS `DataTransfer + change` does **not** trigger the picker upload — CDP does). After upload, Slides opens a GM3 preview dialog: per-slide `[role=checkbox][aria-label="Slide N"]` toggles, selection counter, `Keep original theme` checkbox, and the `Import slides` submit button. Slides inserts the imported slides after the currently selected slide, so the adapter navigates to `--after` first. The source file is copied to My Drive by Google's Picker flow; delete it there if not wanted.
- **Long-running follow-ups**: `import-slides` is implemented and requires the CLI+extension 0.3.0 `upload` step (`DOM.setFileInputFiles`, optional file-chooser interception); `drag` is available as a native mouse-drag step (selectors or `{x, y}`, optional same-origin iframe) for upcoming connector/declarative-build work. Remaining: declarative JSON build of native slides/shapes/connectors.

Verified on macOS Chrome, English UI. Windows/Linux accelerators (`Ctrl+…`) are matched by the same patterns.
