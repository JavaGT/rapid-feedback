# Pattern contracts

One owner per pattern. When behavior changes, update the owning section in
the same commit. Test names (`check(...)` strings) are the executable spec;
this file is the readable one. If this file and the code disagree, the code
and tests win — and the disagreement is a bug to file, not to work around.

## Placement (`placePopover` / `resolvePopoverPos`, `POPOVER_INSETS`)

- Branch order at choice time (open/zoom/reset): below → above → right →
  left → overlap-clamped. Below/above/right/left each require a full fit;
  overlap clamps to the 8px pad (`POPOVER_INSETS` is the single edge policy).
- The chosen side is **sticky for the whole edit**: anchor-follow passes
  reuse it clamped to the viewport; only open, zoom retarget, and
  Alt+Shift+R re-choose. Sticky clamping can cover the target on extreme
  resize/reflow — accepted tradeoff against mid-edit teleporting.
- Height changes re-place on the same side (ResizeObserver on the popover +
  height in the anchor key), so growth never spills off-screen.
- A dragged offset overrides placement entirely, clamped per axis; it
  persists per origin across popovers until Cancel/Escape or Alt+Shift+R.
- Pinned by: `test/run10.js` (five-branch matrix), `test/run19.js`
  (height growth, side stickiness).

## Focus parking & Tab containment

- Primary focus returns: popover close → pre-open element (deep-resolved
  through shadow roots via `returnFocusTarget`); panel-origin popovers →
  the panel control; panel close → its opener (FAB button resolved deeply,
  revealed first if concealed). No predecessor → the FAB (revealed first).
- A removed/disconnected return target falls to the next successor in the
  chain — never silently to `<body>` while a surface is open or just closed.
- Tab cycles inside popover and panel (wrap at both ends, `containTab`),
  except during pick mode, where containment stands down so Tab can reach
  page targets. This is **containment, not modality**: both surfaces are
  deliberately pointer-non-modal and neither claims `aria-modal`.
- Every internal `focus()` uses `{preventScroll: true}`.
- State announcements (`announceState`, #81): one persistent polite live
  region (`data-rf-live` host, recreated lazily if wiped) speaks transitions
  focus movement does not: fresh-popover target (`Annotating …`), zoom/
  promote/primary-removal retargeting (`Now targeting …`, via `setPrimary`),
  non-primary member removal counts, missing-members-on-reopen
  (`N of M elements still found`), and pick cancellation. It never moves
  focus, never intercepts keys, and does not duplicate toasts (save
  outcomes, pick-add and destination-set confirmations remain visual
  toasts with their own `role=status`/`alert`). The pick banner keeps its
  own `role=status` entry announcement.
- Pinned by: `test/run19.js`, `test/run20.js`, `test/run21.js`,
  `test/run25.js`, `test/run30.js`, `test/run33.js`, `test/run41.js`
  (live-region announcements).

## Host-modal event absorption (eat-and-replay)

- An event that begins inside RF chrome — or a focus/pointer leave-out
  shape landing in chrome (`relatedTarget` in chrome) — is stopped at
  window capture with `stopImmediatePropagation` before any page listener
  (capture or bubble, any node) can run, and a confined clone
  (`composed: false`) is replayed on the real inner target so RF's own
  in-shadow handlers fire exactly once. The host page hears nothing: no
  surface detection, target/path, or coordinate presentation is needed.
- Inner-target recovery (closed roots expose only the host at window
  level): `composedPath()[0]` when it is an inner chrome node, else the
  retained root's hit test (`elementsFromPoint`), `activeElement`, or the
  last focused/hovered inner element stashes (`chromeRoots`,
  `lastFocusedInner`, `lastPointerInner`).
- Window-level RF consumers of chrome-origin events are forwarded the
  original by hand (stopImmediatePropagation would starve them): popover
  drag (`drag.move/up/cancel`), the Escape ladder (`feedbackKeydown`),
  chord key-up (`feedbackKeyup`), chord focus-loss resets, anchor wake.
  Everything else on window already bails on chrome events.
- Originals are stopped, not prevented, so defaults (typing, focus) apply;
  a veto from the ladder or the clone (Tab containment, save keys, Escape)
  is mirrored onto the original. A ladder-killed key event withholds the
  clone, matching the old starved-handler flow.
- Fallback only: when the inner target is unrecoverable or clone
  construction fails, the event descends under the v5.35 presentation
  (fake path/target/coords — `presentAsInsideHost`), restored inside the
  shadow root. `input`/`beforeinput`/`change` are never eaten (a pre-
  default clone would read a stale value) and rely on host bubble
  absorption; `scroll` is never eaten.
- Keyboard on the FAB button passes through when the ladder did not act
  (page-level parking, e.g. genuine Escape to a host dialog).
- Residuals: window listeners registered before document-start injection;
  native `[popover=auto]` UA light-dismiss (not cancelable); under a
  native `showModal()` dialog Chrome hit-testing puts the backdrop above
  the top-layer panel host, so presses there never reach chrome (the
  `dialog[closedby=any]` cancel guard covers presses that do land).
- Pinned by: `test/run15.js` H–K, `test/run12.js` (Escape eaten).

## Mobile / touch (coarse-pointer gated)

- Every mobile behaviour below is gated on `matchMedia('(pointer: coarse)')`
  (`isCoarsePointer()`); fine-pointer contracts above are unchanged. A
  concealed FAB has no touch reveal path, so on coarse pointers it starts
  revealed and `scheduleConcealFab` reschedules instead of concealing until
  the first annotation on the origin; a one-time hint toast
  (`rf_coarse_hint_v1`) advertises tap-to-aim and long-press.
- Placement authority is `viewportBox()`: `visualViewport` only at
  `scale ≈ 1` (the keyboard case), else the layout viewport (pinch).
  Popover/panel/drag clamps and the anchor key use it; the panel height
  tracks it via `--rf-vh`. On coarse pointers the popover is capped at
  `60dvh` so below/above branches win instead of covering the target.
- No textarea (or panel-close) autofocus on coarse pointers — the keyboard
  opens only when the user taps a field, so target verification happens
  first. Focus parking on close is unchanged. The primary outline stays on
  for the whole edit so that verification does not depend on hover.
- Long-press semantics are pinned (550ms / 12px / second-finger cancel,
  synthetic-click suppression) and stand down during pick/chord. Mid-hold
  at 250ms the would-be target previews (`showOutline`, Android vibrate);
  `contextmenu` is eaten while a hold is pending, and a successful hold
  clears the native selection. `touch-action:manipulation` on chrome
  hosts stops double-tap zoom over our own surfaces.
- Picking on coarse is two-tap: first tap previews, second tap on the same
  element commits (banner tap still cancels). The `annotate` pick kind is
  the touch-first entry from the panel empty state's Add-feedback button;
  cancelling it reopens the panel. A dirty draft's Cancel button is
  two-tap-to-discard on coarse (armed pattern); the Escape ladder is
  unchanged. Coarse targets are 36–44px and panel header/footer carry
  safe-area padding.
- Deferred (need on-device validation): bottom-sheet popover layout
  (the 60dvh cap was chosen over forking placement), Android Back-button
  dismissal (history-sentinel interacts with the route guard), and
  bottom-sheet/aim-mode promotion over long-press as the primary gesture.
- Pinned by: `test/run38.js`, `test/run34.js`, `test/run14.js`, `test/run44.js`.

## Target outline

- The same `.rf-outline` ring is the hover/pick/long-press preview and the
  editor's primary-target marker. While the popover is open, `syncSelection`
  keeps `editorOutlineTarget` on the zoom target and `showEditorOutline`
  draws it, using the steady `editing` variant (previews pulse; a marker that
  stays up while someone types does not). Non-primary members keep numbered
  markers.
- Geometry: the 2px ring sits just outside all four edges. A side whose
  target edge is inside the viewport never leaves it, so full-width targets
  keep a visible ring; an edge scrolled past stays off screen.
- Layering: the overlay is created before the popover so the editor paints
  above its own ring and markers, including after a forced top-layer raise
  (unless the editor holds focus, since re-showing it would blur).
- Hover, pick, member-row preview, and long-press may temporarily retarget
  the ring. Chord release, mouseleave/focusout, cancelled long-press, and
  mousemove without the chord call `restoreEditorOutline`, which redraws
  the primary when the editor is open and otherwise hides the ring.
- `hidePopover` and the lost-target state clear the editor ring. Closing
  the editor therefore removes the outline.
- Pinned by: `test/run44.js` (persist across editor open / mouse leave /
  keyboard / long-press / aim confirm, flush edges, editor above ring),
  `test/run16.js`–`test/run18.js`
  (top-layer and pinch alignment of the same ring).

## Toasts and pick banner

- Both use `CENTERED_CSS`: centred at `left:50%` with `width:max-content`
  capped at the viewport minus 24px; without it shrink-to-fit only gets half
  the viewport.
- Live toasts stack by measured height plus 8px, so a wrapped message is
  never overlapped.
- Pinned by: `test/run44.js`, `test/run14.js`.

## Escape ladder

Order: pick mode → inline panel edit (when the event is in it) → dirty
popover draft (two-stage: park focus on Cancel, second press cancels) →
panel quick draft (two-stage: park on Close) → pristine popover → panel.
Dirty means the user changed comment/category/styles/destination or made a
*membership* change themselves; page-side element removal re-syncs the
selection but never counts as user work, so a pristine lost popover closes
on one Escape. Escape is consumed (`killEvent`) whenever a surface handles
it, so it cannot also dismiss the host page's dialog.
Pinned by: `test/run12.js`, `test/run22.js`, `test/run29.js`.

## Transactional commit (`commit` / `save` / `persist`)

- Every mutation goes through `commit()`: snapshot (per-record shallow
  copies + tombstone set) → mutate → `save()`. On write failure the
  snapshot is restored **with the same object identities** (fields restored
  in place), so live references (open popover's editRef) keep resolving.
- `save(quietFail)`: quota failures roll back and toast generically unless
  quiet; popover Submit passes `quietFail` and composes one
  "Not saved — storage full; export before closing" error.
- Storage-unavailable boots (reads throw) are an honest in-memory session:
  `save()` reports success in-memory with a one-time warning toast; quota
  failures (reads work, writes throw) still roll back.
- Cut All deletes only records whose `ts` still matches the exported
  snapshot (edits made during the clipboard await survive).
- Pinned by: `test/run23.js`, `test/run27.js`, `test/run31.js`.

## Picking contract (`PICK_MODES`)

- Modes: `member` (convert = element itself) and `destination`
  (convert = stored ref). Rejection is via `rejectIf(el, pickMode)`
  returning a toast string or null; hover never rejects differently —
  the outline shows the same target a click would take.
- **Pierce policy (declared):** chord picking always scans past scrim/
  guidance layers; pick modes pierce only when the hit target is itself a
  layer surface. Same verb, deliberately different hit-test.
- Keyboard completion: during pick, Tab reaches page focusables
  (containment stands down), `focusin` previews the outline, Enter confirms
  the focused element through the same reject/convert path (and never
  activates the host control). Non-focusable targets are pointer-only by
  necessity. Banner is focusable; Enter/Space or click cancels; Esc always
  cancels and restores the parked draft.
- Pinned by: `test/run2.js`, `test/run24.js`, `test/run33.js`.

## FAB state machine

- One button, three jobs by state: open panel (✏), close panel (✕, FAB
  concealed instead at ≤444px while panel open), return popover (↺).
  `syncFabPresentation` derives glyph/label/offset from live state;
  `fabRevealed` records the revealed state independently of the
  narrow-panel concealment so resize grow-back restores it. A pending
  session draft (below) reuses the ↺ glyph as "Recover draft" — never a
  fourth job — and only when neither popover nor panel is open.
- Construction is lazy: boot builds no FAB host; `revealFab` constructs it
  on demand via `createFab`, so a page that never reveals the FAB pays no
  shadow host or styles. The popover/panel close fallbacks reveal first,
  which constructs it if this session never did.
- Every reveal path arms the conceal grace (`scheduleConcealFab`); the
  timer re-checks focused/hovered/popover/pick/panel-open/annotations[]/
  draft-pending before concealing, and reschedules while focused or hovered.
- Reveal paths: chord hold, bottom-right corner hover, annotations-present
  at boot, recovered-draft at boot, long-press annotation, close fallbacks
  (panel/popover), resize restore. Concealed means `visibility:hidden` +
  `tabIndex=-1` — never a tab stop, never hit-testable.
- Pinned by: `test/run20.js`, `test/run25.js`, `test/run28.js`, `test/run34.js`,
  `test/run42.js` (draft FAB state).

## Page metadata

- Build/version page metadata comes from `<meta name="...">` tags whose names
  look like version/build/commit/revision/sha/hash/generator. Secret-shaped
  names (token/secret/key/auth/password/session/csrf/jwt/credential/cookie/
  signature) are never collected; values are whitespace-collapsed, bidi-
  stripped, capped (16 entries × 300 chars), and exports still run the secret
  scan. `collectPageMetadata` reads the live head; `sanitizePageMeta` validates
  both live and stored copies.
- `pageVersionInfo` picks one display version, in order: a hex SHA-shaped
  build/commit/sha/hash/revision meta → `commit-<sha>`; a `*version` meta →
  its value; a `*build` meta → its value. `pageMetaExtras` holds the remaining
  entries (`Meta: name=value` in Markdown / `metadata` object in JSON).
- Each annotation stores `pageMeta` + `pageVersion` at capture time
  (`makeAnnotation`), so rows from an earlier build keep their stamp across
  reloads; legacy rows with neither field fall back to the live page metadata
  at export. Markdown prints `Version:`/`Meta:` in the header and repeats
  `Version:` only when an item's version differs from the previous item.
  JSON puts `version`/`metadata` on `session` (live page) and on each item
  (captured), omitting them when the page exposes none.
- Pinned by: `test/run43.js`.

## Data contracts

- Envelope: `{schemaVersion, annotations, deleted[]}` under one localStorage
  key; legacy bare arrays load via deterministic ids (schema treated as 1).
  Tombstones cap at 200. Unknown envelope fields and unknown record fields
  are preserved through saves (`envelopeExtra`, `preserveUnknownFields`;
  `__proto__`/`constructor`/`prototype` never carried, strings bidi-stripped).
  A newer-major `schemaVersion` loads export-only/read-only
  (`schemaReadOnly`): `commit()` refuses before mutating, `save()` never
  overwrites, and the popover says "newer format" instead of "storage full".
  Export/copy still work; a future shape-breaking major still needs a new
  build to be readable at all.
- Stored rows are shape-validated (`sanitizeStoredRow`) on BOTH hydrate and
  reconcile: wrong-typed containers drop to null, scalars coerce
  display-faithfully, non-object rows are skipped; skipped rows preserve
  the raw blob to the `.corrupt` recovery key before any overwrite.
  Validation must never silently rewrite stored originals beyond that.
- URL privacy (`safeUrl`/`sanitizeUrlObject`, one authority): userinfo
  dropped; credential-like params (`token|auth|key|secret|code|session|sig|
  password|passwd|pwd|pass|access|jwt|otp|ticket|credential|bearer`)
  filtered from search and from route-fragment queries; non-route fragments
  dropped; route fragments kept. Applied at capture and on every export
  (JSON `route` included); malformed URLs get the regex scrub fallback.
- Markdown: every page-derived field passes `mdInline`; multi-line fields
  pass `mdBlock` (continuations quoted, first line forge-guarded). Bidi
  embedding/override controls (U+202A–202E, U+2066–2069) are stripped at
  capture and export; ordinary RTL marks are preserved.
- Export secret scan (`scanExportSecrets`/`scanSecretsDeep`, one authority,
  export time only): conservative high-confidence token shapes (PEM private
  keys, bearer tokens, JWTs, GitHub/`sk-` tokens, AWS/slack/google keys) in
  ANY emitted string — comments, element text, titles, attribute values —
  become `[redacted:<type>]`, never rewritten in storage. Markdown adds a
  `Redactions:` count line; JSON adds `redactions {secrets, byType}`. Zero
  hits leave both exports byte-identical to before. URL credentials remain
  `safeUrl`'s job; this scan is free-text only.
- Locator candidates (#81, `selectorCandidates`/`selectorCandidates(el, primary)`):
  ≤6 CSS-only alternatives per ref (testid/id/attr/leaf/chain/positional),
  unique at capture, generated alongside `describeElement` (its contract is
  unchanged), capped per annotation (member refs drop candidates above 10
  members). Validated on hydrate/reconcile (`sanitizeCandidates`, kinds
  allowlisted, value ≤320). Resolution (`refSelectorStatus`/`refCandidates`):
  ok/ambiguous/missing/frame-isolated — a frame path that no longer resolves
  same-origin is isolated, never evaluated against the top document.
  Evaluation is read-only; rebinding is explicit-only: popover missing-member
  rows offer passing candidates into the draft (persisted on Submit), and
  the panel offers a primary repair when reopen would fail but a candidate
  passes the same tag/text sanity as `resolveStoredMember`. Nothing ever
  auto-rebinds. JSON carries `selectorStatus`/`selectorCandidates` (with
  `matchesNow`) per primary/member/destination; MD lists candidates only
  when the primary selector is missing/ambiguous.
- Session draft recovery (`scope_feedback_draft` in `sessionStorage`,
  per-tab scratch — never merged, never the annotation envelope): a dirty
  popover draft (`draftDirty()`) snapshots debounced from `touchDraft` and
  flushed on `pagehide` (`draftPersistHook`, nulled in `hidePopover`);
  validated on load (`validateDraftShape`: v/ts/url/refs/styles caps,
  `pageKey` must match the current page, 24h age cap). Boot never
  auto-opens: the FAB shows Recover-draft state and the panel shows a
  discard bar. Restore re-resolves refs (`resolveStoredMember`); an
  unresolvable primary toasts and opens the panel instead. Cleared on
  Submit/Cut/Cancel and when a fresh popover supersedes it; reverting to
  pristine clears only a snapshot written by the same popover.
  `adjustedStyles` restores as form state — `syncSelection` does not replay
  tweaks onto the page for a recovered draft (`suppressStyleReplay`) — and
  recovery submits as a new annotation (no edit identity is stored).
  Panel quick-draft text is not covered.
- Pinned by: `test/run12.js`, `test/run23.js`, `test/run26.js` (style
  validation), `test/run31.js`, `test/run39.js` (secret scan, schema guard,
  unknown-field preservation), `test/run40.js` (locator candidates/repair),
  `test/run42.js` (session draft recovery).
