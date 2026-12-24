# Rapid Feedback v5

Userscript for annotating web pages. Hold `Alt+⌘` (Mac) or `Alt+Ctrl` (Windows/Linux) and click any element to annotate it. Exports as compact Markdown or JSON.

## v5 highlights

- **Selector overhaul** — utility-class filtering (Tailwind etc.), high-signal attributes (aria-label, name, href), one bracket pair per attribute, `CSS.escape` for ids/classes, an `:nth-of-type` tie-break for identical siblings, and a shortened chain that is re-verified for uniqueness after truncation
- **Chord-hold target preview** — pulsing blue glow outline shows what you're about to click, and a steady one stays on the primary target for as long as the editor is open (including touch and keyboard entry). Picking includes click-through guidance (such as transcript gutter hints), without changing ordinary page clicks. Nothing auto-opens on load — the panel `?` button carries the gesture reminder; touch users can long-press instead
- **Element zoom** — ▲/▼ for parent/child and ◀/▶ for siblings; the popover header re-renders so you always see what you're about to capture
- **Multi-select** — hold chord, click multiple elements (each marked with a numbered green badge showing its order), release → one popover for the whole set. The selection is an editable list: drop a member, promote one to primary, `⧉ Select similar` to grab the repeated siblings, or `+ Add element` to pick another. Chord-clicking again with the popover open grows the selection rather than starting over, so the draft survives. Markers stay on the page throughout, and a style tweak previews across every selected element
- **Chrome that gets out of the way** — while the chord is held or a pick mode is running, everything the tool renders becomes click-through, so the FAB, panel or popover can never swallow a click meant for the element beneath. Nothing the tool renders can itself be annotated
- **Iframe-aware picking** — same-origin iframe documents are listened to from the top-level tool, with coordinates and frame paths preserved for reopening; cross-origin frames stay isolated and use their own userscript instance
- **Relocation** — "Pick destination" closes the popover and enters a click-to-select mode; your draft is preserved either way
- **Tabbed popover** — Comment tab open by default, Styles behind one click; 2-column grid layout for style controls
- **Live style preview** — edits apply to the page as you type and revert on Cancel/Escape, or stay put when you submit
- **Anchored positioning** — popover moves below → above → right → left to avoid covering its target, and follows it through scrolling, resizing, and target size changes; it keeps its chosen side for the whole edit (live style tweaks that resize the target cannot teleport it across the element) and re-places when its own height changes — Styles tab, Select similar, selection edits — so it never spills off-screen or loses keyboard focus to the page; outlines, markers and the popover stay aligned under Safari pinch zoom, where a fixed-origin probe corrects Safari's visual-viewport/ layout-viewport coordinate gap; Tab cycles inside the editor and panel rather than escaping into the page, Escape acts on the surface you are in (inline edit, then popover, then panel), and a failed save rolls back instead of leaving phantom cards; both surfaces stay pointer-non-modal by design (page clicks and chord-adding work while they are open), so their Tab cycling is containment, not modality — neither claims `aria-modal`
- **Shadow DOM isolation** — FAB, panel, popover, and toast rendered in shadow roots; immune to host page CSS
- **Top-layer isolation** — every piece of chrome is its own top-layer popover, so it paints above native dialogs and ui-sdk popups *without* becoming a fixed-positioned descendant of them; outlines, markers and the feedback window stay at true viewport coordinates even when the annotated element sits in a transformed dialog (Safari included). A chord target inside a top-layer dialog keeps that target even on engines whose `elementsFromPoint` omits top-layer content, and a press in the feedback editor is presented as inside the host surface — a top-layer dialog or a plain modal alike, by composed path and by target — so the page cannot treat it as a click-away, including surfaces that judge the press by geometry (ui-sdk's backdrop rule), where presenting the dialog itself used to read as a backdrop click and dismiss it. Chrome re-raises itself when a page dialog/popover opens after it, and lifts the ring again when the chord target is inside a page menu/popover even where that surface's `toggle` event never reaches the tool, so the blue outline stays visible on modal children and SDK menu items instead of painting behind them
- **Export clarity** — element text first, comment follows, `Tweak:` block for style changes, every selected element listed with its own resolvable selector, a `Page:` line whenever items span URLs, and per-item `id`/`ts`/`url`/`route` in JSON. Credential-like query parameters (`token`, `auth`, `code`, `key`, `session`, `jwt`, `pwd`, …), URL userinfo, and non-route URL fragments are stripped at capture (fresh annotations) and on every export (stored rows are never rewritten on load, but no export re-emits their secrets); page-derived text is whitespace-collapsed so it cannot forge export headings. Shadow-root targets are labelled with their host.
- **Hardened selectors** — attribute values are escaped so quotes/backslashes can't break them; ids/classes are `CSS.escape`d; ties get a positional qualifier and the final chain is re-checked; the `data-testid` / `data-test` / `data-cy` family outranks generic attributes; machine-generated ids (hashes, React uids) are skipped; and Tailwind noise (variant prefixes, arbitrary values, fractions, negatives, Svelte hashes) never reaches a selector
- **Closed shadow roots** — the panel/popover internals are isolated from host-page CSS and DOM; chrome is owned by the instance (page copies of the marker are ignored), self-heals if a host is removed, and follows a target into a top-layer dialog. The page-facing test API is installed only in harness mode. Storage still uses the page origin's `localStorage`, so it is **not** a privacy boundary; a corrupt payload is copied to a `.corrupt` recovery key instead of being silently overwritten, and a bad row is skipped rather than wiping the session
- **Refreshed theme** — green accent, rounded cards, pill category chips, softer shadows
- **Svelte-aware feedback** — leaf-to-root nested component trails in the popover and exports, route-disambiguated refs (`projects/+page.svelte:15`), per-member and destination Source lines, `rapidFeedback.setProjectRoot(path)` from the console for clickable `vscode://file/…:line:col` links, "Select similar" grouped by component file, and an explicit note when a production build hides source mapping
- **Richer context** — curated computed visual styles, accessible descriptions and control states, heading levels, and structured context in JSON for developers diagnosing layout and interaction issues
- **Page build metadata** — build/version `<meta name="...">` tags are captured per annotation and exported (`Version: commit-<sha>` for a SHA-shaped `scope-build-sha` or commit meta, plus other version/build/generator tags; token- and secret-shaped names are ignored). A batch collected across builds lists each item's version so a triager can check whether a fix already landed

## Interactions

| Gesture | Result |
| --- | --- |
| Chord + click | Annotate that element |
| Long-press (touch) | Annotate the element under your finger (with the same overlay-piercing hit-test as chord); dragging cancels so scrolling still works, and the page's synthetic click is suppressed |
| `Alt+Shift+E` | Annotate the currently focused element (keyboard-only path) |
| Chord + several clicks, then release | One annotation over all of them |
| Chord + click, popover already open | Add that element to the current selection |
| `⧉ Select similar` | Add the primary's repeated siblings (capped at 50, one-click undo) |
| `+ Add element`, then click | Add another element to the current selection |
| ✎ in the panel | Reopen the selection on the page it came from; edit the comment in place anywhere else |
| Chord, double-tap | Open/close the panel |
| `Pick destination`, then click | Record where the element should move to. Pick modes are pointer-driven; a keyboard-generated click has no meaningful coordinates |
| `Esc` | Leave the comment box first when the draft holds work — membership and zoom changes count as work too — then close; query-only URL churn keeps the draft, and a dirty draft prompts before tab close. Escape is consumed so it cannot also dismiss the host page's dialog |
| Panel `Cut All` | Click twice to confirm; the selection is wiped only after the export is confirmed on the clipboard. `Cut` behaves the same way for a draft |
| `Alt+Shift+R` | Bring a dragged-offscreen popover back to its target without losing the draft |
| ✎ with popover open | Same as `Alt+Shift+R` — return the popover to its target |
| `⌘/Ctrl + Enter` | Submit from the comment box, or save an in-place panel comment edit |
| Panel `?` | Show a one-line gesture reminder toast (the full list is in the Interactions table above) |
| Panel sort / filter | Reorder cards newest-first or narrow them to one category |

Annotations carry stable ids and timestamps. Two tabs on one origin merge their records on write and on `storage` events (deleted rows stay deleted), so one tab can no longer silently erase another's work. A failed clipboard write never destroys the source, and a failed `localStorage` write never announces "Saved".

The userscript intentionally does not pierce cross-origin iframe contents from the
parent page. Because the script has no `@noframes` directive, Tampermonkey can run a
separate Rapid Feedback instance inside matching cross-origin frames.

## Configuration

From the browser console (a normal install, no harness flag needed):

```js
rapidFeedback.setProjectRoot('/absolute/path/to/repo')
```

This only enables `vscode://file/…:line:col` links in exports; it stores no feedback data. The
`window.__SCOPE_FEEDBACK_API__` object is a **dev/test-only harness affordance**, enabled by
`window.__RF_TEST_MODE__`; it is not a security boundary and is not part of the product API.
Its members are `markdown()` and `json()` (the current exports), `annotations` (the live
rows), `clear()`, `openPanel()`, and `setProjectRoot`.

## Export format

```markdown
# Feedback — Scope
Page: https://example.test/app/projects/example
Env: 1440×900 · Chrome on macOS
Version: commit-2f9c1a4
Meta: generator=Scope Test
Legend: → = destination, Group: = other selected elements, ⚠ = selector matches multiple elements

## 1. [GENERAL] Files
> This is the displayed text on the element
The user's comment goes here — clearly distinguished from the element text above.
Source: src/lib/FilesLink.svelte:42 (nearest ancestor with source)
Component: projects/+page.svelte:15
Open: vscode://file/repo/src/lib/FilesLink.svelte:42:8
A11y: role=link name="Files"
Looks: display=inline-flex; color=rgb(…); padding=8px 12px; border-radius=6px
Where: div.sections > a.section-link[href="/app/projects/.../files"] > div.link-main
Frame: section.shell > dialog[open]
Rect: 434×21
→ Destination: div.other-section > a.other-link
  Text: “Grades”
  Source: src/lib/DetailsPanel.svelte:24
  Component: projects/+page.svelte:15
  Looks: display=inline-flex; color=rgb(…)
Group: 3 elements (this + 2)
  • a#first-link "First"
    Where: div.sections > a#first-link
    Source: src/lib/FilesLink.svelte:42
  • a#second-link "Second"
    Where: div.sections > a#second-link
    Source: src/lib/FilesLink.svelte:48
Tweak (all 3 elements):
  padding: 12px;
  font-size: 14px;
```

## Install

Install from [rapid-feedback.user.js](https://raw.githubusercontent.com/JavaGT/rapid-feedback/main/rapid-feedback.user.js) into Tampermonkey. Tampermonkey tracks that URL for updates.

This repository is the single source of truth. The script was previously distributed from [a gist](https://gist.github.com/JavaGT/6ca097d0ded9b16e69549e0648a50f96), which is frozen at the v5.7 cutover build and only exists so installs predating the move can still find their way here.

## Tests

The dev-only Puppeteer harness runs the userscript against `test/page.html` in headless Chrome:

```sh
npm --prefix test install
npm --prefix test test
```

For a fast catastrophic-breakage check instead of the full gate: `npm --prefix test run test:smoke`.

It uses the installed Chrome by default. Override the browser with `RAPID_FEEDBACK_BROWSER` (`chrome` or `firefox`) or point `RAPID_FEEDBACK_EXECUTABLE` at a specific binary; `RAPID_FEEDBACK_CHROME` still works as a last-resort Chrome alias.

Run the click-through targeting regression in Firefox with `RAPID_FEEDBACK_BROWSER=firefox node test/run9.js`. It defaults to the macOS Firefox application; set `RAPID_FEEDBACK_EXECUTABLE` to override the browser path.
