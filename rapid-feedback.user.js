// ==UserScript==
// @name         Rapid Feedback
// @namespace    javagrant.ac.nz
// @version      5.46
// @note         v5.46: the editor keeps a steady outline on the primary target (touch, keyboard, and after the mouse leaves), so what is being annotated stays visible while the popover is open (#92); the ring hugs all four edges and stays on screen for full-width targets (#93), never paints over the editor, and toasts and the pick banner use the full phone width without overlapping (#94, #95)
// @note         v5.45: page build/version metadata from <meta name="..."> (e.g. Scope's scope-build-sha as commit-<sha>) is captured per annotation and exported in Markdown (Version/Meta lines) and JSON (version/metadata), so a generated report names the build it came from
// @note         v5.44: tidy — one panelCloseBtn() helper for the three header-close focus landings; harness suites share delay/SCRIPT/HOSTS/PANEL/FAB snippets and the storage key from test/common.js instead of re-defining them per file
// @note         v5.43: tidy — the FAB is built lazily on first reveal instead of at boot (close fallbacks reveal on demand, so focus parking is unchanged); Alt+Shift+R/E ignore key-repeat; frame drag/anchor listeners unregister symmetrically; dead HIJACK_TYPES and isSelectorAmbiguous removed
// @note         v5.42: land wave-2026-09-10 remnants — directSvelteFile guards {file}-without-{loc} metadata (select-similar no longer bricks on it); harness isolates suite load failures by name
// @note         v5.41: mobile/touch UX — coarse-pointer first-run FAB + one-time hint, 44px targets and safe-area panel chrome, 60dvh popover cap, visual-viewport placement authority (scale-1 only), no textarea autofocus on touch, long-press hold preview + contextmenu suppression, two-tap pick confirm and dirty-Cancel arm on coarse pointers, and an annotate aim mode from the panel empty state; every change is coarse-gated, desktop contracts untouched
// @note         v5.40: session draft recovery — a dirty popover draft mirrors to sessionStorage (debounced + pagehide flush) and reloads behind the FAB return state, never auto-opened; cleared on Submit/Cut/Cancel (#81)
// @note         v5.39: pick/state aria-live announcements for transitions focus does not speak (fresh-open target, zoom/promote, selection counts, missing-on-reopen, pick cancel) (#81)
// @note         v5.38: bounded locator candidates per target (stored at capture, evaluated at export, repairable from popover/panel — never auto-rebound) (#81)
// @note         v5.37: export-only secret scan (free-text tokens redacted with counts, stored rows untouched) and a storage schemaVersion guard — newer-major data loads read-only/export-only, and unknown envelope/record fields survive saves (#81)
// @note         v5.36: eat events that start inside Rapid Feedback chrome at window capture and replay a confined clone inside the shadow root — the host page hears nothing (no surface guessing, no coordinate or target lies needed), with the v5.35 presentation kept only as a fallback when a clone cannot be built or its inner target cannot be recovered; dialog[closedby=any] cancel is held when the causing press was in our chrome
// @note         v5.35: absorb interactions inside the feedback popup and panel reliably over host modals — runs at document-start so window-capture handlers beat page scripts, covers focusin/focusout/blur focus-outside dismissers, restores native target/composedPath inside closed shadow roots, and stops UI events from bubbling out of chrome hosts
// @note         v5.34: Terra-approved backlog from the 256-audit program (items 1-10, 12, 14-16 as amended; item 11 rejected, 13 deferred): stored rows validated on load and reconcile, export-time credential stripping (userinfo/fragment/extra params, JSON route) with capture-time bidi stripping, markdown fields fully sanitised with first-line forge guards, stable-id panel flush, Cut All version guard, popover-Cut identity guard, authored focus rings in both roots plus forced-colors support, two-tap-armed card delete with the armed style actually shipping to the panel, aria-modal claims removed (pointer-non-modal by design), keyboard pick completion + row previews + arrow-key drag, FAB lifecycle hardening (host-removal rebuild, timer arming, chromeHosts cleanup, safe-area offsets, coarse-pointer 16px fields, long-press reveal), anchor tick exception recovery + target observer + focusin wake, pointercancel drag cleanup, toast severity classification with 6s errors, per-suite harness isolation/timing/smoke tier, pattern owner docs in docs/patterns.md, and page-direction propagation into shadow hosts
// @note         v5.33: rounds A and B of the four-agent UX loop (SubQ, Seaglass and Crux again, full scope each): partial member loss re-syncs live and external loss no longer counts as draft work; storage-unavailable boots run as an honest in-memory session; invalid CSS values are never recorded as tweaks; a quota-failed inline save restores the displayed text; window resize re-syncs the FAB across the narrow breakpoint; a failed Submit shows one composed toast; closing a chord-opened popover with no predecessor lands focus on the FAB
// @note         v5.32: four-agent UX loop (opening run plus SubQ, Seaglass and Crux passes with a SubQ backfill): Tab cycles inside the editor and panel with declared modality and named controls; Escape layers inline edit, then popover, then panel quick draft; failed saves roll back transactionally instead of leaving phantom cards; Styles labels sit with their inputs; the pick banner cancels on click; a revived lost popover describes its surviving element; narrow-screen panel close returns focus to the revealed FAB
// @note         v5.31: the popover no longer jumps or loses focus mid-edit — it re-places when its own height changes (Styles tab, Select similar, member edits) instead of spilling off-screen, keeps its chosen side while live style tweaks resize the target instead of teleporting across it, and keyboard focus survives member/card deletions, panel-origin saves, and the first Escape (focus is parked, never dropped on <body>)
// @note         v5.30: a press in the feedback window is absorbed for plain-div modals too (Scope's intake surface closed when the editor was clicked): the press is presented as inside the host surface — top-layer dialog, plain modal, or role=dialog box — by composed path and by target, on pointer and mouse events alike; genuine clicks away still dismiss
// @note         v5.29: a press in the feedback editor is no longer read as a backdrop press by ui-sdk-style surfaces (Command palette), which used to dismiss them; genuine clicks away still do
// @note         v5.28: no first-run popup — loading a page shows nothing until the chord is held or the panel is opened; the panel's ? button still carries the gesture reminder
// @note         v5.27: pinch-zoom safe outlines, markers and popover — a fixed-at-origin probe measures Safari's visual-viewport gap so BCR-derived overlay coordinates land on their targets instead of drifting
// @note         v5.26: the chord outline re-raises itself when its target is inside a page popover/menu, so the ring stays visible above SDK menus even where the popover's toggle event never reaches the tool (Safari)
// @note         v5.25: chrome re-raises itself when a page top-layer surface opens, so the chord outline stays visible on modal children instead of painting behind the modal
// @note         v5.24: the feedback editor owns interactions over its own surface (a click in it cannot click a host dialog away), and chord targets inside a top-layer modal no longer drift to the page behind it
// @note         v5.23: outline and popover stay viewport-anchored inside top-layer dialogs — our chrome is its own top-layer popover instead of being hosted inside the page's dialog
// @note         v5.22: one persistence/commit authority with honest success toasts, snapshot-based draft guards, token-checked chrome ownership, short-viewport popover, accessible controls and shared export view
// @note         v5.21: hostile-review hardening — durable multi-tab storage, confirmed-copy cuts, honest save failures, resolvable selectors, redacted provenance, dirty-draft guards, hostile-page resilience and agent-readable exports
// @note         v5.20: outline and selection markers follow top-layer dialogs/popups so the blue ring is not painted behind the target (superseded in v5.23 — see the note above)
// @note         v5.19: chord picking includes click-through text and guidance, so transcript gutter hints no longer select the entire editor
// @description  Hold Alt+⌘/Ctrl+click any element to annotate it. Multi-select, relocation, element zoom, Shadow DOM isolation. Exports as markdown/JSON.
// @note         v5.16: same-origin iframe picking, frame-aware coordinates and stored frame paths; cross-origin frames remain isolated behind their own userscript instance
// @note         v5.18: recover an unseen popover with Alt+Shift+R or the feedback button; reset stale dragged positions on demand
// @note         v5.17: richer feedback context — nested Svelte component trails, shadow-safe metadata walks, curated visual context, expanded accessibility details, and destination/member source context
// @note         v5.14: draggable popover (persisted per origin), post-submit "revert tweaks" on saved cards, heuristic overlay piercing, selector-ambiguity warnings in exports, two-step Clear confirm, hashchange routing, raw style-attribute restore points, idle-suspending anchor loop, panel list updates without wiping chrome, storage envelope, self-correcting chord-modifier latch, lost-target popover state, outline/markers moved into a shadow root
// @note         v5.13: Svelte deep support — component name in popover, route-aware refs (+page.svelte), per-member Source lines, rapidFeedback.setProjectRoot() vscode:// links, select-similar by component file, prod-build disclosure, hardened meta access
// @note         v5.12: class filter drops Tailwind variants/arbitrary values/fractions/negatives; pick modes unified behind one driver; chrome hosted on <html> so hydration wipes can't remove it
// @note         v5.11: selectors skip machine-generated ids (hashes, React uids) and read data-test/data-cy; chord-hover preview glows blue; selection markers carry numbered order badges
// @note         v5.10: selectors escape quotes and prefer a stable data-testid; corrupt saved rows no longer wipe the session; UI chrome lives in closed shadow roots; green theme refresh
// @note         v5.9: a concealed floating button no longer intercepts clicks in the corner it sits in
// @note         v5.8: @namespace is now javagrant.ac.nz, no longer tied to the Scope subdomain
// @note         v5.7: canonical home moved from the gist to github.com/JavaGT/rapid-feedback; this build re-points update checks there
// @note         v5.6: chord-clicking with the popover open grows the selection instead of discarding the draft; tool chrome is click-through while the chord is held or a pick mode is running, so it never covers what you meant to click; nothing the tool renders can be annotated; comments stay editable in place from any page
// @note         v5.5: saved selections reopen for full editing with missing-member disclosure, direct-sibling similar selection and undo, primary guidance, distinct duplicate labels, and SPA draft-close handling
// @author       JavaGT
// @match        *://*/*
// @run-at       document-start
// @grant        none
// @homepageURL  https://github.com/JavaGT/rapid-feedback
// @supportURL   https://github.com/JavaGT/rapid-feedback/issues
// @updateURL    https://raw.githubusercontent.com/JavaGT/rapid-feedback/main/rapid-feedback.user.js
// @downloadURL  https://raw.githubusercontent.com/JavaGT/rapid-feedback/main/rapid-feedback.user.js
// ==/UserScript==

(function () {
	'use strict';
	const IS_TOP_FRAME = window.parent === window;
	// A top-level instance can bridge same-origin frames that do not run the
	// userscript themselves. Instances that do run in a frame mark it so the top
	// instance does not install a second set of handlers there.
	if (!IS_TOP_FRAME) {
		let bridged = false;
		try { bridged = !!document.__RF_BRIDGED_BY_TOP__; } catch {}
		if (bridged) return;
		try {
			Object.defineProperty(window, '__SCOPE_FEEDBACK_FRAME_INSTANCE__', { value: true, configurable: false });
		} catch { try { window.__SCOPE_FEEDBACK_FRAME_INSTANCE__ = true; } catch {} }
	}
	// Per-boot token. A re-injection reads the token left by the previous
	// instance; a page that only sets the LOADED flag and a decoy host cannot
	// prove ownership of a host stamped with this token.
	let bootToken = null;
	try {
		const existing = window.__RF_BOOT_TOKEN__;
		if (typeof existing === 'string' && existing) bootToken = existing;
		else {
			bootToken = annotationId();
			Object.defineProperty(window, '__RF_BOOT_TOKEN__', { value: bootToken, configurable: false, writable: false });
		}
	} catch { bootToken = null; }

	// Guard with a dedicated flag so a re-injection during init can't mistake the
	// half-built API object for a finished one. Flags can lie — HMR and hydration
	// wipes can strip our chrome while leaving the flag set — so the flag plus a
	// token-stamped, connected host is required before bailing out.
	if (window.__SCOPE_FEEDBACK_LOADED__) {
		const ours = [...document.querySelectorAll('[data-rf-chrome]')].some((host) =>
			host.isConnected && host.parentElement === document.documentElement && !!bootToken && host.__rfBootToken === bootToken
		);
		if (ours) return;
	}
	window.__SCOPE_FEEDBACK_LOADED__ = true;

	const UA_PLATFORM = navigator.userAgentData?.platform;
	const IS_MAC = UA_PLATFORM
		? UA_PLATFORM === 'macOS'
		: /Mac|iPhone|iPod|iPad/i.test(navigator.platform || '');
	const CHORD_HINT = IS_MAC ? 'Alt+⌘+click' : 'Alt+Ctrl+click';
	// Self-correcting platform detection: UA hints are a guess, so whichever
	// modifier actually arrives with an interaction becomes ground truth from then
	// on — a mis-detected platform fixes itself on first use.
	let chordUsesMeta = IS_MAC;
	function updateChordLatch(e) {
		if (e.metaKey && !e.ctrlKey) chordUsesMeta = true;
		else if (e.ctrlKey && !e.metaKey) chordUsesMeta = false;
	}
	const IS_CHORD = (e) => {
		if (typeof e.altKey !== 'boolean') return false;
		updateChordLatch(e);
		return e.altKey && (chordUsesMeta ? e.metaKey : e.ctrlKey);
	};
	const IS_SAVE_KEY = (e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter';
	// Escape must not destroy an in-progress draft while the user is typing.
	// The popover/panel live in closed shadow roots, so at `document` capture
	// level e.target is the retargeted host — inspect composedPath() instead.
	function eventFromEditable(e) {
		let path = null;
		try { path = typeof e.composedPath === 'function' ? e.composedPath() : null; } catch { path = null; }
		const nodes = Array.isArray(path) && path.length ? path : [e.target];
		for (const n of nodes) {
			if (!n || n.nodeType !== 1) continue;
			const tag = n.tagName;
			if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return n;
			try { if (n.isContentEditable) return n; } catch {}
		}
		return null;
	}

	const CATEGORIES = [
		{ id: 'general', label: 'General' },
		{ id: 'bug', label: 'Bug' },
		{ id: 'feature', label: 'Feature' },
		{ id: 'suggestion', label: 'Suggestion' },
		{ id: 'question', label: 'Question' }
	];
	const CAPTURE_PROPS = [
		'display', 'position', 'flex-direction', 'align-items', 'justify-content',
		'color', 'background', 'background-color', 'font-size', 'font-weight',
		'font-family', 'line-height', 'text-align', 'padding', 'margin', 'gap',
		'width', 'height', 'border', 'border-radius', 'box-shadow', 'overflow',
		'opacity', 'cursor', 'z-index'
	];
	const LOOK_PROPS = [
		'display', 'font-size', 'line-height', 'color', 'background-color',
		'padding', 'margin', 'border', 'border-radius', 'gap'
	];
	const ADJUSTABLE_PROPS = [
		{ key: 'padding', label: 'Padding' },
		{ key: 'margin', label: 'Margin' },
		{ key: 'font-size', label: 'Font size' },
		{ key: 'color', label: 'Color' },
		{ key: 'background-color', label: 'Background' },
		{ key: 'border-radius', label: 'Border radius' },
		{ key: 'width', label: 'Width' },
		{ key: 'height', label: 'Height' },
		{ key: 'gap', label: 'Gap' },
		{ key: 'line-height', label: 'Line height' },
		{ key: 'opacity', label: 'Opacity', isRange: true, min: 0, max: 1, step: 0.05 }
	];
	const STORAGE_KEY = 'scope_feedback_annotations';
	const POPOVER_OFFSET_KEY = 'rf_popover_offset_v1';
	const COARSE_HINT_KEY = 'rf_coarse_hint_v1';
	// The one JS coarse check (CSS media queries already use it for 16px
	// fields). matchMedia, never UA sniffing — iPadOS lies in its UA.
	function isCoarsePointer() {
		try { return !!window.matchMedia?.('(pointer: coarse)').matches; } catch { return false; }
	}
	const DRAG_THRESHOLD_PX = 4;
	const TEXT_MAX = 150;
	const POPOVER_W = 320;
	// One place for the popover's viewport-edge policy: gap to the anchor target
	// and pad to the viewport edges. Shared by placePopover's branches, the drag
	// clamp, and the centered fallback rect.
	const POPOVER_INSETS = { gap: 8, pad: 8 };
	const PANEL_W = 380;
	const SIMILAR_MAX = 50;
	const COMPONENT_MAX = 8;
	const RF_CHROME_ATTR = 'data-rf-chrome';
	const RF_PASSTHROUGH_ATTR = 'data-rf-passthrough';
	// Hosts this instance actually created. A page-injected copy of the marker
	// attribute must not make page regions unannotatable or flip click-through.
	const chromeHosts = new Set();
	// Retained roots by host, so the eat-and-replay handler below can recover the
	// real inner target of an event that began in a closed shadow root: at window
	// capture a closed root's composedPath() names only the host, never the
	// inner node, so the target has to come from hit-testing the root itself.
	const chromeRoots = new WeakMap();
	const lastFocusedInner = new WeakMap();
	const lastPointerInner = new WeakMap();
	const lastDownInner = new WeakMap();
	// Key events already forwarded to the ladder by the eat handler, so the
	// FAB-root pass-through (which lets the event descend) does not run the
	// ladder a second time natively.
	const ladderForwarded = new WeakSet();
	// When the last press that began in our chrome was eaten; a native
	// dialog[closedby=any] light-dismiss triggered by that press fires a
	// cancelable cancel event we can hold (see the cancel guard below).
	let rfLastPressAt = 0;
	// Fallback presentation only (presentAsInsideHost below): when a chrome-origin
	// event cannot be eaten and replayed, it descends presented as coming from
	// inside the host surface — path and e.target alike — so outside-press
	// handlers do not read it as a click-away. Our own handlers recover the real
	// node from composedPath() (eventFromRfChrome / rfComposedTarget below).
	// Events absorbed in bubble phase at our chrome host boundary so no page
	// bubble listener on <html>, document, or window ever sees interactions
	// inside rapid-feedback's UI (even when no host modal is detected, or when
	// a handler checks geometry/keys rather than composedPath/target). This is
	// the belt for events that descend (the presentation fallback below, and
	// the input family, which is never eaten in capture — an input clone
	// dispatched before the browser's default would read a stale value).
	const ABSORB_BUBBLE_TYPES = [
		'pointerdown', 'pointerup', 'pointerover', 'pointerout', 'pointercancel',
		'mousedown', 'mouseup', 'mousemove', 'mouseover', 'mouseout',
		'touchstart', 'touchend', 'touchmove',
		'click', 'dblclick', 'auxclick', 'contextmenu', 'wheel',
		'focusin', 'focusout', 'keydown', 'keyup', 'keypress', 'input', 'change', 'beforeinput',
		'dragstart', 'dragover', 'dragend', 'drop',
	];
	// Events eaten at window capture when they begin in our chrome (or land
	// there from a page element, relatedTarget-wise): the original never
	// reaches any page listener, and a confined clone is replayed on the real
	// inner target below. Deliberately absent: input/beforeinput/change (see
	// above), scroll (the anchor wake listeners need it, and the panel
	// scrolls by default action regardless of propagation), and mousemove
	// (the FAB pointer tracker and chord hover queue are document mousemove
	// consumers that must keep tracking points over chrome; outside-press
	// dismissers act on down/up/click/focusout, not move).
	const EAT_TYPES = [
		'pointerdown', 'pointerup', 'pointermove', 'pointerover', 'pointerout',
		'pointerenter', 'pointerleave', 'pointercancel',
		'mousedown', 'mouseup', 'mouseover', 'mouseout',
		'mouseenter', 'mouseleave',
		'touchstart', 'touchend', 'touchmove', 'touchcancel',
		'click', 'dblclick', 'auxclick', 'contextmenu', 'wheel',
		'focusin', 'focusout', 'blur', 'focus',
		'keydown', 'keyup', 'keypress',
		'dragstart', 'dragenter', 'dragover', 'dragleave', 'dragend', 'drop',
	];
	// Eaten without a replay clone: no in-shadow consumer exists for these;
	// the popover drag consumes pointermove/up/cancel through its window
	// listeners, which the eat handler forwards manually (exactly once).
	const CLONE_SKIP_TYPES = new Set([
		'pointermove', 'mousemove', 'wheel', 'touchmove', 'touchcancel', 'pointercancel',
		'dragstart', 'dragenter', 'dragover', 'dragleave', 'dragend', 'drop',
	]);
	function pageTopLayer() {
		const layers = [...document.querySelectorAll('dialog[open], [popover]:popover-open')]
			.filter(el => !isOwnChrome(el));
		return layers[layers.length - 1] || null;
	}
	// A page's outside-press rule comes in several forms, and the presented
	// press has to satisfy all of them at once:
	//   1. "the composed path never crosses the surface" — needs the surface
	//      (and its ancestors) present in the path;
	//   2. "the press landed on the surface itself, outside its box" — ui-sdk's
	//      `pressedBackdrop` (target === el && point outside el's rect). Our
	//      editor always sits outside a dialog's rect, so presenting the
	//      surface itself as path[0]/target would fire this; present a child
	//      of the surface instead;
	//   3. "the press target is not contained in the surface" — needs
	//      e.target presented as an element inside the surface.
	// Presenting an element inside the surface first, with its full ancestor
	// chain, satisfies (1) and (3) while keeping (2) from mistaking our press
	// for a backdrop click. A real press on the backdrop still resolves to
	// the backdrop itself, so genuine click-aways keep working.
	function pressProxyFor(layer) {
		return [...(layer?.children || [])].find(c => !/^(SCRIPT|STYLE|TEMPLATE)$/.test(c.tagName)) || layer;
	}
	function ancestorChain(el) {
		const chain = [];
		for (let n = el; n && n.nodeType === 1; n = n.parentElement) chain.push(n);
		return chain;
	}
	// Is this element a dismissible surface a press could click away from — a
	// top-layer dialog/popover, a role=dialog box, an overlay shell, or a
	// large fixed/absolute panel (named modal-ish or not)?
	function isPressSurface(el) {
		if (!el || el.nodeType !== 1) return false;
		try {
			if (el.matches('dialog[open], [popover]:popover-open')) return true;
			if (el.getAttribute?.('role') === 'dialog' || el.getAttribute?.('aria-modal') === 'true') return true;
			if (isOverlayShell(el)) return true;
			const cs = getComputedStyle(el);
			if (cs.position !== 'fixed' && cs.position !== 'absolute') return false;
			if (OVERLAY_NAME_RE.test(classNameOf(el)) || OVERLAY_NAME_RE.test(el.id || '')) return true;
			const r = el.getBoundingClientRect();
			const view = el.ownerDocument?.defaultView || window;
			return r.width >= view.innerWidth * 0.4 && r.height >= view.innerHeight * 0.4;
		} catch { return false; }
	}
	function pressTargets() {
		const targets = [];
		if (Array.isArray(styleTargets)) targets.push(...styleTargets);
		try { const t = anchor?.getTarget?.(); if (t) targets.push(t); } catch {}
		return targets.filter(el => el?.nodeType === 1 && el.isConnected && !isRfChrome(el));
	}
	// The surface a press in our chrome should present as inside, as a path
	// prefix (deepest first). Priority: a surface the annotated target lives
	// in (a plain-div modal is found by its ancestors, whatever its class
	// names); then any open top layer; then a visible dialog/modal-ish
	// surface found generically (the FAB/panel case, where nothing is
	// annotated inside the modal). No surface, no presentation: on a plain
	// page our presses stay exactly as they were.
	function pressSurfacePrefix() {
		for (const t of pressTargets()) {
			const chain = ancestorChain(t);
			if (chain.some(isPressSurface)) return isPressSurface(t) ? ancestorChain(pressProxyFor(t)) : chain;
		}
		const layer = pageTopLayer();
		if (layer) return ancestorChain(pressProxyFor(layer));
		let candidates = [];
		try {
			candidates = [...document.querySelectorAll('dialog[open], [popover]:popover-open, [role="dialog"], [aria-modal="true"], [class*="modal" i], [class*="dialog" i], [class*="backdrop" i], [class*="overlay" i], [id*="modal" i], [id*="dialog" i]')];
		} catch { return null; }
		candidates = candidates.filter(el => !isRfChrome(el) && el.isConnected
			&& el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0
			&& isPressSurface(el));
		const surface = candidates[candidates.length - 1];
		return surface ? ancestorChain(pressProxyFor(surface)) : null;
	}
	// The presentation above is now only the fallback. Primary isolation is
	// eat-and-replay: at window capture (registered before page scripts),
	// stop a chrome-origin event outright — stopImmediatePropagation, because
	// stopPropagation alone still lets later listeners on window itself run —
	// then replay a confined clone (composed:false, so it can never cross
	// back out at the shadow root) on the real inner target, letting our own
	// in-shadow handlers fire exactly once. The page hears nothing: no fake
	// target, path, or coordinates for it to see through, and no surface has
	// to be guessed at all. Our few window-level consumers that act on
	// chrome-origin events are forwarded the original by hand in the handler.
	// The original is stopped but not prevented, so browser defaults (text
	// insertion, focus) still apply; where a forwarded handler or the clone
	// vetoes that default (Tab containment, save keys, the Escape ladder),
	// the veto is mirrored onto the original.
	function presentAsInsideHost(e) {
		const presented = pressSurfacePrefix();
		if (!presented?.length) return false;
		const presentedSet = new Set(presented);
		let path = [];
		try { path = e.composedPath(); } catch { path = []; }
		const fakePath = [...presented, ...path.filter(n => !presentedSet.has(n))];
		try {
			Object.defineProperty(e, 'composedPath', { configurable: true, value: () => [...fakePath] });
		} catch { /* a locked-down event can't be annotated; leave it alone */ }
		// Containment-style rules read e.target, which past our shadow is the
		// chrome host — outside every surface. Present the inside element
		// instead; an engine that refuses the shadowed property keeps the
		// path-only presentation above. Focus leaving a host modal into our
		// chrome likewise presents relatedTarget as inside the modal.
		try { Object.defineProperty(e, 'target', { configurable: true, writable: true, value: presented[0] }); } catch { /* keep the real target */ }
		try {
			if (e.relatedTarget && isRfChrome(e.relatedTarget)) {
				Object.defineProperty(e, 'relatedTarget', { configurable: true, writable: true, value: presented[0] });
			}
		} catch { /* keep the real relatedTarget */ }
		// Geometry-only dismissers read clientX/Y; present a point inside the
		// presented element. Deleted inside our shadow root before our own
		// handlers run (see createShadowRoot), so drag/pick see native points.
		try {
			if (typeof e.clientX === 'number' && typeof e.clientY === 'number' && presented[0]?.getBoundingClientRect) {
				const fr = presented[0].getBoundingClientRect();
				const fx = fr.left + fr.width / 2, fy = fr.top + fr.height / 2;
				if (Number.isFinite(fx) && Number.isFinite(fy)) {
					const fake = {
						clientX: fx, clientY: fy, x: fx, y: fy,
						pageX: fx + (window.scrollX || 0), pageY: fy + (window.scrollY || 0),
						screenX: fx + (window.screenX || 0), screenY: fy + (window.screenY || 0),
					};
					for (const [k, v] of Object.entries(fake)) {
						try { Object.defineProperty(e, k, { configurable: true, writable: true, value: v }); } catch {}
					}
				}
			}
		} catch { /* coordinate presentation is best-effort */ }
		return true;
	}
	function rfClone(e, target) {
		// Bubbling stays native except enter/leave: a trusted enter/leave
		// fires a separate targeted event on every ancestor, so a bubbling
		// confined clone replays those ancestor handlers (e.g. selection-row
		// hover) exactly once without ever leaving the shadow root.
		const base = { bubbles: e.bubbles || /enter|leave/.test(e.type), composed: false, cancelable: e.cancelable, view: e.view || window };
		const mods = { altKey: !!e.altKey, ctrlKey: !!e.ctrlKey, metaKey: !!e.metaKey, shiftKey: !!e.shiftKey };
		const mouse = {
			...mods, clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY,
			button: e.button, buttons: e.buttons, relatedTarget: e.relatedTarget ?? null,
		};
		const withRel = (Ctor, extra) => {
			try { return new Ctor(e.type, { ...base, ...extra }); }
			catch { return new Ctor(e.type, { ...base, ...extra, relatedTarget: null }); }
		};
		try {
			if (typeof PointerEvent !== 'undefined' && e instanceof PointerEvent) {
				return withRel(PointerEvent, {
					...mouse, pointerId: e.pointerId, pointerType: e.pointerType, pressure: e.pressure,
					tangentialPressure: e.tangentialPressure, tiltX: e.tiltX, tiltY: e.tiltY, twist: e.twist,
					width: e.width, height: e.height, isPrimary: e.isPrimary,
				});
			}
			if (e instanceof KeyboardEvent) {
				return new KeyboardEvent(e.type, { ...base, ...mods, key: e.key, code: e.code, location: e.location, repeat: e.repeat, isComposing: e.isComposing });
			}
			if (e instanceof FocusEvent) return withRel(FocusEvent, { relatedTarget: e.relatedTarget ?? null });
			if (typeof TouchEvent !== 'undefined' && e instanceof TouchEvent) {
				const mk = (t) => new Touch({
					target, identifier: t.identifier, clientX: t.clientX, clientY: t.clientY,
					screenX: t.screenX, screenY: t.screenY, pageX: t.pageX, pageY: t.pageY,
					radiusX: t.radiusX || 0, radiusY: t.radiusY || 0, rotationAngle: t.rotationAngle || 0, force: t.force || 0,
				});
				return new TouchEvent(e.type, {
					...base,
					touches: [...e.touches].map(mk), targetTouches: [...e.targetTouches].map(mk), changedTouches: [...e.changedTouches].map(mk),
				});
			}
			if (e instanceof MouseEvent) return withRel(MouseEvent, mouse);
			return new Event(e.type, base);
		} catch { return null; }
	}
	// The real inner target of a chrome-origin event. Open roots expose it as
	// composedPath()[0]; closed roots (production) hide it at window level, so
	// recover it from the retained root: the focused inner element for
	// keyboard/focus events, the hit test at the event point for pointer
	// events, and the last hovered/focused inner element for leave/out and
	// focusout shapes whose point has already moved on.
	function rfInnerTarget(e, path) {
		const first = path[0];
		if (first && first.nodeType === 1 && !isOwnChrome(first) && isRfChrome(first)) return first;
		const host = path.find(n => n && n.nodeType === 1 && isOwnChrome(n))
			|| (e.target && isOwnChrome(e.target) ? e.target : null);
		const root = host ? chromeRoots.get(host) : null;
		if (!root) return null;
		const type = e.type;
		if (type === 'focusin' || type === 'focus') return root.activeElement || lastFocusedInner.get(root) || null;
		if (type === 'focusout' || type === 'blur') return lastFocusedInner.get(root) || root.activeElement || null;
		if (type === 'keydown' || type === 'keyup' || type === 'keypress') return root.activeElement || lastFocusedInner.get(root) || null;
		if (type === 'pointerout' || type === 'pointerleave' || type === 'mouseout' || type === 'mouseleave') {
			return lastPointerInner.get(root) || root.activeElement || null;
		}
		const hitAt = (x, y) => {
			if (typeof x !== 'number' || typeof y !== 'number') return null;
			try {
				const hits = root.elementsFromPoint(x, y);
				return hits?.find(el => el && el.nodeType === 1) || null;
			} catch { return null; }
		};
		const byPoint = hitAt(e.clientX, e.clientY);
		if (byPoint) {
			// Native click targets the common ancestor of the down/up targets;
			// replaying on the release point alone would fire whichever
			// control the pointer happens to end over (press-drag-release).
			if (type === 'click' || type === 'dblclick' || type === 'auxclick') {
				const downRec = lastDownInner.get(root);
				if (downRec && downRec.target !== byPoint && downRec.target.isConnected && performance.now() - downRec.at < 1000) {
					for (let n = byPoint; n && n.nodeType === 1; n = n.parentElement) {
						if (n === downRec.target || n.contains?.(downRec.target)) return n;
					}
				}
			}
			return byPoint;
		}
		const touch = e.touches?.[0] || e.changedTouches?.[0] || e.targetTouches?.[0];
		const byTouch = touch ? hitAt(touch.clientX, touch.clientY) : null;
		if (byTouch) return byTouch;
		return root.activeElement || null;
	}
	for (const type of EAT_TYPES) {
		addEventListener(type, (e) => {
			if (!e.composed || typeof e.composedPath !== 'function') return;
			let path;
			try { path = e.composedPath(); } catch { return; }
			const own = path.find(n => n && n.nodeType === 1 && isOwnChrome(n));
			// relatedTarget-only eating is for leave/out shapes: the pointer or
			// focus crossing from a page element into our chrome must not read
			// as leaving the page surface. The reverse crossing (focusin/over
			// landing on a page element coming from our chrome) is a genuine
			// page event and must descend untouched.
			const relOwn = (type === 'focusout' || type === 'blur'
				|| type === 'pointerout' || type === 'pointerleave'
				|| type === 'mouseout' || type === 'mouseleave')
				&& !!(e.relatedTarget && isRfChrome(e.relatedTarget));
			// Any keydown — page-origin included — clears the light-dismiss
			// hold before the bail: a keyboard close request is never the
			// press-induced dismiss the timestamp exists to hold.
			if (type === 'keydown') rfLastPressAt = 0;
			if (!own && !relOwn) return;
			if (own && (type === 'pointerdown' || type === 'mousedown' || type === 'touchstart' || type === 'click')) rfLastPressAt = Date.now();
			// Forward our own window-level consumers of chrome-origin events;
			// stopImmediatePropagation below would otherwise starve them. The
			// popover drag, the Escape ladder, and the chord-release resets are
			// the whole audited list — everything else on window bails on
			// chrome events already.
			let dragForwarded = false;
			try {
				if (drag && type === 'pointermove') { drag.move(e); dragForwarded = true; }
				else if (drag && type === 'pointerup') { drag.up(e); dragForwarded = true; }
				else if (drag && type === 'pointercancel') { drag.cancel(e); dragForwarded = true; }
			} catch {}
			// Mark after forwarding: the guard in the ladder functions blocks
			// only the later native re-invocation (FAB pass-through), never
			// this forwarded call.
			if (type === 'keydown') { try { feedbackKeydown(e); } catch {} try { ladderForwarded.add(e); } catch {} }
			else if (type === 'keyup') { try { feedbackKeyup(e); } catch {} try { ladderForwarded.add(e); } catch {} }
			if (type === 'focusin') { try { releaseChordFromFocusLoss(); } catch {} }
			if (type === 'pointerdown') {
				try { if (chordWasActive && !e.altKey && !e.metaKey && !e.ctrlKey) releaseChordFromFocusLoss(); } catch {}
			}
			if (type === 'pointerdown' || type === 'focusin' || type === 'wheel') { try { anchor?.wake?.(); } catch {} }
			// Keyboard on the FAB button is page-level chrome parking, not
			// surface work: when the ladder above did not act on it (no
			// preventDefault), let the event descend to the page as it did
			// before eat-and-replay (e.g. Escape closing a host dialog).
			if ((type === 'keydown' || type === 'keyup' || type === 'keypress') && own && !e.defaultPrevented) {
				const ownRoot = chromeRoots.get(own);
				if (ownRoot && fabEl?.root === ownRoot) return;
			}
			const skipClone = CLONE_SKIP_TYPES.has(type) || dragForwarded;
			let target = null;
			let clone = null;
			if (own && !skipClone) {
				target = rfInnerTarget(e, path);
				if (target) clone = rfClone(e, target);
				// No clone (target unrecoverable or construction refused): fall
				// back to presenting the event as inside the host surface and
				// let it descend to our in-shadow handlers the old way.
				if (!clone) { presentAsInsideHost(e); return; }
			}
			try { e.stopImmediatePropagation(); } catch {}
			try { e.stopPropagation(); } catch {}
			// A forwarded handler that already vetoed the default (the Escape
			// ladder's killEvent) owns the event; in the old flow its
			// stopImmediatePropagation starved the in-shadow handlers too.
			if (clone && !e.defaultPrevented) {
				try { target.dispatchEvent(clone); } catch {}
				if (clone.defaultPrevented && !e.defaultPrevented) { try { e.preventDefault(); } catch {} }
			}
		}, { capture: true });
	}
	// A native dialog[closedby=any] light-dismisses on an outside press by
	// firing cancel; when that press began in our chrome, hold the dialog
	// open. (A [popover=auto] light-dismiss is not cancelable this way and
	// remains a documented platform residual.)
	addEventListener('cancel', (e) => {
		if (!rfLastPressAt || Date.now() - rfLastPressAt > 1500) return;
		const t = e.target;
		if (t?.tagName === 'DIALOG' && !isOwnChrome(t)) { e.preventDefault(); rfLastPressAt = 0; }
	}, true);
	// One declared ladder instead of magic numbers repeated at six call sites:
	// overlays (toast/banner) float above everything, the outline above markers,
	// markers above the interactive surfaces.
	const Z = { surface: 2147483644, marker: 2147483645, fab: 2147483645, outline: 2147483646, overlay: 2147483647 };

	let annotations = [];
	// User-dragged popover position; survives reloads until Cancel/Esc resets it.
	let popoverOffset = null;
	let drag = null;
	let activeCategory = 'general';
	let panelEl = null;
	let panelRoot = null;
	let panelListEl = null;
	let panelCountEl = null;
	// Re-entrant guard: flushing an inline edit during a render commits again,
	// which would otherwise render the list from inside its own rebuild.
	let renderingPanel = false;
	// Card-list signature: if a save changed nothing the cards display, skip the
	// DOM rebuild (cross-tab updates and large histories are the costly cases).
	let panelListSig = null;
	// Set by sort/filter: the next list render starts at the top instead of
	// preserving scrollTop over reordered/filtered content (a visible jump).
	let panelListScrollReset = false;
	let panelSortNewest = false;
	let panelCategoryFilter = null;
	let fabEl = null;
	let popoverEl = null;
	// Focus to return to when the popover closes; restored only if still live.
	let restoreFocusEl = null;
	// Panel control the popover was opened from (its ✎ button), so closing can
	// hand focus back into the panel instead of dropping it on <body>.
	let popoverPanelReturnEl = null;
	// Placement side chosen for the open popover. Kept for the whole session so
	// live edits that resize the target cannot teleport the popover to another
	// side of it mid-interaction; only open/zoom/reset may choose a new side.
	let popoverSide = null;
	// Reports whether the open popover's draft holds user work worth protecting
	// from a reflex Escape. Assigned in showPopover, cleared in hidePopover.
	let popoverDraftGuard = null;
	// Fingerprint of the current draft. Two-stage Escape compares against the
	// fingerprint it already consumed, so a fresh edit re-arms the first stage.
	let draftFingerprint = () => '';
	let draftEscSignature = null;
	// The record the open popover is editing, for "return to target" gestures.
	let activeEditRef = null;

	let popoverRoot = null;

	// MutationObservers watching for SPA re-renders that strand the draft; one per
	// open popover, disconnected on close.
	let domWatchers = [];
	let outlineEl = null;
	// Primary target while the editor is open. Hover/pick/long-press may borrow
	// the same ring; restoreEditorOutline puts it back on this element.
	let editorOutlineTarget = null;
	let pickMode = null;
	// Handle onto the open popover, so a chord gesture can grow its selection.
	let popoverApi = null;
	// Live style edits apply to every selected element, so both the targets and the
	// snapshot of what to restore are per-element.
	let styleTargets = [];
	// Map<Element, string|null> — the raw inline `style` attribute before the first
	// tweak (null = no inline style). One restore point per element, not per prop.
	let styleSnapshot = null;
	let anchor = null;

	// Pointer events stop at iframe boundaries. Keep one handler registry so the
	// top-level instance can listen inside same-origin frames without duplicating
	// the event logic, while cross-origin frames remain browser-isolated.
	const feedbackEventDocuments = new Set([document]);
	const feedbackListeners = [];
	const feedbackFrameWatchers = new WeakSet();
	const feedbackDocumentWatchers = new WeakMap();

	function addFeedbackListener(type, listener, options) {
		feedbackListeners.push({ type, listener, options });
		for (const doc of feedbackEventDocuments) doc.addEventListener(type, listener, options);
	}

	function accessibleFrameDocument(frame) {
		try {
			const doc = frame.contentDocument;
			return doc?.documentElement ? doc : null;
		} catch {
			return null;
		}
	}

	function watchFeedbackDocument(doc) {
		if (feedbackDocumentWatchers.has(doc)) return;
		const observer = new MutationObserver(records => {
			// A DOM change can flip which element is under the pointer; a cached
			// hit-test from the previous frame would be stale.
			inspectionCache.delete(doc);
			const hasFrameChange = records.some(record => [...record.addedNodes, ...record.removedNodes].some(node => {
				if (node.nodeType !== 1) return false;
				return node.matches('iframe') || !!node.querySelector('iframe');
			}));
			if (hasFrameChange) scanFeedbackFrames(doc);
		});
		// Observe the Document node rather than <html>, so document.write or a
		// hydration swap replacing the root does not orphan frame discovery.
		feedbackDocumentWatchers.set(doc, observer);
		observer.observe(doc, { childList: true, subtree: true });
	}

	function registerFeedbackDocument(doc) {
		if (!doc || doc.defaultView?.__SCOPE_FEEDBACK_FRAME_INSTANCE__) return;
		try { Object.defineProperty(doc, '__RF_BRIDGED_BY_TOP__', { value: true, configurable: false }); } catch {}
		if (!feedbackEventDocuments.has(doc)) {
			feedbackEventDocuments.add(doc);
			// Scrolling inside a frame never reaches the top window's listener.
			doc.addEventListener('scroll', () => inspectionCache.delete(doc), { capture: true, passive: true });
			for (const { type, listener, options } of feedbackListeners) doc.addEventListener(type, listener, options);
			if (pickMode && doc.documentElement) doc.documentElement.style.cursor = 'crosshair';
		}
		if (anchor && doc !== document) {
			doc.addEventListener('scroll', anchor.wake, { capture: true, passive: true });
			anchor.scrollDocuments.add(doc);
		}
		if (drag && doc !== document) {
			doc.addEventListener('pointermove', drag.move, true);
			doc.addEventListener('pointerup', drag.up, true);
			doc.addEventListener('pointercancel', drag.cancel || drag.up, true);
			drag.documents.add(doc);
		}
		watchFeedbackDocument(doc);
		scanFeedbackFrames(doc);
	}

	function unregisterFeedbackDocument(doc) {
		if (doc === document || !feedbackEventDocuments.delete(doc)) return;
		for (const { type, listener, options } of feedbackListeners) doc.removeEventListener(type, listener, options);
		const watched = feedbackDocumentWatchers.get(doc);
		watched?.disconnect();
		feedbackDocumentWatchers.delete(doc);
		// Symmetric with registerFeedbackDocument: a mid-drag or anchored frame
		// removal must not leave its listeners behind on the dead document (#69).
		if (anchor?.scrollDocuments.has(doc)) {
			doc.removeEventListener('scroll', anchor.wake, { capture: true, passive: true });
			anchor.scrollDocuments.delete(doc);
		}
		if (drag?.documents.has(doc)) {
			doc.removeEventListener('pointermove', drag.move, true);
			doc.removeEventListener('pointerup', drag.up, true);
			doc.removeEventListener('pointercancel', drag.cancel || drag.up, true);
			drag.documents.delete(doc);
		}
	}

	function pruneFeedbackDocuments() {
		for (const doc of [...feedbackEventDocuments]) {
			if (doc === document) continue;
			try {
				const frame = doc.defaultView?.frameElement;
				if (!frame || frame.contentDocument !== doc) unregisterFeedbackDocument(doc);
			} catch { unregisterFeedbackDocument(doc); }
		}
	}

	function scanFeedbackFrames(rootDoc) {
		if (!IS_TOP_FRAME) return;
		if (rootDoc === document) pruneFeedbackDocuments();
		for (const frame of rootDoc.querySelectorAll('iframe')) {
			if (!feedbackFrameWatchers.has(frame)) {
				feedbackFrameWatchers.add(frame);
				frame.addEventListener('load', () => {
					const doc = accessibleFrameDocument(frame);
					pruneFeedbackDocuments();
					if (doc) registerFeedbackDocument(doc);
				});
			}
			const doc = accessibleFrameDocument(frame);
			// Wait for navigation to finish before registering. This avoids binding
			// stale about:blank documents before a frame's real document is ready.
			if (doc && (doc.readyState === 'interactive' || doc.readyState === 'complete')) registerFeedbackDocument(doc);
		}
	}

	function setFeedbackCursor(value) {
		for (const doc of feedbackEventDocuments) {
			if (doc.documentElement) doc.documentElement.style.cursor = value;
		}
	}

	if (IS_TOP_FRAME) watchFeedbackDocument(document);

	// --- Utility-class detection ---
	const UTILITY_CLASS_RE = /^(p|m)(t|r|b|l|x|y|s|e)?-\d+|^(w|h|min-w|min-h|max-w|max-h)-\d+|^(text|font|leading|tracking|rounded|border|bg|shadow|opacity|z|flex|grid|gap|items|justify|self|order|overflow|object|top|right|bottom|left|inset|ring|outline|decoration|underline|line-through|no-underline|uppercase|lowercase|capitalize|normal-case|truncate|italic|not-italic|font|antialiased|subpixel-antialiased|align|break|whitespace|list|sr-only|invisible|visible|static|fixed|absolute|relative|sticky|block|inline|flow-root|contents|hidden|isolate|float|clear|container|columns|aspect|basis|grow|shrink)/;

	function isUtilityClass(cls) {
		if (!cls) return true;
		// Svelte scope hashes churn per build; never anchor selectors on them.
		if (/^svelte-[a-z0-9]+$/i.test(cls)) return true;
		// CamelCase reads hand-written; keep it as signal.
		if (/[A-Z]/.test(cls)) return false;
		// Variant prefixes (hover:pt-2), arbitrary values (w-[37px]) and fractions
		// (w-1/2) are framework noise whatever their stem.
		if (/[:[\]/]/.test(cls)) return true;
		// Negative utilities (-mt-2): judge the unsigned form.
		return UTILITY_CLASS_RE.test(cls[0] === '-' ? cls.slice(1) : cls);
	}

	// SVG elements expose className as an SVGAnimatedString, so it can't be read as
	// a string. Callers that hand a raw element's classes to filterClasses go
	// through here.
	function classNameOf(el) {
		return typeof el.className === 'string' ? el.className : '';
	}

	function filterClasses(classStr) {
		if (!classStr) return [];
		const all = classStr.trim().split(/\s+/).filter(Boolean);
		const semantic = all.filter(c => !isUtilityClass(c));
		return semantic.slice(0, 3);
	}

	// --- Selector generation (v5 overhaul) ---
	// `id` is deliberately absent: describeElement already emits it as `#id`, and
	// repeating it as [id="…"] just doubles the length of every selector.
	// The data-* test handles rank high: they are the most stable, developer-
	// meaningful handles a feedback selector can carry when a component ships one.
	const HIGH_SIGNAL_ATTRS = ['aria-label', 'data-testid', 'data-test', 'data-cy', 'name', 'href'];

	// Ids that look machine-generated — hex hashes, React/Radix uids (`:r1:`),
	// styled-components (`sc-XyZ12`) — churn between builds and make unstable
	// anchors, so describeElement leaves them out and prefers other signals.
	const GENERATED_ID_RE = /^(?:[0-9a-f]{8,}|sc-[a-z0-9]{4,}|.*:.*)$/i;

	function isMeaningfulId(id) {
		return !!id && id.length <= 64 && !GENERATED_ID_RE.test(id);
	}

	function collectAttrs(el) {
		// Each attribute needs its own bracket pair. `[a="x" b="y"]` is invalid
		// CSS, so any element with two high-signal attributes produced a selector
		// that never resolved (and every uniqueness check silently failed).
		const escapeAttrValue = (v) => String(v).replace(/[\\"]/g, '\\$&').replace(/\n/g, ' ');
		const out = [];
		const add = (attr, value) => { if (value) out.push(`[${attr}="${escapeAttrValue(value)}"]`); };
		for (const attr of HIGH_SIGNAL_ATTRS) {
			let v = el.getAttribute(attr);
			if (attr === 'href') v = v?.split('?')[0];
			add(attr, v);
		}
		add('src', el.getAttribute('src')?.split('?')[0]);
		add('placeholder', el.getAttribute('placeholder'));
		return out;
	}

	// CSS.escape keeps ids/classes like `user.name` or `2fa-card` from becoming
	// a different selector; the fallback is only for engines without it.
	function cssIdent(value) {
		const s = String(value);
		try { if (globalThis.CSS?.escape) return CSS.escape(s); } catch {}
		return s.replace(/[^a-zA-Z0-9_-]/g, (c) => '\\' + c);
	}

	function positionalSuffix(el) {
		if (!el?.parentElement) return '';
		const siblings = [...el.parentElement.children].filter(c => c.tagName === el.tagName);
		return siblings.length > 1 ? ':nth-of-type(' + (siblings.indexOf(el) + 1) + ')' : '';
	}

	// Does `selector` resolve to exactly `el` and nothing else? Attribute values can
	// contain characters that make the selector invalid, so failures are non-fatal.
	function resolvesUniquely(selector, el) {
		const root = el.getRootNode?.() || document;
		const scope = root.querySelectorAll ? root : document;
		try {
			const found = scope.querySelectorAll(selector);
			return found.length === 1 && found[0] === el;
		} catch {
			return false;
		}
	}

	function describeElement(el) {
		if (el.nodeType !== 1) return '';
		const ownerDoc = el.ownerDocument || document;
		const selectorRoot = el.getRootNode?.() || ownerDoc;
		const chain = [];
		let cur = el;
		while (cur && cur.nodeType === 1 && cur !== ownerDoc.body && cur !== ownerDoc.documentElement) {
			const parts = [cur.tagName.toLowerCase()];
			if (isMeaningfulId(cur.id)) parts.push('#' + cssIdent(cur.id));
			if (typeof cur.className === 'string') {
				const cls = filterClasses(cur.className);
				if (cls.length) parts.push('.' + cls.map(cssIdent).join('.'));
			}
			parts.push(...collectAttrs(cur));
			chain.unshift(parts.join(''));
			// Walk up only as far as needed: stop as soon as the tail we've built
			// already identifies the element unambiguously.
			if (resolvesUniquely(chain.join(' > '), el)) break;
			// Identical rows (tables, lists) need a positional qualifier before
			// the chain grows up into a noisy ancestor path.
			const suffix = positionalSuffix(cur);
			if (suffix) {
				const positional = chain.slice();
				positional[positional.length - 1] += suffix;
				if (resolvesUniquely(positional.join(' > '), el)) {
					chain[chain.length - 1] = positional[positional.length - 1];
					break;
				}
			}
			const next = parentOf(cur);
			// A selector rooted inside a shadow tree cannot include its host. Source
			// metadata can cross that boundary, but the selector must remain resolvable.
			if (!next || next.getRootNode?.() !== selectorRoot) break;
			cur = next;
		}
		const shortChain = chain.slice(-12).join(' > ');
		// Uniqueness was verified against the full chain. Truncating afterwards
		// can silently turn it back into an ambiguous selector, so re-check.
		if (chain.length > 12 && !resolvesUniquely(shortChain, el)) return chain.join(' > ');
		return shortChain;
	}

	// Bounded alternative selectors for one element (#81): stored at capture
	// alongside the primary, evaluated at export, and offered as an explicit
	// repair when the primary stops resolving. Candidates are CSS-only and
	// unique at capture by construction; evaluation later decides whether
	// they still are. Never generated from machine ids or utility classes.
	function selectorCandidates(el, primary) {
		if (!el || el.nodeType !== 1 || !primary) return null;
		const out = [];
		const seen = new Set([primary]);
		const push = (kind, value) => {
			if (!value || value.length > 320 || seen.has(value) || out.length >= 6) return;
			try { if (!resolvesUniquely(value, el)) return; } catch { return; }
			seen.add(value);
			out.push({ kind, value, matches: 1 });
		};
		const tag = el.tagName.toLowerCase();
		const attrParts = collectAttrs(el);
		const testPart = attrParts.find(p => /^\[(?:data-testid|data-test|data-cy)=/.test(p));
		if (testPart) push('testid', testPart);
		if (isMeaningfulId(el.id)) push('id', '#' + cssIdent(el.id));
		for (const part of attrParts) push('attr', tag + part);
		if (attrParts.length > 1) push('leaf', tag + attrParts.join(''));
		const segments = primary.split(' > ');
		if (segments.length > 3) push('chain', segments.slice(-3).join(' > '));
		const suffix = positionalSuffix(el);
		if (suffix && !primary.endsWith(suffix)) push('positional', primary + suffix);
		return out.length ? out : null;
	}

	function framePathFor(el) {
		const path = [];
		let doc = el.ownerDocument || document;
		while (doc && doc !== document) {
			const frame = doc.defaultView?.frameElement;
			if (!frame) return null;
			const selector = describeElement(frame);
			if (!selector) return null;
			path.unshift({ selector });
			doc = frame.ownerDocument;
		}
		return path.length ? path : null;
	}

	function parentOf(el) {
		// parentElement stops at a shadow root. Do not return the DocumentFragment
		// itself; cross that boundary to its host so selectors and source metadata
		// describe the same composed tree.
		let p = el.parentElement;
		if (!p && el.getRootNode) {
			const r = el.getRootNode();
			if (r?.host) p = r.host;
		}
		return p;
	}

	function getTextSnippet(el) {
		const t = (el.textContent || '').trim().replace(/\s+/g, ' ');
		return t.length > TEXT_MAX ? t.slice(0, TEXT_MAX) + '\u2026' : t;
	}

	function getComputedStyles(el) {
		const cs = getComputedStyle(el);
		const styles = {};
		for (const prop of CAPTURE_PROPS) {
			const v = cs.getPropertyValue(prop);
			if (v && v !== 'none' && v !== 'normal' && v !== '0px' && v !== 'auto') styles[prop] = v;
		}
		return styles;
	}

	// Keep Markdown readable while retaining the complete computed-style snapshot
	// for storage and the live Styles tab.
	function getLooks(styles) {
		if (!styles) return null;
		const looks = {};
		for (const prop of LOOK_PROPS) {
			if (styles[prop]) looks[prop] = String(styles[prop]).slice(0, 100);
		}
		return Object.keys(looks).length ? looks : null;
	}

	function getBoundingRect(el) {
		const r = el.getBoundingClientRect();
		return { width: Math.round(r.width), height: Math.round(r.height) };
	}

	// An element's rect is relative to its own frame viewport. The overlay is
	// hosted by the top document, so add each iframe's viewport offset on the way
	// up before using the rect for positioning or markers.
	function getViewportRect(el) {
		const r = el.getBoundingClientRect();
		let left = r.left;
		let top = r.top;
		let width = r.width;
		let height = r.height;
		let doc = el.ownerDocument;
		while (doc && doc !== document) {
			const frame = doc.defaultView?.frameElement;
			if (!frame) break;
			const fr = frame.getBoundingClientRect();
			// A scaled iframe renders its client viewport smaller than its layout
			// viewport; multiply inner coordinates by that ratio as we walk up.
			const sx = frame.clientWidth ? fr.width / frame.clientWidth : 1;
			const sy = frame.clientHeight ? fr.height / frame.clientHeight : 1;
			const fx = Number.isFinite(sx) && Math.abs(sx - 1) > 0.001 ? sx : 1;
			const fy = Number.isFinite(sy) && Math.abs(sy - 1) > 0.001 ? sy : 1;
			left = fr.left + (left + frame.clientLeft) * fx;
			top = fr.top + (top + frame.clientTop) * fy;
			width *= fx;
			height *= fy;
			doc = frame.ownerDocument;
		}
		return { x: left, y: top, top, left, right: left + width, bottom: top + height, width, height };
	}

	// Safari's pinch zoom leaves getBoundingClientRect() in visual-viewport
	// coordinates while `position: fixed` still uses layout-viewport coordinates
	// (WebKit 170981 / 257375): a fixed overlay placed at BCR.left lands short by
	// visualViewport.offsetLeft. Chrome/Firefox keep both in the same system. A
	// fixed probe at the origin reads (0,0) there and (-offsetLeft, -offsetTop)
	// in Safari, so its reading is the exact correction — no UA sniffing, and no
	// reliance on visualViewport's own (sometimes imprecise) values.
	let fixedProbeEl = null;
	function fixedViewportOffset() {
		if (!fixedProbeEl?.isConnected || fixedProbeEl.ownerDocument !== document) {
			fixedProbeEl = document.createElement('div');
			fixedProbeEl.setAttribute(RF_CHROME_ATTR, '');
			fixedProbeEl.setAttribute('data-rf-fixed-probe', '');
			try { Object.defineProperty(fixedProbeEl, '__rfBootToken', { value: bootToken, configurable: false }); } catch {}
			fixedProbeEl.style.cssText = 'all:initial;position:fixed;top:0;left:0;width:0;height:0;pointer-events:none;visibility:hidden';
			document.documentElement.appendChild(fixedProbeEl);
		}
		const r = fixedProbeEl.getBoundingClientRect();
		return { x: -r.left, y: -r.top };
	}

	// BCR-derived rect → coordinates our fixed-positioned chrome can use. Width
	// and height stay as measured: Safari reports them in the same unscaled units
	// fixed positioning uses, so only the origin needs translating.
	function getFixedRect(el) {
		const r = getViewportRect(el);
		const off = fixedViewportOffset();
		return {
			x: r.x + off.x, y: r.y + off.y,
			top: r.top + off.y, left: r.left + off.x,
			right: r.right + off.x, bottom: r.bottom + off.y,
			width: r.width, height: r.height
		};
	}

	function topClientPoint(e) {
		const frame = e.view?.frameElement;
		if (!frame) return { x: e.clientX, y: e.clientY };
		// The event's client coordinates are in the frame's own (unscaled) CSS
		// pixels, but the offset above is in top-viewport pixels. Apply the same
		// frame scale getViewportRect uses before adding the offset.
		const offset = getViewportRect(frame);
		const sx = frame.clientWidth ? offset.width / frame.clientWidth : 1;
		const sy = frame.clientHeight ? offset.height / frame.clientHeight : 1;
		const fx = Number.isFinite(sx) && Math.abs(sx - 1) > 0.001 ? sx : 1;
		const fy = Number.isFinite(sy) && Math.abs(sy - 1) > 0.001 ? sy : 1;
		return { x: e.clientX * fx + offset.left, y: e.clientY * fy + offset.top };
	}

	// --- Svelte source location ---
	// __svelte_meta is page-owned: a hostile page can define throwing getters on
	// it, so every read is guarded. The .parent chain is Svelte-internal, not a
	// stable API — traversal fails soft and is capped.
	function frameFromSvelteNode(node, fallbackType) {
		try {
			const loc = node?.loc || node;
			const rawFile = loc?.file || node?.file;
			if (!rawFile) return null;
			const file = relSourceFile(rawFile);
			const rawLine = loc?.line ?? node?.line;
			const rawColumn = loc?.column ?? node?.column;
			const line = rawLine == null || rawLine === '' ? null : Number(rawLine);
			const column = rawColumn == null || rawColumn === '' ? null : Number(rawColumn);
			return {
				type: node?.type || fallbackType || 'component',
				file,
				line: Number.isFinite(line) ? line : null,
				column: Number.isFinite(column) ? column : null,
				ref: frameRef(file, Number.isFinite(line) ? line : null)
			};
		} catch { return null; }
	}

	function readSvelteMeta(node) {
		try {
			const meta = node && node.__svelte_meta;
			return meta && frameFromSvelteNode(meta) ? meta : null;
		} catch {}
		return null;
	}

	function findSvelteMetaEl(el) {
		let cur = el;
		let guard = 0;
		while (cur && cur.nodeType === 1 && guard++ < 50) {
			if (readSvelteMeta(cur)) return cur;
			cur = parentOf(cur);
		}
		return null;
	}

	function relSourceFile(file) {
		if (!file) return file;
		const norm = String(file).replace(/\\/g, '/');
		const m = norm.match(/(?:^|\/)((?:src|packages|node_modules)\/.*)$/);
		return m ? m[1] : norm.replace(/^.*?\/([^/]+\/[^/]+\.svelte)$/, '$1');
	}

	function baseName(file) {
		if (!file) return file;
		const norm = String(file).replace(/\\/g, '/');
		return norm.slice(norm.lastIndexOf('/') + 1);
	}

	// SvelteKit route files all share generic basenames (+page.svelte and kin), so
	// a bare basename is ambiguous — prefix the distinguishing parent directory.
	const GENERIC_ROUTE_FILE_RE = /^\+(?:page|layout|error|server)(?:\..+)?\.svelte$/;

	function frameRef(file, line) {
		const base = baseName(file);
		if (!base) return '';
		const suffix = line != null ? ':' + line : '';
		if (!GENERIC_ROUTE_FILE_RE.test(base)) return base + suffix;
		const parts = String(file).replace(/\\/g, '/').split('/');
		const dir = parts[parts.length - 2];
		return (dir ? dir + '/' : '') + base + suffix;
	}

	// "Is this a Svelte app at all?" heuristic via scoped classes. Not cached:
	// Svelte content can mount long after first capture on SPAs.
	function looksLikeSvelte(ownerDoc = document, startEl) {
		try {
			let cur = startEl;
			let guard = 0;
			while (cur && cur.nodeType === 1 && guard++ < 50) {
				if (classNameOf(cur).split(/\s+/).some(cls => /^svelte-[a-z0-9]+$/i.test(cls))) return true;
				cur = parentOf(cur);
			}
			return ownerDoc.querySelector('[class*="svelte-"]') !== null;
		} catch { return false; }
	}

	function componentFramesFor(el, metaEl, meta) {
		const primary = frameFromSvelteNode(meta, 'component');
		const metaFrames = [];
		const addMeta = (frame) => {
			if (!frame || metaFrames.some(existing => existing.file === frame.file && existing.line === frame.line && existing.column === frame.column)) return;
			metaFrames.push(frame);
		};
		addMeta(primary);

		let parent = null;
		try { parent = meta?.parent || null; } catch {}
		let guard = 0;
		while (parent && guard++ < 12) {
			addMeta(frameFromSvelteNode(parent, 'component'));
			try { parent = parent.parent || null; } catch { parent = null; }
		}

		// DOM metadata is useful when the runtime parent chain omits a nested
		// component. Keep one frame per file in this stream because Svelte stamps
		// different source locations onto ordinary elements in the same component.
		const domFrames = [];
		const addDom = (frame) => {
			if (!frame || domFrames.some(existing => existing.file === frame.file)) return;
			domFrames.push(frame);
		};
		addDom(primary);
		let cur = parentOf(metaEl || el);
		guard = 0;
		while (cur && cur.nodeType === 1 && guard++ < 50) {
			addDom(frameFromSvelteNode(readSvelteMeta(cur), 'component'));
			cur = parentOf(cur);
		}

		// Start with the explicit runtime chain, then place DOM-only frames between
		// their nearest known neighbors. This preserves leaf-to-root order in either
		// direction of partial metadata.
		const frames = [...metaFrames];
		for (let i = 0; i < domFrames.length; i++) {
			const frame = domFrames[i];
			if (frames.some(existing => existing.file === frame.file)) continue;
			let insertAt = frames.length;
			for (let j = i - 1; j >= 0; j--) {
				const anchor = frames.findIndex(existing => existing.file === domFrames[j].file);
				if (anchor >= 0) { insertAt = anchor + 1; break; }
			}
			if (insertAt !== frames.length) {
				frames.splice(insertAt, 0, frame);
				continue;
			}
			for (let j = i + 1; j < domFrames.length; j++) {
				const anchor = frames.findIndex(existing => existing.file === domFrames[j].file);
				if (anchor >= 0) { insertAt = anchor; break; }
			}
			frames.splice(insertAt, 0, frame);
		}
		return frames.length ? frames.slice(0, COMPONENT_MAX) : null;
	}

	function getSourceLoc(el) {
		const metaEl = findSvelteMetaEl(el);
		if (!metaEl) {
			// No dev metadata. If the page still smells like Svelte, say why instead
			// of going quiet — reviewers otherwise assume the tool is broken.
			return looksLikeSvelte(el.ownerDocument, el) ? { status: 'svelte-production-build' } : null;
		}
		const meta = readSvelteMeta(metaEl);
		const primary = frameFromSvelteNode(meta, 'component');
		if (!primary) return null;
		const components = componentFramesFor(el, metaEl, meta);
		return {
			file: primary.file,
			line: primary.line,
			column: primary.column,
			// The primary Source line uses the full relative path; frameRef's
			// basename form is for the component trail. Both are pinned by exports.
			ref: primary.file + (primary.line != null ? ':' + primary.line : ''),
			viaAncestor: metaEl !== el,
			components,
			// Keep the original parent-only field for consumers already using it.
			componentStack: components?.slice(1).map(frame => ({ type: frame.type, ref: frame.ref })) || null
		};
	}

	// Optional editor deep links: setProjectRoot('/abs/path/to/repo') makes
	// exports carry clickable vscode:// links with line and column.
	let projectRoot = '';
	function setProjectRoot(path) {
		projectRoot = String(path || '').replace(/\\/g, '/').replace(/\/+$/, '');
	}

	function editorUrlFor(file, line, column) {
		if (!projectRoot || !file) return null;
		const rel = String(file).replace(/^\.\//, '');
		const abs = rel.startsWith('/') ? rel : projectRoot + '/' + rel;
		// Encode first, then escape the two characters encodeURI leaves raw;
		// replacing before encodeURI would double-escape the '%' to '%25'.
		const safePath = encodeURI(abs).replace(/#/g, '%23').replace(/\?/g, '%3F');
		return 'vscode://file' + safePath + ':' + (line || 1) + (column ? ':' + column : '');
	}

	function getA11y(el) {
		const out = {};
		const role = el.getAttribute('role') || implicitRole(el);
		if (role) out.role = role;
		const tag = el.tagName.toLowerCase();
		const label = el.getAttribute('aria-label') || textFromIds(el, 'aria-labelledby') || el.getAttribute('alt') || el.getAttribute('title')
			|| (/^(button|a|summary|h[1-6])$/.test(tag) ? (el.textContent || '').trim() : '');
		if (label) out.name = label.trim().replace(/\s+/g, ' ').slice(0, 80);
		const description = textFromIds(el, 'aria-describedby');
		if (description) out.description = description.slice(0, 120);
		const rawHeadingLevel = /^h([1-6])$/.exec(tag)?.[1] || (role === 'heading' ? el.getAttribute('aria-level') : null);
		const headingLevel = Number(rawHeadingLevel);
		if (Number.isInteger(headingLevel) && headingLevel >= 1 && headingLevel <= 6) out.level = headingLevel;
		const testId = el.getAttribute('data-testid') || el.getAttribute('data-test-id') || el.getAttribute('data-test') || el.getAttribute('data-cy');
		if (testId) out.testId = testId;
		const states = {};
		for (const attr of ['aria-expanded', 'aria-pressed', 'aria-checked', 'aria-selected', 'aria-current', 'aria-disabled']) {
			const value = el.getAttribute(attr);
			if (value != null && !(attr === 'aria-current' && value === 'false')) states[attr.slice(5)] = value;
		}
		if (el.disabled) states.disabled = 'true';
		if (el.required) states.required = 'true';
		if (Object.keys(states).length) out.states = states;
		return Object.keys(out).length ? out : null;
	}

	function textFromIds(el, attr) {
		const ids = el.getAttribute(attr);
		if (!ids) return null;
		const ownerDoc = el.ownerDocument || document;
		const text = ids.split(/\s+/).map(id => ownerDoc.getElementById(id)).filter(Boolean)
			.map(ref => (ref.textContent || '').trim()).filter(Boolean).join(' ');
		return text || null;
	}

	function implicitRole(el) {
		const tag = el.tagName.toLowerCase();
		const map = {
			button: 'button',
			a: el.hasAttribute('href') ? 'link' : null,
			input: { checkbox: 'checkbox', radio: 'radio', range: 'slider', search: 'searchbox' }[el.type] || 'textbox',
			select: 'combobox',
			textarea: 'textbox',
			nav: 'navigation',
			header: 'banner',
			main: 'main',
			h1: 'heading', h2: 'heading', h3: 'heading', h4: 'heading'
		};
		return map[tag] || null;
	}

	function getBrowserInfo() {
		const ua = navigator.userAgent;
		let browser = 'Unknown';
		if (ua.includes('Edg/')) browser = 'Edge';
		else if (ua.includes('Firefox/')) browser = 'Firefox';
		else if (ua.includes('OPR/') || ua.includes('Opera/')) browser = 'Opera';
		else if (ua.includes('Chrome/')) browser = 'Chrome';
		else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';
		const m = ua.match(new RegExp(browser + '/(\\d+)'));
		let os = navigator.platform || '';
		if (IS_MAC) os = 'macOS';
		else if (/Win/.test(os)) os = 'Windows';
		else if (/Linux/.test(os)) os = 'Linux';
		const labelBrowser = m ? browser + ' ' + m[1] : browser;
		return { browser: labelBrowser, os, label: labelBrowser + ' on ' + os };
	}

	// Page build/version metadata: a host app can stamp the document with
	// its build identity via <meta name="..."> (Scope uses scope-build-sha).
	// Only build/version-shaped names are collected, values are bounded and
	// sanitized, and exports still pass through the secret scan. Captured per
	// annotation so rows from an earlier build keep their own version.
	const PAGE_META_INCLUDE_RE = /version|build|commit|revision|sha256?|hash|generator/i;
	const PAGE_META_SECRET_RE = /token|secret|key|auth|password|passwd|pwd|session|csrf|xsrf|jwt|credential|cookie|signature/i;
	const PAGE_META_LIMIT = 16;
	const PAGE_META_VALUE_MAX = 300;
	function sanitizePageMeta(value) {
		if (!isPlainObject(value)) return null;
		const out = {};
		let count = 0;
		for (const [rawName, rawValue] of Object.entries(value)) {
			if (count >= PAGE_META_LIMIT) break;
			if (typeof rawName !== 'string' || rawName.length > 64 || typeof rawValue !== 'string') continue;
			const name = rawName.trim().toLowerCase();
			if (!name || DANGEROUS_KEYS.has(name)) continue;
			if (!PAGE_META_INCLUDE_RE.test(name) || PAGE_META_SECRET_RE.test(name)) continue;
			if (Object.prototype.hasOwnProperty.call(out, name)) continue;
			const val = stripBidi(rawValue).replace(/\s+/g, ' ').trim().slice(0, PAGE_META_VALUE_MAX);
			if (!val) continue;
			out[name] = val;
			count++;
		}
		return count ? out : null;
	}
	function collectPageMetadata() {
		let metas = [];
		try { metas = [...document.querySelectorAll('meta[name]')]; } catch { return null; }
		const raw = {};
		let count = 0;
		for (const el of metas) {
			if (count >= PAGE_META_LIMIT) break;
			const name = (el.getAttribute('name') || '').trim().toLowerCase();
			if (!name || Object.prototype.hasOwnProperty.call(raw, name)) continue;
			if (!PAGE_META_INCLUDE_RE.test(name) || PAGE_META_SECRET_RE.test(name)) continue;
			const value = stripBidi(el.getAttribute('content') || '').replace(/\s+/g, ' ').trim().slice(0, PAGE_META_VALUE_MAX);
			if (!value) continue;
			raw[name] = value;
			count++;
		}
		return sanitizePageMeta(raw);
	}
	function pageVersionInfo(meta) {
		if (!meta) return null;
		const names = Object.keys(meta);
		const shaName = names.find(name => /(?:^|[-_])(?:build[-_]?)?(?:sha|sha256|hash|commit|revision)(?:$|[-_])/i.test(name)
			&& /^[0-9a-f]{7,40}$/i.test(meta[name]));
		if (shaName) return { value: 'commit-' + meta[shaName].toLowerCase(), source: shaName };
		const versionName = names.find(name => /(?:^|[-_])version$/i.test(name));
		if (versionName) return { value: meta[versionName], source: versionName };
		const buildName = names.find(name => /(?:^|[-_])build$/i.test(name));
		if (buildName) return { value: meta[buildName], source: buildName };
		return null;
	}
	function pageMetaExtras(meta, source) {
		if (!meta) return [];
		return Object.entries(meta).filter(([name]) => name !== source).map(([name, value]) => ({ name, value }));
	}
	function pageMetaSnapshot(annotation, liveMeta) {
		const meta = sanitizePageMeta(annotation?.pageMeta) || liveMeta || null;
		const storedVersion = storedString(annotation?.pageVersion) || null;
		const info = pageVersionInfo(meta);
		const version = storedVersion || info?.value || null;
		return { version, extra: pageMetaExtras(meta, info?.source || null), meta };
	}

	const SCOPE_CLASS_RE = /\.svelte-[a-z0-9]+/gi;

	function stripScopeHashes(segment) {
		return segment.replace(SCOPE_CLASS_RE, '').replace(/\.+/g, '.').replace(/\.$/, '').replace(/^\.+/, '');
	}

	function compactAncestorChain(selector, maxSegments) {
		if (!selector) return '';
		const parts = selector.split(' > ').map(stripScopeHashes).filter(Boolean);
		return parts.slice(-(maxSegments || 7)).join(' > ');
	}

	function compactFramePath(path) {
		return (Array.isArray(path) ? path : []).map(frame => compactAncestorChain(frame?.selector, 4)).filter(Boolean).join(' > ');
	}

	function componentTrail(source, includePrimary) {
		if (!source) return '';
		if (Array.isArray(source.components) && source.components.length) {
			const frames = includePrimary ? source.components : source.components.slice(1);
			return frames.map(frame => frame?.ref).filter(Boolean).join(' \u2190 ');
		}
		const refs = [];
		if (includePrimary && source.file) refs.push(frameRef(source.file, source.line));
		if (Array.isArray(source.componentStack)) refs.push(...source.componentStack.map(frame => frame?.ref));
		return refs.filter(Boolean).join(' \u2190 ');
	}

	function annotationLooks(a) {
		const looks = a?.looks;
		return looks && typeof looks === 'object' && !Array.isArray(looks) && Object.keys(looks).length
			? looks : getLooks(a?.styles);
	}

	function sourceForJSON(source) {
		if (!source || !Array.isArray(source.components)) return source || null;
		return {
			...source,
			components: source.components.filter(frame => frame && typeof frame === 'object').map(frame => ({
				...frame,
				editorUrl: editorUrlFor(frame.file, frame.line, frame.column)
			}))
		};
	}

	function formatLooks(looks) {
		return Object.entries(looks || {}).map(([key, value]) => key + '=' + value).join('; ');
	}

	// One derivation of everything an export says about a record. Both builders
	// are formatters over this view, so adding a field cannot update only one.
	const WHERE_SEGMENTS_MEMBER = 4;
	function countSelector(root, selector) {
		try { return root.querySelectorAll(selector).length; } catch { return -1; }
	}
	// Per-ref resolution status (#81): ok | ambiguous | missing | frame-isolated.
	// A frame path that no longer resolves to a same-origin document is isolated,
	// never silently evaluated against the top document.
	function refSelectorStatus(ref, framePath) {
		const doc = frameDocumentFor(framePath);
		if (Array.isArray(framePath) && framePath.length && !doc) return 'frame-isolated';
		const n = ref?.selector ? countSelector(doc || document, ref.selector) : 0;
		return n === 1 ? 'ok' : n > 1 ? 'ambiguous' : 'missing';
	}
	function refCandidates(ref, framePath) {
		if (!Array.isArray(ref?.selectorCandidates) || !ref.selectorCandidates.length) return null;
		const doc = frameDocumentFor(framePath);
		const isolated = Array.isArray(framePath) && framePath.length && !doc;
		const root = doc || document;
		return ref.selectorCandidates.map(c => ({
			kind: c.kind,
			value: c.value,
			matchesAtCapture: c.matches ?? null,
			matchesNow: isolated ? null : countSelector(root, c.value),
		}));
	}
	function candidateMdLines(candidates, status, indent) {
		if (!candidates?.length || (status !== 'missing' && status !== 'ambiguous')) return [];
		return candidates.map(c => indent + 'Candidate [' + c.kind + ']: ' + mdInline(c.value) +
			' (matches now: ' + (c.matchesNow == null ? 'not evaluated' : c.matchesNow) + ')');
	}

	function annotationView(a) {
		const src = a.source || null;
		const editorUrl = src?.ref ? editorUrlFor(src.file, src.line, src.column) : null;
		// Ambiguity belongs to the document the selector was captured in, not to
		// whichever document happens to be current at export time.
		const selectorStatus = refSelectorStatus(a, a.framePath);
		const ambiguous = selectorStatus === 'ambiguous';
		const candidates = refCandidates(a, a.framePath);
		const d = a.destination;
		const memberViews = (a.targets || []).map(t => ({
			label: compactRefLabel(t),
			where: compactAncestorChain(t.selector, WHERE_SEGMENTS_MEMBER),
			selectorStatus: refSelectorStatus(t, t.framePath),
			candidates: refCandidates(t, t.framePath),
			frame: compactFramePath(t.framePath),
			sourceRef: t.source?.ref || null,
			component: componentTrail(t.source),
			editorUrl: t.source?.ref ? editorUrlFor(t.source.file, t.source.line, t.source.column) : null,
			looks: t.looks || null
		}));
		return {
			label: targetLabel(a),
			where: compactAncestorChain(a.selector),
			frame: compactFramePath(a.framePath),
			sourceRef: src?.ref || null,
			sourceStatus: src?.status || null,
			viaAncestor: !!src?.viaAncestor,
			component: componentTrail(src),
			editorUrl,
			ambiguous,
			selectorStatus,
			candidates,
			looks: annotationLooks(a),
			destination: d ? {
				where: compactAncestorChain(d.selector, WHERE_SEGMENTS_MEMBER),
				selectorStatus: refSelectorStatus(d, d.framePath),
				candidates: refCandidates(d, d.framePath),
				frame: compactFramePath(d.framePath),
				sourceRef: d.source?.ref || null,
				component: componentTrail(d.source),
				looks: d.looks || null
			} : null,
			members: memberViews
		};
	}

	function routeFromUrl(url) {
		try { const u = sanitizeUrlObject(new URL(url, location.href)); return u.pathname + u.search; } catch { return scrubRawUrl(String(url || '')); }
	}

	function getViewport() {
		return { w: innerWidth, h: innerHeight, dpr: Math.round((devicePixelRatio || 1) * 100) / 100 };
	}

	function targetLabel(a) {
		const text = (a.text || '').trim().replace(/\s+/g, ' ');
		if (text) return text.length > 48 ? text.slice(0, 48) + '\u2026' : text;
		const leaf = (a.selector || '').split(' > ').pop() || a.tag || 'element';
		const stripped = stripScopeHashes(leaf) || leaf;
		const href = a.href || (stripped.match(/\[href="([^"]+)"\]/)?.[1]);
		if (href) { const slug = String(href).split('?')[0].split('/').filter(Boolean).pop(); if (slug) return slug; }
		return stripped;
	}

	// Live element → short label (popover chrome).
	function compactLabel(el) {
		return shortLabel(el.tagName.toLowerCase(), el.id, getA11y(el)?.name, getTextSnippet(el));
	}

	function positionalLabel(el) {
		let n = 1;
		for (let prev = el.previousElementSibling; prev; prev = prev.previousElementSibling) {
			if (prev.tagName === el.tagName) n++;
		}
		return el.tagName.toLowerCase() + ':nth-of-type(' + n + ')';
	}

	function frameDocumentFor(path) {
		let ownerDoc = document;
		for (const frameRef of Array.isArray(path) ? path : []) {
			let frame;
			try { frame = ownerDoc.querySelector(frameRef.selector); } catch { return null; }
			if (!frame) return null;
			try { ownerDoc = frame.contentDocument; } catch { return null; }
			if (!ownerDoc) return null;
		}
		return ownerDoc;
	}

	function resolveStoredMember(ref) {
		if (!ref?.selector) return null;
		const ownerDoc = frameDocumentFor(ref.framePath);
		if (!ownerDoc) return null;
		try {
			const found = ownerDoc.querySelectorAll(ref.selector);
			// First-match resolution can silently retarget an annotation to an
			// unrelated sibling after an SPA re-render.
			if (found.length !== 1) return null;
			const el = found[0];
			if (ref.tag && el.tagName.toLowerCase() !== String(ref.tag).toLowerCase()) return null;
			const normalize = (s) => String(s || '').trim().replace(/\s+/g, ' ').slice(0, 24);
			const storedText = normalize(ref.text), liveText = normalize(el.textContent);
			if (storedText && liveText && !liveText.includes(storedText) && !storedText.includes(liveText)) return null;
			return el;
		} catch { return null; }
	}

	// Stored target/destination record → short label (exports). Same shape of output,
	// but reads a plain object rather than a live node.
	function compactRefLabel(t) {
		const leaf = (t.selector || '').split(' > ').pop() || '';
		const tag = t.tag || leaf.match(/^[a-z0-9-]+/i)?.[0] || 'element';
		const id = t.domId || (leaf.match(/#([\w-]+)/)?.[1]);
		return shortLabel(tag, id, t.a11y?.name, t.text);
	}

	function shortLabel(tag, id, name, text) {
		const base = tag + (id ? '#' + id : '');
		if (name) return base + ' "' + name.slice(0, 30) + '"';
		const t = (text || '').trim().replace(/\s+/g, ' ');
		if (t && t.length <= 30) return base + ' "' + t + '"';
		return base;
	}

	function extractHints(a) {
		const hints = [];
		const sel = a.selector || '';
		const text = (a.text || '').trim().replace(/\s+/g, ' ');
		if (text) hints.push({ key: 'Text', value: '"' + (text.length > 100 ? text.slice(0, 100) + '\u2026' : text) + '"' });
		// Prefer the values captured at selection time; the selector-string regexes
		// are only a fallback for records saved before these fields existed.
		const href = a.href || (sel.match(/\[href="([^"]+)"\]/)?.[1]);
		if (href) hints.push({ key: 'Href', value: scrubRawUrl(String(href)).split('?')[0] });
		const placeholder = a.placeholder || (sel.match(/\[placeholder="([^"]+)"\]/)?.[1]);
		if (placeholder) hints.push({ key: 'Placeholder', value: '"' + placeholder + '"' });
		const name = a.name || (sel.match(/\[name="([^"]+)"\]/)?.[1]);
		if (name) hints.push({ key: 'Name', value: '"' + name + '"' });
		return hints;
	}

	function shortSelector(a) {
		if (!a.selector) return a.tag || 'general';
		const leaf = a.selector.split(' > ').pop() || a.tag || '';
		return stripScopeHashes(leaf) || leaf || a.tag || 'general';
	}

	// Canonical page identity used for both stored provenance and same-page
	// safety checks. Query strings are dropped: they routinely carry SSO/reset
	// tokens and SPA filter churn, and never identify a screen on their own.
	function pageKey(value) {
		try {
			const u = new URL(value, location.href);
			u.search = '';
			return u.origin + u.pathname + u.hash;
		} catch { return String(value || ''); }
	}

	// A hash router's route looks like `#/…` or `#!…`; a plain `#anchor` does not
	// swap views and must not destroy an unsaved draft.
	function looksLikeRouteHash(hash) {
		const h = String(hash || '').replace(/^#/, '');
		return !!(h && (h[0] === '/' || h[0] === '!' || h.includes('/')));
	}

	// Keep useful repro context (?tab=, ?view=) but strip credential-like params,
	// which otherwise get pasted into tickets from SSO/reset callbacks. Applied
	// at capture AND at export: stored rows are never rewritten on load, so a
	// row saved before a rule existed must still not leak when exported.
	const TOKEN_PARAM_RE = /(token|auth|key|secret|code|session|sig|password|passwd|pwd|pass|access|jwt|otp|ticket|credential|bearer)/i;
	function stripTokenParams(search) {
		if (!search) return '';
		const params = new URLSearchParams(search);
		for (const name of [...params.keys()]) if (TOKEN_PARAM_RE.test(name)) params.delete(name);
		const s = params.toString();
		return s ? '?' + s : '';
	}
	// One URL-privacy authority for capture and every export surface: drop
	// userinfo, filter credential-like search params, and handle the fragment
	// (route-like fragments keep their shape with token params filtered;
	// other fragments are dropped).
	function sanitizeUrlObject(u) {
		u.username = '';
		u.password = '';
		if (u.search) u.search = stripTokenParams(u.search);
		if (u.hash) {
			if (looksLikeRouteHash(u.hash)) {
				const q = u.hash.indexOf('?');
				if (q >= 0) u.hash = u.hash.slice(0, q) + stripTokenParams(u.hash.slice(q));
			} else u.hash = '';
		}
		return u;
	}
	// Malformed-URL fallback: the raw string still gets the same treatment
	// (userinfo removed, token values redacted, non-route fragment dropped)
	// instead of leaking verbatim.
	function scrubRawUrl(value) {
		let out = String(value || '').replace(/\/\/[^\/@\s]*@/, '//');
		out = out.replace(new RegExp('([?&](?:' + TOKEN_PARAM_RE.source + ')=)[^&#\\s]*', 'gi'), '$1[redacted]');
		const hi = out.indexOf('#');
		if (hi >= 0 && !looksLikeRouteHash(out.slice(hi))) out = out.slice(0, hi);
		return out;
	}
	function safeUrl(value) {
		try { return sanitizeUrlObject(new URL(value, location.href)).href; }
		catch { return scrubRawUrl(String(value || '')); }
	}

	// One-line, single-line sanitizer for every page-derived string that is
	// interpolated into the human-readable export.
	function mdInline(value) {
		return stripBidi(String(value == null ? '' : value)).replace(/\s+/g, ' ').replace(/"/g, '\\"').trim();
	}
	// Continuation lines become blockquoted so a newline in page-controlled text
	// cannot forge a new heading or `Where:` line in the pasted ticket.
	function mdBlock(value) {
		return stripBidi(String(value == null ? '' : value)).split(/\r?\n/).map((line, i) => {
			if (i) return '> ' + line;
			// The first line is unquoted, so neutralize a leading markdown
			// construct (#, >, -, +, backtick, ordered-list marker): page text
			// must not be able to forge headings or lists in the pasted ticket.
			return line.replace(/^(\s*)([#>+\-`]|\d+\.)/, '$1\\$2');
		}).join('\n');
	}

	// Export-only secret scan (#81): safeUrl covers credentials in URLs, but
	// free text (comments, element text, titles, attribute values) can still
	// carry a leaked token into a pasted ticket. Conservative high-confidence
	// token shapes only, applied at export time; stored rows are never
	// rewritten and counts never include the secret itself.
	const SECRET_PATTERNS = [
		['private-key', /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g],
		['private-key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
		['bearer-token', /\bBearer\s+[A-Za-z0-9._~+/=-]{20,}/gi],
		['jwt', /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g],
		['github-token', /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/g],
		['api-key', /\bsk-(?:ant-|live-|test-)?[A-Za-z0-9_-]{20,}\b|\bsk_(?:live|test)_[A-Za-z0-9]{16,}\b|\brk_(?:live|test)_[A-Za-z0-9]{16,}\b/g],
		['aws-access-key', /\b(?:AKIA|ASIA|ABIA|ACCA)[0-9A-Z]{16}\b/g],
		['slack-token', /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g],
		['google-api-key', /\bAIza[0-9A-Za-z_-]{20,}\b/g],
	];
	function scanExportSecrets(text, counts) {
		let out = String(text == null ? '' : text);
		for (const [type, re] of SECRET_PATTERNS) {
			re.lastIndex = 0;
			out = out.replace(re, () => { counts[type] = (counts[type] || 0) + 1; return '[redacted:' + type + ']'; });
		}
		return out;
	}
	function exportSecretTotal(counts) {
		return Object.values(counts).reduce((n, c) => n + c, 0);
	}
	function scanSecretsDeep(value, counts) {
		if (typeof value === 'string') return scanExportSecrets(value, counts);
		if (Array.isArray(value)) return value.map(v => scanSecretsDeep(v, counts));
		if (isPlainObject(value)) {
			const o = {};
			for (const k of Object.keys(value)) o[scanExportSecrets(k, counts)] = scanSecretsDeep(value[k], counts);
			return o;
		}
		return value;
	}

	// Stable ids let two tabs reconcile their copies instead of overwriting a
	// whole-array snapshot. `crypto.randomUUID` is absent on insecure origins,
	// so keep a bounded fallback.
	function annotationId() {
		try { if (globalThis.crypto?.randomUUID) return crypto.randomUUID(); } catch {}
		return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
	}

	// Legacy (pre-envelope) rows have no id. Derive one deterministically from
	// the fields that identify the target so a reconcile cannot mint a new id
	// and duplicate the record on every save.
	function legacyStoredId(row) {
		const basis = JSON.stringify([row.selector, row.tag, row.url, row.text]);
		let h = 2166136261;
		for (let i = 0; i < basis.length; i++) { h ^= basis.charCodeAt(i); h = Math.imul(h, 16777619); }
		return 'legacy-' + (h >>> 0).toString(36);
	}

	function makeAnnotation(data, stored = false) {
		const storedId = stored && typeof data.id === 'string' && data.id ? data.id : legacyStoredId(data);
		const pageMeta = stored ? sanitizePageMeta(data.pageMeta) : (data.pageMeta !== undefined ? sanitizePageMeta(data.pageMeta) : collectPageMetadata());
		const pageVersion = stored
			? (storedString(data.pageVersion) || null)
			: (storedString(data.pageVersion) || pageVersionInfo(pageMeta)?.value || null);
		const rec = {
			// Stored rows keep their identity; only a fresh capture mints a
			// random id/ts. An id-less legacy row gets a deterministic one.
			id: stored ? storedId : (data.id || annotationId()),
			ts: stored ? (Number.isFinite(data.ts) ? data.ts : 0) : (data.ts || Date.now()),
			selector: data.selector || '(general)',
			selectorCandidates: data.selectorCandidates || null,
			framePath: Array.isArray(data.framePath) ? data.framePath : null,
			tag: data.tag || 'general',
			text: stripBidi(data.text || ''),
			styles: data.styles || null,
			rect: data.rect || null,
			url: data.url || safeUrl(location.href),
			pageTitle: data.pageTitle || null,
			pageMeta,
			pageVersion,
			inShadowRoot: !!data.inShadowRoot,
			shadowHost: data.shadowHost || null,
			comment: stripBidi(data.comment || ''),
			category: data.category || 'general',
			adjustedStyles: data.adjustedStyles || null,
			styleRestore: data.styleRestore || null,
			source: data.source || null,
			a11y: data.a11y || null,
			looks: data.looks || null,
			// Raw attributes let labels and JSON hints avoid re-parsing escaped
			// selectors; without persisting them the primary target falls back.
			href: data.href || null,
			placeholder: data.placeholder || null,
			name: data.name || null,
			domId: data.domId || null,
			destination: data.destination || null,
			targets: data.targets || null
		};
		// Unknown fields on a stored row belong to a newer build: carry them
		// through saves instead of silently stripping them (#81).
		if (stored) preserveUnknownFields(rec, data);
		return rec;
	}

	// --- Export: v5 format (text-first, Tweak: block, compact group refs) ---
	function toMarkdown(items) {
		if (!items.length) return '';
		const lines = [];
		const pageUrl = items[0].url || location.href;
		const vp = getViewport();
		const liveMeta = collectPageMetadata();
		const snapshots = items.map(a => pageMetaSnapshot(a, liveMeta));
		lines.push('# Feedback \u2014 ' + mdInline(document.title));
		lines.push('Page: ' + mdInline(safeUrl(pageUrl)));
		lines.push('Env: ' + vp.w + '\u00d7' + vp.h + ' \u00b7 ' + getBrowserInfo().label);
		if (snapshots[0].version) lines.push('Version: ' + mdInline(snapshots[0].version));
		for (const extra of snapshots[0].extra) lines.push('Meta: ' + mdInline(extra.name) + '=' + mdInline(extra.value));
		lines.push('Legend: \u2192 = destination, Group: = other selected elements, \u26a0 = selector matches multiple elements');
		lines.push('');
		for (let i = 0; i < items.length; i++) {
			const a = items[i];
			const v = annotationView(a);
			const cat = (a.category || 'general').toUpperCase();
			// One header per page: a batch collected across routes must not attribute
			// every later item to the first page's URL.
			if (i > 0 && a.url && a.url !== items[i - 1].url) lines.push('Page: ' + mdInline(safeUrl(a.url)));
			// A batch collected across builds keeps each item's own build stamp.
			if (i > 0 && snapshots[i].version !== snapshots[i - 1].version) {
				if (snapshots[i].version) lines.push('Version: ' + mdInline(snapshots[i].version));
			}
			if (i > 0 && JSON.stringify(snapshots[i].extra) !== JSON.stringify(snapshots[i - 1].extra)) {
				for (const extra of snapshots[i].extra) lines.push('Meta: ' + mdInline(extra.name) + '=' + mdInline(extra.value));
			}
			lines.push('## ' + (i + 1) + '. [' + mdInline(cat) + '] ' + mdInline(v.label));
			if (a.text) lines.push(mdBlock('> ' + a.text));
			if (a.comment) lines.push(mdBlock(a.comment));
			if (v.sourceRef) {
				lines.push('Source: ' + mdInline(v.sourceRef) + (v.viaAncestor ? ' (nearest ancestor with source)' : ''));
				if (v.component) lines.push('Component: ' + mdInline(v.component));
				if (v.editorUrl) lines.push('Open: ' + v.editorUrl);
			} else if (v.sourceStatus === 'svelte-production-build') {
				lines.push('Source: unavailable \u2014 Svelte production build (dev mode required for file mapping)');
			}
			if (a.a11y) {
				const bits = [];
				if (a.a11y.role) bits.push('role=' + mdInline(a.a11y.role));
				if (a.a11y.name) bits.push('name="' + mdInline(a.a11y.name) + '"');
				if (a.a11y.testId) bits.push('testid=' + mdInline(a.a11y.testId));
				if (a.a11y.level) bits.push('level=' + mdInline(a.a11y.level));
				if (a.a11y.description) bits.push('description="' + mdInline(a.a11y.description) + '"');
				if (a.a11y.states) bits.push('state=' + Object.entries(a.a11y.states).map(([key, value]) => key + ':' + value).join(','));
				if (bits.length) lines.push('A11y: ' + bits.join(' '));
			}
			if (v.looks) lines.push('Looks: ' + mdInline(formatLooks(v.looks)));
			if (v.ambiguous) lines.push('⚠ Selector matches multiple elements right now — it may drift');
			lines.push(...candidateMdLines(v.candidates, v.selectorStatus, ''));
			if (v.where) lines.push('Where: ' + (a.inShadowRoot ? '(inside shadow root of <' + mdInline(a.shadowHost || 'host') + '>) ' : '') + mdInline(v.where));
			if (v.frame) lines.push('Frame: ' + v.frame);
			if (a.rect) lines.push('Rect: ' + a.rect.width + '\u00d7' + a.rect.height);
			if (v.destination) {
				const d = a.destination;
				const dv = v.destination;
				lines.push('\u2192 Destination: ' + mdInline(dv.where || d.selector));
				if (dv.frame) lines.push('  Frame: ' + mdInline(dv.frame));
				if (d.text) lines.push('  Text: \u201c' + mdInline(d.text) + '\u201d');
				if (d.a11y?.name) lines.push('  A11y: name="' + mdInline(d.a11y.name) + '"');
				if (dv.sourceRef) {
					lines.push('  Source: ' + mdInline(dv.sourceRef));
					if (dv.component) lines.push('  Component: ' + mdInline(dv.component));
				}
				if (dv.looks) lines.push('  Looks: ' + mdInline(formatLooks(dv.looks)));
				lines.push(...candidateMdLines(dv.candidates, dv.selectorStatus, '  '));
			}
			// Every selected element is actionable, so each one gets its own line with
			// the selector a developer would need — not just a label.
			if (v.members.length) {
				lines.push('Group: ' + (v.members.length + 1) + ' elements (this + ' + v.members.length + ')');
				v.members.forEach((mv, mi) => {
					const t = a.targets[mi];
					lines.push('  • ' + mdInline(mv.label));
					// The label already carries short text; only spell it out when it
					// was too long to fit and got dropped.
					const txt = (t.text || '').trim().replace(/\s+/g, ' ');
					if (txt && !mv.label.includes('"' + txt + '"')) {
						lines.push('    Text: “' + mdInline(txt.length > 80 ? txt.slice(0, 80) + '…' : txt) + '”');
					}
					if (mv.where) lines.push('    Where: ' + mdInline(mv.where));
					if (mv.frame) lines.push('    Frame: ' + mdInline(mv.frame));
					if (mv.sourceRef) {
						lines.push('    Source: ' + mdInline(mv.sourceRef));
						if (mv.component) lines.push('    Component: ' + mdInline(mv.component));
						if (mv.editorUrl) lines.push('    Open: ' + mv.editorUrl);
					}
					if (mv.looks) lines.push('    Looks: ' + mdInline(formatLooks(mv.looks)));
					lines.push(...candidateMdLines(mv.candidates, mv.selectorStatus, '    '));
				});
			}
			if (a.adjustedStyles && Object.keys(a.adjustedStyles).length) {
				lines.push(a.targets?.length ? 'Tweak (all ' + (a.targets.length + 1) + ' elements):' : 'Tweak:');
				for (const k in a.adjustedStyles) lines.push('  ' + mdInline(k) + ': ' + mdInline(a.adjustedStyles[k]) + ';');
			}
			if (i < items.length - 1) lines.push('');
		}
		const counts = {};
		const scanned = scanExportSecrets(lines.join('\n'), counts);
		const total = exportSecretTotal(counts);
		if (!total) return scanned;
		const outLines = scanned.split('\n');
		const legendAt = outLines.findIndex(l => l.startsWith('Legend:'));
		outLines.splice(legendAt >= 0 ? legendAt + 1 : 1, 0,
			'Redactions: ' + total + ' secret-like token(s) stripped from exported text');
		return outLines.join('\n');
	}

	function jsonItem(a, v, pageUrl, liveMeta) {
		const metaSnapshot = pageMetaSnapshot(a, liveMeta);
		const item = {
			id: a.id || null,
			ts: a.ts || null,
			// Export-time sanitisation: stored rows keep their originals, but
			// nothing exported carries credentials (see safeUrl).
			url: a.url ? safeUrl(a.url) : null,
			pageTitle: a.pageTitle || null,
			route: routeFromUrl(a.url || pageUrl),
			category: a.category || 'general',
			comment: a.comment,
			text: a.text || null,
			label: v.label,
			source: sourceForJSON(a.source),
			editorUrl: v.editorUrl,
			a11y: a.a11y || null,
			selector: a.selector || null,
			framePath: a.framePath || null,
			where: v.where || null,
			tag: a.tag || null,
			rect: a.rect || null,
			looks: v.looks,
			adjustedStyles: a.adjustedStyles || null,
			styleRestore: a.styleRestore || null,
			selectorAmbiguous: v.ambiguous,
			selectorStatus: v.selectorStatus || null,
			selectorCandidates: v.candidates || null,
			destination: a.destination ? {
				selector: a.destination.selector,
				framePath: a.destination.framePath || null,
				tag: a.destination.tag || null,
				text: a.destination.text || null,
				a11y: a.destination.a11y,
				source: sourceForJSON(a.destination.source),
				looks: a.destination.looks || null,
				where: v.destination.where || null,
				selectorStatus: v.destination.selectorStatus || null,
				selectorCandidates: v.destination.candidates || null
			} : null,
			groupSize: v.members.length ? v.members.length + 1 : 1,
			targets: a.targets ? a.targets.map((t, i) => ({
				selector: t.selector,
				framePath: t.framePath || null,
				tag: t.tag || null,
				text: t.text || null,
				a11y: t.a11y || null,
				where: v.members[i].where || null,
				selectorStatus: v.members[i].selectorStatus || null,
				selectorCandidates: v.members[i].candidates || null,
				rect: t.rect || null,
				source: sourceForJSON(t.source),
				editorUrl: v.members[i].editorUrl,
				looks: t.looks || null
			})) : null,
			hints: extractHints(a)
		};
		if (metaSnapshot.version) item.version = metaSnapshot.version;
		if (metaSnapshot.meta) item.metadata = metaSnapshot.meta;
		return item;
	}

	function toFeedbackJSON(items) {
		const bi = getBrowserInfo();
		const vp = getViewport();
		const pageUrl = items[0]?.url || location.href;
		const liveMeta = collectPageMetadata();
		const pageInfo = pageMetaSnapshot(null, liveMeta);
		const session = {
			pageTitle: document.title,
			url: safeUrl(pageUrl),
			route: routeFromUrl(pageUrl),
			viewport: vp,
			browser: bi.browser,
			os: bi.os
		};
		if (pageInfo.version) session.version = pageInfo.version;
		if (pageInfo.meta) session.metadata = pageInfo.meta;
		const payload = {
			session,
			items: items.map(a => jsonItem(a, annotationView(a), pageUrl, liveMeta))
		};
		const counts = {};
		const scanned = scanSecretsDeep(payload, counts);
		const total = exportSecretTotal(counts);
		if (total) scanned.redactions = { secrets: total, byType: counts };
		return scanned;
	}

	function fallbackCopy(text) {
		try {
			const ta = document.createElement('textarea');
			ta.value = text;
			ta.style.cssText = 'position:fixed;left:-9999px;top:0';
			ta.setAttribute('readonly', '');
			(document.body || document.documentElement).appendChild(ta);
			ta.select();
			let ok = false;
			try { ok = document.execCommand('copy') === true; } catch {}
			ta.remove();
			if (ok) showToast('Copied');
			return ok;
		} catch {
			return false;
		}
	}

	// Resolves to whether the text actually reached the clipboard. Destructive
	// actions must wait for this instead of assuming success.
	function copyText(text) {
		if (navigator.clipboard?.writeText) {
			return navigator.clipboard.writeText(text)
				.then(() => { showToast('Copied'); return true; })
				.catch(() => fallbackCopy(text));
		}
		return Promise.resolve(fallbackCopy(text));
	}

	// Installs from before v5.14 saved a bare array under this key — keep
	// reading it so an upgrade's first save doesn't overwrite their
	// annotations; the save itself re-emits the envelope.
	function annotationRowsFromPayload(parsed) {
		if (Array.isArray(parsed)) return parsed;
		return parsed && typeof parsed === 'object' ? parsed.annotations : null;
	}

	// Bidi embedding/override controls never survive into a record: they make
	// exported text visually spoofable (Trojan-Source shaped) while remaining
	// invisible in most renderers. Ordinary RTL marks (LRM/RLM) are kept.
	const BIDI_CONTROL_RE = /[\u202A-\u202E\u2066-\u2069]/g;
	function stripBidi(value) {
		return typeof value === 'string' ? value.replace(BIDI_CONTROL_RE, '') : value;
	}
	function isPlainObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
	function storedString(v) { return v == null ? undefined : stripBidi(typeof v === 'string' ? v : String(v)); }
	const CANDIDATE_KINDS = new Set(['testid', 'id', 'attr', 'leaf', 'chain', 'positional']);
	function sanitizeCandidates(v) {
		if (!Array.isArray(v)) return null;
		const out = [];
		for (const c of v) {
			if (out.length >= 6 || !isPlainObject(c) || !CANDIDATE_KINDS.has(c.kind)) continue;
			if (typeof c.value !== 'string' || !c.value || c.value.length > 320) continue;
			out.push({ kind: c.kind, value: stripBidi(c.value), matches: Number.isFinite(c.matches) ? Math.max(0, Math.round(c.matches)) : 0 });
		}
		return out.length ? out : null;
	}
	function sanitizeRefObject(t) {
		if (!isPlainObject(t) || typeof t.selector !== 'string') return null;
		return { ...t, selector: stripBidi(t.selector), framePath: sanitizeFramePath(t.framePath), selectorCandidates: sanitizeCandidates(t.selectorCandidates), tag: storedString(t.tag), text: storedString(t.text), href: storedString(t.href), placeholder: storedString(t.placeholder), name: storedString(t.name), domId: storedString(t.domId), a11y: isPlainObject(t.a11y) ? t.a11y : null, source: isPlainObject(t.source) ? t.source : null, looks: isPlainObject(t.looks) ? t.looks : null, rect: isPlainObject(t.rect) ? t.rect : null };
	}
	function sanitizeFramePath(v) {
		if (!Array.isArray(v)) return null;
		return v.filter(f => isPlainObject(f) && typeof f.selector === 'string').map(f => ({ selector: stripBidi(f.selector) }));
	}
	const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
	function cleanUnknownValue(v, depth) {
		if (typeof v === 'string') return stripBidi(v);
		if (Array.isArray(v)) return depth >= 8 ? v : v.map(x => cleanUnknownValue(x, depth + 1));
		if (isPlainObject(v)) {
			if (depth >= 8) return v;
			const o = {};
			for (const k of Object.keys(v)) if (!DANGEROUS_KEYS.has(k)) o[k] = cleanUnknownValue(v[k], depth + 1);
			return o;
		}
		return v;
	}
	function preserveUnknownFields(target, source) {
		if (!isPlainObject(source)) return;
		for (const k of Object.keys(source)) {
			if (k in target || DANGEROUS_KEYS.has(k)) continue;
			target[k] = cleanUnknownValue(source[k], 0);
		}
	}
	// Validate one stored row's SHAPES before makeAnnotation copies them:
	// wrong-typed containers (targets as a string, adjustedStyles as a list)
	// otherwise crash panel render and both exporters with no error shown.
	// Scalars coerce (display-faithful), containers that can't be trusted are
	// dropped to null (makeAnnotation defaults), and non-object rows are
	// skipped entirely. Returns null for a row to skip.
	function sanitizeStoredRow(row) {
		if (!isPlainObject(row)) return null;
		const out = { ...row };
		for (const f of ['selector', 'tag', 'text', 'url', 'pageTitle', 'pageVersion', 'shadowHost', 'comment', 'category', 'href', 'placeholder', 'name', 'domId']) {
			if (f in out) out[f] = storedString(out[f]);
		}
		out.pageMeta = sanitizePageMeta(row.pageMeta);
		out.framePath = sanitizeFramePath(row.framePath);
		out.selectorCandidates = sanitizeCandidates(row.selectorCandidates);
		out.targets = Array.isArray(row.targets) ? row.targets.map(sanitizeRefObject).filter(Boolean) : null;
		out.destination = isPlainObject(row.destination) ? sanitizeRefObject(row.destination) : null;
		out.adjustedStyles = isPlainObject(row.adjustedStyles)
			? Object.fromEntries(Object.entries(row.adjustedStyles).filter(([, v]) => v != null).map(([k, v]) => [k, typeof v === 'string' ? stripBidi(v) : String(v)]))
			: null;
		out.styleRestore = isPlainObject(row.styleRestore) && Array.isArray(row.styleRestore.targets)
			? { ...row.styleRestore, targets: row.styleRestore.targets.filter(t => isPlainObject(t) && typeof t.selector === 'string') }
			: null;
		for (const f of ['styles', 'rect', 'source', 'a11y', 'looks']) if (f in out) out[f] = isPlainObject(out[f]) ? out[f] : null;
		return out;
	}
	// One corrupt row shouldn't take the whole history down with it: keep the
	// well-formed objects and let makeAnnotation fill in any missing fields.
	// Returns the number of skipped rows so callers can preserve the raw blob.
	function hydrateAnnotations(rows) {
		if (!Array.isArray(rows)) return 0;
		let skipped = 0;
		annotations = rows.map(row => {
			const clean = sanitizeStoredRow(row);
			if (!clean) { skipped++; return null; }
			return makeAnnotation(clean, true);
		}).filter(Boolean);
		return skipped;
	}

	const DELETED_MAX = 200;
	let deletedIds = new Set();
	let corruptBackedUp = false;
	let storageUnavailable = false;
	let storageWarningShown = false;
	// Storage schema guard (#81): envelope schemaVersion, missing means 1
	// (every pre-guard install). A newer major loads export-only/read-only:
	// old code must never overwrite or field-strip data it cannot understand.
	const SCHEMA_VERSION = 1;
	let schemaReadOnly = false;
	let schemaWarningShown = false;
	let envelopeExtra = {};
	function enterSchemaReadOnly(version) {
		schemaReadOnly = true;
		if (!schemaWarningShown) {
			schemaWarningShown = true;
			showToast('Saved data uses a newer format (v' + version + ') \u2014 read-only; update Rapid Feedback to edit', 'error');
		}
	}
	function applyStoredMeta(stored) {
		if (!stored) return;
		if (isPlainObject(stored.extra)) envelopeExtra = stored.extra;
		if (stored.schemaVersion > SCHEMA_VERSION) enterSchemaReadOnly(stored.schemaVersion);
	}

	// Parsing is separate from reading so a cross-tab `storage` event can use its
	// own newValue instead of re-reading (and so both paths recover corruption).
	function parseStored(raw) {
		if (!raw) return null;
		try {
			const parsed = JSON.parse(raw);
			const rows = annotationRowsFromPayload(parsed);
			if (!Array.isArray(rows)) return null;
			const isEnvelope = isPlainObject(parsed);
			const extra = {};
			if (isEnvelope) {
				for (const k of Object.keys(parsed)) {
					if (k === 'annotations' || k === 'deleted' || k === 'schemaVersion' || DANGEROUS_KEYS.has(k)) continue;
					extra[k] = parsed[k];
				}
			}
			const v = isEnvelope ? parsed.schemaVersion : undefined;
			return {
				rows,
				deleted: Array.isArray(parsed?.deleted) ? parsed.deleted : [],
				schemaVersion: Number.isFinite(v) ? v : 1,
				extra,
			};
		} catch { return null; }
	}

	function storedPayload() {
		let raw = null;
		try { raw = localStorage.getItem(STORAGE_KEY); }
		catch { storageUnavailable = true; return null; }
		return parseStored(raw);
	}

	// One recovery authority for boot and cross-tab reads: keep a copy of a blob
	// we could not parse, once, and say so honestly.
	function recoverCorrupt(raw) {
		if (!raw || corruptBackedUp) return;
		try {
			localStorage.setItem(STORAGE_KEY + '.corrupt', raw);
			corruptBackedUp = true;
			showToast('Saved data unreadable — recovery copy kept', 'error');
		} catch {
			// Quota exhaustion is itself a common cause of corruption; never claim
			// a recovery copy that could not be written. Allow a later retry.
			showToast('Saved data unreadable — recovery copy could not be kept', 'error');
		}
	}

	// Session draft recovery (#81 item 2): a dirty popover draft is mirrored
	// to sessionStorage (per-tab scratch state, never merged) so a reload or
	// crash mid-comment is recoverable from the FAB — never auto-opened.
	// Cleared on Submit/Cut/Cancel; a fresh popover supersedes a pending
	// recovery. Style values restore as form state only: syncSelection does
	// not replay uncommitted tweaks onto the page for a recovered draft.
	const DRAFT_KEY = 'scope_feedback_draft';
	const DRAFT_MAX_AGE_MS = 24 * 60 * 60 * 1000;
	let draftPending = false;
	let recoveredDraft = null;
	let draftPersistHook = null;
	let draftSaveTimer = null;
	function clearStoredDraft() {
		draftPending = false;
		recoveredDraft = null;
		try { sessionStorage.removeItem(DRAFT_KEY); } catch {}
	}
	function validateDraftShape(d) {
		if (!isPlainObject(d) || d.v !== 1 || !Number.isFinite(d.ts) || Date.now() - d.ts > DRAFT_MAX_AGE_MS) return null;
		if (typeof d.url !== 'string' || !d.url) return null;
		const primary = sanitizeRefObject(d.primary);
		if (!primary) return null;
		const cleanRefList = (v) => Array.isArray(v) ? v.slice(0, 50).map(sanitizeRefObject).filter(Boolean) : [];
		const cleanStyles = {};
		if (isPlainObject(d.adjustedStyles)) {
			for (const [k, v] of Object.entries(d.adjustedStyles)) {
				if (Object.keys(cleanStyles).length >= 30 || typeof k !== 'string' || k.length > 64 || typeof v !== 'string' || v.length > 200) continue;
				cleanStyles[k] = stripBidi(v);
			}
		}
		return {
			v: 1, ts: d.ts, url: safeUrl(d.url), primary,
			members: cleanRefList(d.members), missingMembers: cleanRefList(d.missingMembers),
			destination: sanitizeRefObject(d.destination),
			comment: stripBidi(typeof d.comment === 'string' ? d.comment.slice(0, 20000) : ''),
			category: stripBidi(typeof d.category === 'string' ? d.category.slice(0, 32) : 'general'),
			adjustedStyles: cleanStyles,
		};
	}
	function loadRecoveredDraft() {
		draftPending = false;
		recoveredDraft = null;
		try {
			const raw = sessionStorage.getItem(DRAFT_KEY);
			if (!raw) return null;
			const clean = validateDraftShape(JSON.parse(raw));
			if (!clean || pageKey(clean.url) !== pageKey(location.href)) { clearStoredDraft(); return null; }
			recoveredDraft = clean;
			draftPending = true;
			return clean;
		} catch {
			try { sessionStorage.removeItem(DRAFT_KEY); } catch {}
			return null;
		}
	}
	function writeStoredDraft(draft) {
		try {
			sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
			draftPending = true;
		} catch {}
	}
	function restoreDraft() {
		const draft = recoveredDraft || loadRecoveredDraft();
		if (!draft) return;
		const primaryEl = resolveStoredMember(draft.primary);
		if (!primaryEl) {
			showToast('Draft element is no longer on this page \u2014 open the panel to discard the draft', 'error');
			openPanel();
			return;
		}
		const found = [];
		const missing = [];
		for (const ref of draft.members) {
			const el = resolveStoredMember(ref);
			if (el) found.push(el); else missing.push(ref);
		}
		clearStoredDraft();
		showPopover(primaryEl, capturableEl(primaryEl).data, {
			comment: draft.comment, category: draft.category, adjustedStyles: draft.adjustedStyles,
			destination: draft.destination, members: [primaryEl, ...found], missingMembers: missing,
			recoveredDraft: true,
		});
		announceState('Recovered unsaved draft');
		syncFabPresentation();
	}

	function load() {
		let rawStored = null;
		try { rawStored = localStorage.getItem(STORAGE_KEY); }
		catch { storageUnavailable = true; return; }
		const stored = parseStored(rawStored);
		if (!stored) {
			// A truncated/quota-corrupted blob used to be read as an empty session
			// and then silently overwritten. Keep a recovery copy first — but an
			// empty store is not corruption.
			recoverCorrupt(rawStored);
			return;
		}
		applyStoredMeta(stored);
		deletedIds = new Set(stored.deleted);
		// Rows we could not trust are excluded from the session, but the raw
		// blob is preserved before any later save overwrites it.
		if (hydrateAnnotations(stored.rows) > 0) recoverCorrupt(rawStored);
	}

	// Union this tab's copy with whatever is stored. Newest `ts` wins per id and
	// tombstones stay deleted, so a merge cannot resurrect another tab's delete.
	function reconcileStored(raw) {
		const stored = raw !== undefined ? parseStored(raw) : storedPayload();
		if (!stored) {
			if (raw) recoverCorrupt(raw);
			return;
		}
		applyStoredMeta(stored);
		const byId = new Map();
		for (const a of annotations) byId.set(a.id, a);
		let skippedRows = 0;
		for (const row of stored.rows) {
			const clean = sanitizeStoredRow(row);
			if (!clean) { skippedRows++; continue; }
			const a = makeAnnotation(clean, true);
			const current = byId.get(a.id);
			if (!current || (a.ts || 0) > (current.ts || 0)) byId.set(a.id, a);
		}
		if (skippedRows > 0) {
			let rawForBackup = raw;
			if (rawForBackup === undefined) { try { rawForBackup = localStorage.getItem(STORAGE_KEY); } catch { rawForBackup = null; } }
			recoverCorrupt(rawForBackup);
		}
		const dead = new Set([...deletedIds, ...stored.deleted]);
		annotations = [...byId.values()].filter(a => !dead.has(a.id));
		deletedIds = dead;
	}

	function markDeleted(rows) {
		for (const a of rows) if (a?.id) deletedIds.add(a.id);
	}

	// Returns whether the write actually reached storage; callers must not
	// announce "Saved" or close a draft on failure.
	function save(quietFail) {
		if (storageUnavailable) {
			if (!storageWarningShown) {
				storageWarningShown = true;
				showToast('Storage unavailable \u2014 session is in-memory only', 'error');
			}
			// In-memory session is the degraded mode here: report success so the
			// transactional commit keeps the change for this session instead of
			// rolling back every edit. (Quota failures below still roll back.)
			return true;
		}
		if (schemaReadOnly) {
			if (!quietFail) showToast('Saved data uses a newer format \u2014 update Rapid Feedback to edit', 'error');
			return false;
		}
		try {
			reconcileStored();
			if (schemaReadOnly) {
				if (!quietFail) showToast('Saved data uses a newer format \u2014 update Rapid Feedback to edit', 'error');
				return false;
			}
			localStorage.setItem(STORAGE_KEY, JSON.stringify({
				schemaVersion: SCHEMA_VERSION,
				...envelopeExtra,
				annotations,
				deleted: [...deletedIds].slice(-DELETED_MAX)
			}));
			return true;
		} catch {
			// quietFail lets a caller that will compose its own failure message
			// (popover Submit) avoid stacking a second generic toast on top.
			if (!quietFail) showToast('Could not save \u2014 storage full', 'error');
			return false;
		}
	}

	// One commit authority: every mutation is applied, written, and published to
	// the panel from here. `persist` is the same path plus an optional *earned*
	// success toast, so no caller can announce success after a failed write.
	// Transactional: when the write fails, the in-memory mutation rolls back
	// too. Without this, a failed delete resurrects on reload while looking
	// deleted for the session, and failed sends leave phantom cards that
	// were never persisted. The rollback restores the same annotation objects
	// (same identities, restored fields) so live references held by an open
	// popover still resolve after a failed save.
	function commit(mutator, opts) {
		if (schemaReadOnly) {
			if (!opts?.quietFail) showToast('Saved data uses a newer format \u2014 update Rapid Feedback to edit', 'error');
			if (panelRoot) renderPanel();
			return { ok: false, result: undefined, readOnly: true };
		}
		const snapshot = annotations.map(a => ({ ref: a, copy: { ...a } }));
		const deletedSnapshot = new Set(deletedIds);
		const result = mutator();
		const ok = save(opts?.quietFail);
		if (!ok) {
			annotations.length = 0;
			for (const { ref, copy } of snapshot) {
				for (const k of Object.keys(ref)) if (!(k in copy)) delete ref[k];
				Object.assign(ref, copy);
				annotations.push(ref);
			}
			deletedIds = deletedSnapshot;
		}
		if (panelRoot) renderPanel();
		return { ok, result };
	}

	function persist(fn, successMsg, opts) {
		const { ok } = commit(fn, opts);
		if (ok && successMsg) showToast(successMsg);
		return ok;
	}

	// Edits by stable id always advance ts, so a cross-tab newest-ts merge cannot
	// erase an inline comment that was just saved in another tab.
	function editAnnotationById(id, mutate, successMsg) {
		const row = annotations.find(a => a.id === id);
		if (!row) return false;
		return persist(() => {
			mutate(row);
			row.ts = Date.now();
		}, successMsg);
	}

	// The dragged popover position persists per origin so a reviewer who parks it
	// out of the way keeps that spot across reloads. Reset by Cancel/Esc.
	function loadPopoverOffset() {
		try {
			const raw = localStorage.getItem(POPOVER_OFFSET_KEY);
			if (!raw) return;
			const p = JSON.parse(raw);
			if (p && typeof p === 'object' && Number.isFinite(p.x) && Number.isFinite(p.y)) popoverOffset = { x: p.x, y: p.y };
		} catch {}
	}

	function savePopoverOffset() {
		try {
			if (popoverOffset) localStorage.setItem(POPOVER_OFFSET_KEY, JSON.stringify(popoverOffset));
			else localStorage.removeItem(POPOVER_OFFSET_KEY);
		} catch {}
	}

	// --- Shadow DOM helpers ---
	function createShadowRoot({ transient = false } = {}) {
		const host = document.createElement('div');
		// Chrome lives in its OWN top-layer popover so it paints above page dialogs
		// without ever becoming a fixed-positioned descendant of one (see raiseChrome).
		host.setAttribute('popover', 'manual');
		host.style.cssText = `all:initial;position:fixed;top:0;left:0;z-index:${Z.outline};pointer-events:none`;
		// Every piece of our own chrome carries this marker, so isRfChrome can reject
		// it by inspection rather than by keeping a list of hosts in sync.
		host.setAttribute(RF_CHROME_ATTR, '');
		if (transient) host.setAttribute('data-rf-transient', '1');
		try { Object.defineProperty(host, '__rfBootToken', { value: bootToken, configurable: false }); } catch {}
		chromeHosts.add(host);
		// Closed roots keep page scripts from reaching into the feedback UI — panel
		// comments are none of the host page's business. Everything that needs the
		// root later holds its own reference.
		const root = host.attachShadow({ mode: 'closed' });
		chromeRoots.set(host, root);
		// Restore the native target/composedPath inside our shadow root after the
		// window-capture presentation has passed page capture listeners: in a
		// closed shadow root, the capture-time snapshot omits inner shadow nodes,
		// so leaving the shadowed properties in place breaks in-shadow delegation.
		for (const type of EAT_TYPES) {
			root.addEventListener(type, (e) => {
				try { delete e.target; } catch {}
				try { delete e.composedPath; } catch {}
				for (const k of ['clientX', 'clientY', 'x', 'y', 'pageX', 'pageY', 'screenX', 'screenY']) { try { delete e[k]; } catch {} }
			}, { capture: true });
		}
		root.addEventListener('pointerdown', (e) => {
			try { const t = e.composedPath()[0]; if (t?.nodeType === 1) lastDownInner.set(root, { target: t, at: performance.now() }); } catch {}
		}, true);
		// Remember the last focused/hovered inner element per root so the
		// eat-and-replay handler can recover leave/out targets whose pointer
		// has already moved on (see rfInnerTarget).
		root.addEventListener('focusin', (e) => {
			try { const t = e.composedPath()[0]; if (t?.nodeType === 1) lastFocusedInner.set(root, t); } catch {}
		}, true);
		for (const hoverType of ['pointerover', 'mouseover']) {
			root.addEventListener(hoverType, (e) => {
				try { const t = e.composedPath()[0]; if (t?.nodeType === 1) lastPointerInner.set(root, t); } catch {}
			}, true);
		}
		// Absorb UI events at the host boundary in bubble phase so page bubble
		// listeners on <html>/document/window never see interactions in our UI.
		for (const type of ABSORB_BUBBLE_TYPES) {
			host.addEventListener(type, (e) => { e.stopPropagation(); });
		}
		// Direction inherits from the host page's <html dir>: our own `all:initial`
		// would otherwise pin every surface LTR on RTL pages (flex rows then
		// mirror for free; physical placement/docking stays deliberate).
		try { host.dir = document.documentElement.dir || ''; } catch {}
		// Hosted on <html>, not <body>: SPA frameworks routinely wipe body children
		// during hydration, and our chrome should survive that.
		hardenHost(host);
		document.documentElement.appendChild(host);
		raiseChrome(host);
		return { host, root };
	}

	// Page dialogs and popups live in the browser's top layer, above any z-index.
	// Hosting our chrome *inside* one (the v5.20 approach) wins paint order but
	// loses positioning: that element is often a containing block for fixed
	// children (transform/translate/filter, Safari's dialog handling), so every
	// viewport-relative outline, marker and popover coordinate is offset by its
	// origin. A popover of our own is above page chrome yet has no transformed
	// ancestor, so fixed descendants keep using viewport coordinates as-is.
	function raiseChrome(host, { force = false } = {}) {
		if (!host?.isConnected) return;
		try {
			// showPopover() on an already-showing popover is a no-op. A page modal
			// opened after our host wins paint order, which buries our fixed outline
			// behind it (the ring is positioned correctly but invisible). Hide+show
			// is the only way back to the top of the top layer.
			if (force && host.matches(':popover-open')) host.hidePopover();
			if (!host.matches(':popover-open')) host.showPopover();
		} catch { /* older engine: a plain fixed host on <html> is the fallback */ }
	}
	// A page top-layer element shown after our hosts would cover them; re-raise
	// on dialog close/toggle and whenever we open a new surface. Re-showing a
	// popover blurs whatever it held, so never force a surface that owns focus
	// (the feedback editor while the user is typing).
	function reseatChrome() {
		for (const host of chromeHosts) {
			if (!host.isConnected) continue;
			const holdsFocus = document.activeElement === host
				|| (host.shadowRoot && host.shadowRoot.contains?.(document.activeElement));
			raiseChrome(host, { force: !holdsFocus });
		}
	}

	// Hosts live in the page's DOM, so a hostile stylesheet can hide them. Pin
	// the structural properties with inline !important (which outranks author
	// !important) while leaving transform/opacity to placement and the FAB.
	function hardenHost(host, interactive = false) {
		try {
			host.style.setProperty('position', 'fixed', 'important');
			host.style.setProperty('z-index', host.style.zIndex || String(Z.surface), 'important');
			host.style.setProperty('visibility', 'visible', 'important');
			host.style.setProperty('display', 'block', 'important');
			host.style.setProperty('pointer-events', interactive ? 'auto' : 'none', 'important');
		} catch {}
	}

	// A page (or a hydration wipe) can remove our hosts. Reattach only hosts we
	// created, coalesced into one task so MutationObserver churn stays bounded.
	let chromeHealScheduled = false;
	function scheduleChromeHeal() {
		if (chromeHealScheduled) return;
		chromeHealScheduled = true;
		setTimeout(() => {
			chromeHealScheduled = false;
			for (const host of chromeHosts) {
				if (!host.isConnected && !host.hasAttribute('data-rf-transient')) {
					document.documentElement.appendChild(host);
					raiseChrome(host);
				}
			}
		}, 50);
	}
	function observeChromeHeal() {
		if (!document.documentElement) return;
		new MutationObserver((records) => {
			for (const rec of records) {
				for (const node of rec.removedNodes) {
					if (node.nodeType !== 1 || node.hasAttribute?.('data-rf-transient')) continue;
					if (!node.hasAttribute?.(RF_CHROME_ATTR)) continue;
					scheduleChromeHeal();
				}
			}
		}).observe(document.documentElement, { childList: true });
	}

	// Inline <style> nodes are refused by a strict style-src. Move the finished
	// style text into an adopted sheet, which is CSP-exempt, and drop the nodes.
	function adoptStyles(root) {
		try {
			const nodes = [...root.querySelectorAll('style')];
			if (!nodes.length || !root.adoptedStyleSheets) return;
			const css = nodes.map(s => s.textContent).join('\n');
			const sheet = new CSSStyleSheet();
			sheet.replaceSync(css);
			root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
			for (const s of nodes) s.remove();
		} catch { /* keep the fallback <style> nodes */ }
	}

	function shadowStyle() {
		const s = document.createElement('style');
		s.textContent = `
:host{all:initial;touch-action:manipulation}
:host([${RF_PASSTHROUGH_ATTR}]),:host([${RF_PASSTHROUGH_ATTR}]) *{pointer-events:none !important}
*,*::before,*::after{box-sizing:border-box}
`;
		return s;
	}

	// --- Shared style strings (used inside shadow roots) ---
	// One authority for the rules both surfaces render identically.
	const COMMON_CSS = `*{margin:0;padding:0;box-sizing:border-box}
.rf-btn{padding:6px 13px;border:1px solid #d7dfe5;border-radius:7px;cursor:pointer;font:12px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#fff;color:#18212b}
.rf-cat-btn{padding:4px 10px;border:1px solid #d7dfe5;border-radius:14px;cursor:pointer;font:11px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:transparent;color:#697783}
.rf-cat-btn.active{border-color:#35ae70;background:#dff7e9;color:#146331}
.rf-btn.rf-btn-armed,.rf-btn-icon.rf-btn-armed{border-color:#c0392b;background:#fdecea;color:#992b1f;font-weight:600}
:focus-visible{outline:2px solid #1f7a4a;outline-offset:2px}
@media (forced-colors: active){:focus-visible{outline-color:Highlight}.rf-btn-armed{border-color:Highlight}}
@media (pointer: coarse){textarea.rf-popover-ta,.rf-styles-grid input,input{font-size:16px}.rf-btn{min-height:44px}.rf-cat-btn{min-height:36px}.rf-tab-btn{min-height:40px}.rf-zoom-row button{min-width:40px;min-height:40px}.rf-sel-act{min-width:40px;min-height:40px}.rf-btn-icon{min-width:44px;min-height:44px}.rf-drag-handle{height:40px}}
@media (forced-colors: active){:focus-visible{outline-color:Highlight}.rf-btn-armed{border-color:Highlight}.rf-cat-btn.active{border-color:Highlight;color:Highlight}.rf-tab-btn.active{color:Highlight}}
`;
	function popoverStyles() {
		return `
${COMMON_CSS}
.rf-popover{width:min(${POPOVER_W}px, calc(100vw - 2 * ${POPOVER_INSETS.pad}px));max-height:calc(100dvh - 2 * ${POPOVER_INSETS.pad}px);overflow-y:auto;background:#fff;border:1px solid #d7dfe5;border-radius:12px;padding:16px;box-shadow:0 14px 45px rgba(23,32,45,0.18);font:13px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#18212b;pointer-events:auto}
@media (pointer: coarse){.rf-popover{max-height:min(calc(100dvh - 16px),60dvh)}}
.rf-drag-handle{display:flex;justify-content:center;align-items:center;height:8px;margin:-6px 0 8px;cursor:grab;border-radius:6px;touch-action:none}
.rf-drag-handle::before{content:'';width:36px;height:4px;border-radius:2px;background:#d7dfe5}
.rf-drag-handle:hover::before{background:#b9c6cf}
.rf-dragging,.rf-dragging *{cursor:grabbing !important}
.rf-lost .rf-title,.rf-lost .rf-source,.rf-lost .rf-sub,.rf-lost .rf-quote,.rf-lost .rf-sel{opacity:0.55;transition:opacity 0.15s}
.rf-lost-status{font-size:10px;color:#9b2c2c;margin:3px 0}
.rf-popover-ta{width:100%;min-height:60px;padding:8px 10px;border:1px solid #d7dfe5;border-radius:8px;font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;resize:vertical;background:#f7f9fa;color:#18212b}
.rf-popover-ta:focus{outline:2px solid #258a55;outline-offset:-1px}
.rf-btn:hover{background:#f1f4f6}
.rf-btn-primary{background:#1f7a4a;color:#fff;border-color:#1f7a4a;font-weight:600}
.rf-btn-primary:hover{background:#17653c}
.rf-btn-sm{padding:4px 9px;font-size:11px;background:transparent;color:#697783;border-color:#d7dfe5}
.rf-cat-bar{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px}
.rf-actions{display:flex;gap:6px;margin-top:12px;justify-content:flex-end;position:sticky;bottom:0;background:#fff;padding-top:6px;z-index:1}
.rf-tab-row{display:flex;gap:4px;margin-bottom:10px;border-bottom:1px solid #e3e9ee;padding-bottom:0}
.rf-tab-btn{padding:6px 12px;cursor:pointer;font:11px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:transparent;color:#697783;border:none;border-bottom:2px solid transparent}
.rf-tab-btn.active{color:#166534;border-bottom-color:#28a465;font-weight:600}
.rf-styles-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.rf-styles-grid label{font-size:10px;color:#697783;display:block;margin-bottom:2px}
.rf-styles-grid input{width:100%;padding:4px 7px;border:1px solid #d7dfe5;border-radius:5px;font:11px monospace;background:#fff;color:#18212b;margin-bottom:4px}
.rf-styles-grid input:focus{outline:2px solid #258a55;outline-offset:-1px}
.rf-styles-grid input[type=range]{padding:0;accent-color:#258a55;height:16px}
.rf-zoom-row{display:flex;gap:6px;align-items:center;margin-bottom:8px;font-size:11px}
.rf-zoom-row button{padding:3px 8px;border:1px solid #d7dfe5;border-radius:6px;background:#fff;cursor:pointer;font-size:13px;color:#18212b}
.rf-zoom-row button.rf-zoom-off{opacity:.35;cursor:default}
.rf-zoom-tag{font-family:monospace;font-size:10px;color:#697783;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rf-sel{margin-bottom:8px}
.rf-sel-head{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:10px;color:#697783;margin-bottom:4px}
.rf-sel-list{max-height:120px;overflow-y:auto;border:1px solid #d7dfe5;border-radius:8px;background:#fff}
.rf-sel-row{display:flex;align-items:center;gap:2px;padding:3px 4px 3px 6px;border-bottom:1px solid #e9eef2}
.rf-sel-row:last-child{border-bottom:none}
.rf-sel-row:hover{background:#eefaf2}
.rf-sel-row.primary{background:#f1fbf5}
.rf-sel-row.missing{background:#fff5f5;color:#9b2c2c}
.rf-sel-status{font-size:10px;color:#697783;margin:3px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rf-primary-hint{font-size:10px;color:#697783;margin:3px 0}
.rf-sel-name{flex:1;min-width:0;font-family:monospace;font-size:10px;color:#18212b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rf-sel-act{border:none;background:0 0;color:#697783;cursor:pointer;font-size:11px;line-height:1;padding:2px 5px;border-radius:3px;flex-shrink:0}
.rf-sel-act:hover{background:#e3e9ee;color:#18212b}
.rf-title{font-weight:600;font-size:12px;color:#18212b;margin-bottom:2px}
.rf-sub{font-size:9px;color:#697783;margin-bottom:4px;font-family:monospace;word-break:break-all;max-height:40px;overflow:hidden}
.rf-source{font-size:10px;color:#2f855a;margin-bottom:4px;font-family:monospace;word-break:break-all}
.rf-quote{font-size:11px;color:#697783;margin-bottom:6px;font-style:italic}
.rf-dest-row{display:flex;gap:6px;align-items:center;margin-top:6px}
.rf-dest-btn{font-size:11px;flex-shrink:0}
.rf-dest-tag{font-family:monospace;font-size:10px;color:#2b6cb0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rf-sel-act:focus-visible,.rf-btn-icon:focus-visible,.rf-zoom-row button:focus-visible,.rf-tab-btn:focus-visible{outline:2px solid #1f7a4a;outline-offset:1px}
`;
	}

	function panelStyles() {
		return `
${COMMON_CSS}
.rf-panel{width:min(${PANEL_W}px, 100vw);max-width:100vw;height:var(--rf-vh,100dvh);background:#f7f9fa;color:#18212b;display:flex;flex-direction:column;font:13px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;border-left:1px solid #d7dfe5;box-shadow:-14px 0 45px rgba(23,32,45,0.10);pointer-events:auto}
.rf-panel-header{display:flex;align-items:center;gap:8px;padding:calc(14px + env(safe-area-inset-top)) 16px 14px;border-bottom:1px solid #e3e9ee;flex-shrink:0}
.rf-panel-header h2{margin:0;font-size:18px;font-weight:700;flex:1}
.rf-panel-toolbar{display:flex;gap:6px;padding:8px 16px;border-bottom:1px solid #e3e9ee;flex-shrink:0;flex-wrap:wrap}
.rf-panel-list{flex:1;overflow-y:auto;padding:10px 12px}
.rf-panel-footer{border-top:1px solid #e3e9ee;padding:10px 12px calc(10px + env(safe-area-inset-bottom));flex-shrink:0}
.rf-card{background:#fff;border:1px solid #dce3e8;border-radius:12px;padding:12px;margin-bottom:8px;box-shadow:0 2px 8px rgba(23,32,45,0.05)}
.rf-card-title{font-size:12px;font-weight:600;color:#18212b}
.rf-card-cat{font-size:9px;padding:2px 7px;border-radius:10px;background:#dff7e9;color:#146331}
.rf-comment{font-size:12px;padding:6px 8px;background:#f1f4f6;border-radius:6px;border-left:3px solid #d7dfe5;margin-bottom:4px;word-break:break-word}
.rf-url{font-size:10px;color:#697783;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rf-btn-icon{background:0 0;border:none;color:#697783;cursor:pointer;padding:2px 6px;border-radius:3px;font-size:13px}
.rf-btn-del{font-size:15px}
.rf-empty{color:#697783;text-align:center;padding:32px 16px}
.rf-popover-ta{width:100%;min-height:44px;padding:8px 10px;border:1px solid #d7dfe5;border-radius:8px;font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;resize:vertical;background:#fff;color:#18212b}
`;
	}

	// Centred chrome. Without max-content, shrink-to-fit from left:50% only gets
	// half the viewport and wraps early on phones.
	const CENTERED_CSS = 'left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 24px)';

	// --- Toast (shadow DOM) ---
	// `kind` gives errors a visible and semantic signal: a failed save must not
	// look identical to "Saved" when the message is only glanced at.
	const liveToasts = [];
	function showToast(msg, kind) {
		const isError = kind === 'error';
		const isSuccess = kind === 'success';
		const { host, root } = createShadowRoot({ transient: true });
		host.setAttribute('data-rf-toast', '');
		host.style.cssText = `all:initial;position:fixed;bottom:calc(80px + env(safe-area-inset-bottom));${CENTERED_CSS};z-index:${Z.overlay};pointer-events:none`;
		hardenHost(host);
		const el = document.createElement('div');
		const bg = isError ? '#b3261e' : isSuccess ? '#1f7a4a' : '#18212b';
		el.style.cssText = 'padding:8px 16px;border-radius:8px;font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 6px 18px rgba(23,32,45,0.25);background:' + bg + ';color:#fff';
		// Keep the message text exact — tests and users both match on it; severity
		// is carried by colour, role and lifetime instead.
		el.textContent = msg;
		el.setAttribute('role', isError ? 'alert' : 'status');
		el.setAttribute('aria-live', isError ? 'assertive' : 'polite');
		root.appendChild(el);
		// One stack authority: offset live toasts so a confirmation cannot sit
		// on top of the message it supersedes, and close the gap when one expires.
		const entry = { host };
		liveToasts.push(entry);
		// Offsets follow real heights: a wrapped message is taller than a fixed step.
		const layoutToasts = () => {
			let offset = 80;
			for (const e of liveToasts) {
				e.host.style.bottom = `calc(${offset}px + env(safe-area-inset-bottom))`;
				offset += e.host.offsetHeight + 8;
			}
		};
		layoutToasts();
		setTimeout(() => {
			const at = liveToasts.indexOf(entry);
			if (at >= 0) liveToasts.splice(at, 1);
			host.remove();
			chromeHosts.delete(host);
			layoutToasts();
		}, isError ? 6000 : kind === 'hint' ? 5000 : 2000);
	}

	// Pick/state announcements (#81): one persistent polite live region for
	// transitions no visible toast covers and focus movement does not speak —
	// which element a fresh popover annotates, zoom/promote retargeting,
	// selection-count changes, missing members on reopen, pick cancellation.
	// Toasts still own save outcomes; this region never steals focus and
	// never intercepts keys. Recreated lazily if its host is wiped.
	let stateLiveEl = null;
	let stateLiveHost = null;
	function announceState(msg) {
		try {
			if (!stateLiveEl || !stateLiveHost?.isConnected) {
				const { host, root } = createShadowRoot();
				host.setAttribute('data-rf-live', '');
				const el = document.createElement('div');
				el.setAttribute('role', 'status');
				el.setAttribute('aria-live', 'polite');
				el.setAttribute('aria-atomic', 'true');
				el.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
				root.appendChild(el);
				stateLiveHost = host;
				stateLiveEl = el;
			}
			stateLiveEl.textContent = '';
			void stateLiveEl.offsetHeight;
			stateLiveEl.textContent = msg;
		} catch {}
	}

	// --- FAB (shadow DOM) ---
	// One button, three actions: its label and glyph must follow the state that
	// determines what a click will actually do.
	function syncFabPresentation() {
		if (!fabEl) return;
		const panelOpen = panelEl && panelEl.style.display !== 'none';
		// On a narrow viewport the panel leaves no room for the FAB; conceal it
		// rather than parking an invisible, focusable control off-screen.
		if (panelOpen && innerWidth <= PANEL_W + 64) {
			fabEl.btn.classList.remove('rf-fab-on');
			fabEl.btn.tabIndex = -1;
			fabEl.host.style.right = 'calc(20px + env(safe-area-inset-right))';
			// Keep the (hidden) label truthful while concealed: it describes the
			// action available the moment the panel closes and the FAB returns.
			fabEl.btn.textContent = '\u2715';
			fabEl.btn.setAttribute('aria-label', 'Close feedback panel');
			fabEl.btn.title = 'Close feedback panel';
			return;
		}
		// Wide branch self-heals a narrow concealment left behind by sync calls
		// that were not reveal paths (e.g. closePanel's sync after the panel
		// closes): a revealed FAB comes back, a concealed-by-grace one does not
		// (concealFab clears fabRevealed).
		if (fabRevealed && !fabEl.btn.classList.contains('rf-fab-on')) {
			fabEl.btn.classList.add('rf-fab-on');
			fabEl.btn.tabIndex = 0;
		}
		const icon = popoverEl ? '\u21ba' : panelOpen ? '\u2715' : draftPending ? '\u21ba' : '\u270f';
		const label = popoverEl ? 'Return popover to target' : panelOpen ? 'Close feedback panel' : draftPending ? 'Recover draft' : 'Open feedback panel';
		fabEl.btn.textContent = icon;
		fabEl.btn.setAttribute('aria-label', label);
		fabEl.btn.title = label;
		// Clear the open panel rather than sitting on top of its footer.
		fabEl.host.style.right = panelOpen ? 'calc(min(380px, 100vw) + 20px + env(safe-area-inset-right))' : 'calc(20px + env(safe-area-inset-right))';
	}

	function createFab() {
		// A hydration wipe or a page script can remove the host; rebuild instead
		// of returning forever after with a stale reference.
		if (fabEl?.host?.isConnected) return;
		if (fabEl?.host) chromeHosts.delete(fabEl.host);
		const { host, root } = createShadowRoot();
		// The host must not take hits itself: `all:initial` resets pointer-events to
		// auto, which would leave an invisible box parked in the corner.
		host.style.cssText = `all:initial;position:fixed;bottom:calc(20px + env(safe-area-inset-bottom));right:calc(20px + env(safe-area-inset-right));z-index:${Z.fab};pointer-events:none`;
		hardenHost(host);
		root.appendChild(shadowStyle());
		const s = document.createElement('style');
		// Hidden is the default state, and hidden means untouchable — opacity alone
		// still hit-tests, so a concealed FAB used to swallow clicks in that corner.
		s.textContent = `
.rf-fab{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;cursor:pointer;box-shadow:0 6px 16px rgba(23,32,45,0.25);font-family:sans-serif;user-select:none;border:none;transition:opacity 0.2s,transform 0.2s;color:#fff;background:#1f7a4a;pointer-events:none;opacity:0;transform:translateX(60px)}
.rf-fab.rf-fab-on{pointer-events:auto;opacity:1;transform:translateX(0)}
.rf-fab:not(.rf-fab-on){visibility:hidden}
.rf-fab:focus-visible{outline:2px solid #1f7a4a;outline-offset:2px}
`;
		root.appendChild(s);
		adoptStyles(root);
		const btn = document.createElement('button');
		btn.className = 'rf-fab';
		btn.tabIndex = -1; // a concealed button must not be a keyboard target
		btn.setAttribute('aria-label', 'Open feedback panel');
		btn.textContent = '\u270f';
		btn.addEventListener('click', (e) => {
			e.stopPropagation();
			if (popoverEl) resetPopoverPosition();
			else if (panelEl && panelEl.style.display !== 'none') closePanel();
			else if (draftPending) restoreDraft();
			else openPanel();
		});
		root.appendChild(btn);
		fabEl = { host, root, btn };
		syncFabPresentation();
	}

	// Whether the FAB is in its revealed state, independent of the narrow-panel
	// concealment below: resizing back across the breakpoint restores it.
	let fabRevealed = false;
	function revealFab() {
		const fresh = !fabEl;
		if (fresh) createFab();
		fabRevealed = true;
		clearTimeout(fabGraceTimer);
		// A just-created button has no rendered concealed frame yet, so adding
		// rf-fab-on in the same frame would pop it in fully hit-testable instead
		// of sliding in like every later reveal. Commit the concealed frame first.
		if (fresh) { try { void fabEl.btn.offsetWidth; } catch {} }
		fabEl.btn.classList.add('rf-fab-on');
		fabEl.btn.tabIndex = 0;
		syncFabPresentation(); // re-conceal immediately if the panel is open
		// Arm the conceal grace on EVERY reveal path (corner hover, chord,
		// close-fallbacks, resize restore) — several paths previously revealed
		// without arming, parking the FAB revealed indefinitely over the
		// host page's corner. The timer's guards (focused/hovered/panel/
		// popover/annotations) keep it up while it is actually in use.
		scheduleConcealFab();
	}

	// Crossing the narrow breakpoint while the panel is open must re-run the
	// FAB presentation: shrink conceals it (no off-screen tabbable control),
	// grow-back restores the revealed state it had before the shrink. This
	// listens on the WINDOW directly: resize targets the window and never
	// reaches the document-level listeners addFeedbackListener manages.
	const onFabResize = () => {
		if (!fabEl) return;
		const panelOpenNow = panelEl && panelEl.style.display !== 'none';
		if (panelOpenNow && innerWidth <= PANEL_W + 64) syncFabPresentation();
		else if (fabRevealed && !fabEl.btn.classList.contains('rf-fab-on')) revealFab();
	};
	addEventListener('resize', onFabResize, { passive: true });

	addFeedbackListener('mousemove', (e) => {
		const point = topClientPoint(e);
		lastPointer.x = point.x;
		lastPointer.y = point.y;
		// A mouse-only user has no chord to hold, so hovering the corner where
		// the FAB lives is their reveal gesture; the grace timer (extended
		// while hovered/focused) conceals it again after they move away.
		if (!fabEl?.btn.classList.contains('rf-fab-on') && point.x >= innerWidth - 90 && point.y >= innerHeight - 90) {
			revealFab();
			scheduleConcealFab();
		}
	}, true);

	function concealFab() {
		fabRevealed = false;
		if (!fabEl) return;
		fabEl.btn.classList.remove('rf-fab-on');
		fabEl.btn.tabIndex = -1;
	}

	// The chord reveals the FAB, but concealing it the instant the chord ends
	// leaves no window to actually click it — pass-through eats clicks while the
	// chord is down, and with nothing saved yet the button disappears on release.
	// A short grace period after release, extended while the pointer rests on the
	// button, keeps it reachable without parking clutter on the page permanently.
	const FAB_GRACE_MS = 1200;
	let fabGraceTimer = 0;
	let lastPointer = { x: -1, y: -1 };
	function scheduleConcealFab() {
		clearTimeout(fabGraceTimer);
		fabGraceTimer = setTimeout(() => {
			if (fabEl && fabEl.root.activeElement === fabEl.btn) { scheduleConcealFab(); return; }
			if (fabHovered()) { scheduleConcealFab(); return; }
			if (hasAnnotations()) return;
			if (draftPending) return;
			// Touch first run: a concealed FAB has no reveal path (corner hover
			// is mouse-only), so on coarse pointers it stays parked until the
			// first annotation — after which the hasAnnotations bail above
			// keeps it revealed, as on desktop.
			if (isCoarsePointer()) { scheduleConcealFab(); return; }
			if (popoverEl || pickMode || (panelEl && panelEl.style.display !== 'none')) return;
			concealFab();
		}, FAB_GRACE_MS);
	}
	function fabHovered() {
		if (!fabEl) return false;
		const b = fabEl.btn.getBoundingClientRect();
		return lastPointer.x >= b.left && lastPointer.x <= b.right && lastPointer.y >= b.top && lastPointer.y <= b.bottom;
	}

	// While a chord is held or a pick mode is running, every click is meant for the
	// page underneath. Our own chrome — FAB, panel, popover, banners — should never
	// swallow one just by covering its target, so for the duration it stops being a
	// hit-test candidate and the element beneath receives the click. The host alone
	// isn't enough: interactive parts set pointer-events:auto on themselves, which
	// beats an inherited none, hence the !important rule in shadowStyle().
	function syncChromeClickThrough() {
		const on = chordWasActive || !!pickMode;
		for (const host of chromeHosts) {
			if (!host.isConnected) continue;
			// The pick banner is the one surface that stays clickable mid-pick:
			// clicking it cancels the pick (see showPickBanner), so it must not
			// become click-through or swallow-to-the-element-underneath.
			if (host === pickBannerEl) continue;
			host.toggleAttribute(RF_PASSTHROUGH_ATTR, on);
			if (host === panelEl) host.style.setProperty('pointer-events', on ? 'none' : 'auto', 'important');
		}
	}

	function hasAnnotations() {
		const origin = location.origin;
		return annotations.some(a => { try { return new URL(a.url).origin === origin; } catch { return false; } });
	}

	// --- Popover positioning ---
	// Popovers are placed by transform:translate3d, never top/left — transforms
	// don't invalidate layout, so repositioning costs nothing and dragging is a
	// pure transform update.
	function applyPopoverPosition(host, top, left) {
		host.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
	}

	// Measure the live popover height (closed roots aren't reachable off the host,
	// so measure through the retained popover root).
	function measurePopover() {
		return popoverRoot?.querySelector('.rf-popover')?.offsetHeight || 480;
	}

	// Placement authority for the popover/panel: the visual viewport when it is
	// unscaled (the keyboard-open case, where innerHeight lies), else the
	// layout viewport (pinch zoom, where fixed positioning ignores vv scale).
	// Trusting vv.height unconditionally would break pinch-safe placement.
	function viewportBox() {
		const vv = window.visualViewport;
		if (vv && Math.abs((vv.scale || 1) - 1) < 0.01 && vv.height > 0) {
			return { top: vv.offsetTop || 0, left: vv.offsetLeft || 0, width: vv.width, height: vv.height };
		}
		return { top: 0, left: 0, width: innerWidth, height: innerHeight };
	}
	function syncPanelViewport() {
		if (panelEl) { try { panelEl.style.setProperty('--rf-vh', viewportBox().height + 'px'); } catch {} }
	}
	window.visualViewport?.addEventListener('resize', syncPanelViewport);

	// Place the popover for `targetRect`: honor the user's dragged offset when one
	// is set (clamped to the viewport), otherwise the automatic placement.
	// `freshSide` re-chooses the branch (open/zoom/reset); anchor-follow passes
	// keep the side chosen at open so the popover never teleports mid-session.
	function resolvePopoverPos(targetRect, popoverH, freshSide) {
		const { gap, pad } = POPOVER_INSETS;
		const r = targetRect;
		const h = popoverH || 480;
		const vb = viewportBox();
		const clampTop = (v) => clamp(v, vb.top + pad, Math.max(vb.top + pad, vb.top + vb.height - h - pad));
		const clampLeft = (v) => clamp(v, vb.left + pad, Math.max(vb.left + pad, vb.left + vb.width - POPOVER_W - pad));
		if (!freshSide && popoverSide && popoverSide !== 'overlap') {
			if (popoverSide === 'below') return { top: clampTop(r.bottom + gap), left: clampLeft(r.left) };
			if (popoverSide === 'above') return { top: clampTop(r.top - h - gap), left: clampLeft(r.left) };
			if (popoverSide === 'right') return { top: clampTop(r.top), left: clampLeft((Number.isFinite(r.right) ? r.right : r.left) + gap) };
			if (popoverSide === 'left') return { top: clampTop(r.top), left: clampLeft(r.left - POPOVER_W - gap) };
		}
		const pos = placePopover(targetRect, POPOVER_W, h);
		popoverSide = pos.side;
		return pos;
	}

	function placePopoverAt(host, targetRect, popoverH, freshSide) {
		if (popoverOffset) {
			const h = popoverH || measurePopover();
			const { pad } = POPOVER_INSETS;
			const vb = viewportBox();
			applyPopoverPosition(host,
				clamp(popoverOffset.y, vb.top + pad, Math.max(vb.top + pad, vb.top + vb.height - h - pad)),
				clamp(popoverOffset.x, vb.left + pad, Math.max(vb.left + pad, vb.left + vb.width - POPOVER_W - pad)));
			return;
		}
		const pos = resolvePopoverPos(targetRect, popoverH, freshSide);
		applyPopoverPosition(host, pos.top, pos.left);
	}

	// A dragged position can outlive the layout and display it was created for.
	// Resetting it keeps the draft intact and returns the popover to the live target.
	function resetPopoverPosition() {
		popoverOffset = null;
		savePopoverOffset();
		if (popoverEl) {
			const el = anchor?.getTarget?.();
			const rect = el?.isConnected ? getFixedRect(el) : centeredFallbackRect();
			popoverSide = null;
			placePopoverAt(popoverEl, rect, measurePopover(), true);
			anchor?.wake?.();
		}
		showToast('Popover returned to its target');
	}

	function placePopover(targetRect, popoverW, popoverH) {
		const { gap, pad } = POPOVER_INSETS;
		const vb = viewportBox();
		const vbBottom = vb.top + vb.height;
		const vbRight = vb.left + vb.width;
		const r = targetRect;
		if (r.bottom + popoverH + gap + pad <= vbBottom) return { top: r.bottom + gap, left: clamp(r.left, vb.left + pad, vbRight - popoverW - pad), side: 'below' };
		if (r.top - popoverH - gap >= vb.top + pad) return { top: r.top - popoverH - gap, left: clamp(r.left, vb.left + pad, vbRight - popoverW - pad), side: 'above' };
		if (r.right + popoverW + gap + pad <= vbRight) return { top: clamp(r.top, vb.top + pad, vbBottom - popoverH - pad), left: r.right + gap, side: 'right' };
		if (r.left - popoverW - gap >= vb.left + pad) return { top: clamp(r.top, vb.top + pad, vbBottom - popoverH - pad), left: r.left - popoverW - gap, side: 'left' };
		const bestY = r.top > vb.top + vb.height / 2 ? r.top - popoverH - gap : r.bottom + gap;
		return { top: clamp(bestY, vb.top + pad, vbBottom - popoverH - pad), left: clamp(r.left, vb.left + pad, vbRight - popoverW - pad), side: 'overlap' };
	}

	// Rect used when the anchor target is gone (e.g. the page re-rendered under
	// a dragged popover): horizontally centered with the shared edge pad, near
	// the top of the viewport. Edge policy lives in POPOVER_INSETS.
	function centeredFallbackRect() {
		const { pad } = POPOVER_INSETS;
		const vb = viewportBox();
		return { top: vb.top + 80, bottom: vb.top + 80, left: Math.max(vb.left + pad, vb.left + (vb.width - POPOVER_W) / 2), right: Math.max(vb.left + pad, vb.left + (vb.width + POPOVER_W) / 2) };
	}

	// The popover and outline are position:fixed, so a scroll or layout shift slides
	// them off their target. Re-project both against the live rect once per frame
	// while the popover is open. When nothing changes for 20 consecutive frames
	// (~1/3s) the loop suspends itself; scroll/resize/marker churn wake it again.
	// A static popover therefore costs ~zero frames instead of a per-frame rect read.
	function startAnchor(host, getTarget) {
		stopAnchor();
		anchor = { host, getTarget, raf: 0, last: '', markerLast: '', idleFrames: 0, scrollDocuments: new Set(), targetRo: null, obsEl: null, errCount: 0 };
		const tickInner = () => {
			if (!anchor) return;
			let changed = false;
			const el = anchor.getTarget();
			if (el && el.isConnected) {
				// Size-only reflows (fonts, lazy content) move the target without
				// any scroll/resize/mutation wake once suspended; a ResizeObserver
				// on the target itself is the wake for exactly that case.
				if (anchor.targetRo && anchor.obsEl !== el) {
					try { anchor.targetRo.disconnect(); anchor.targetRo.observe(el); } catch {}
					anchor.obsEl = el;
				}
				const r = getFixedRect(el);
				const popH = measurePopover();
				const vb = viewportBox();
				const key = r.top + ':' + r.left + ':' + r.width + ':' + r.height + ':' + vb.top + ':' + vb.height + ':' + vb.left + ':' + vb.width + ':' + popH;
				if (key !== anchor.last) {
					anchor.last = key;
					changed = true;
					placePopoverAt(anchor.host, r, popH);
					if (outlineEl) positionOutline(el);
				}
			}
			// Members can move independently of the primary, so they get their own
			// pass rather than riding on the primary's rect-change guard.
			if (selMarkers.length) {
				const markerKey = positionSelectionMarkers();
				if (markerKey !== anchor.markerLast) { anchor.markerLast = markerKey; changed = true; }
			}
			// Wake on any scroll or resize — cheap to check, and it covers the common
			// "the page moved under us" cases without an observer mesh.
			if (scrollX !== anchor.lastScrollX || scrollY !== anchor.lastScrollY || innerWidth !== anchor.lastW || innerHeight !== anchor.lastH) {
				anchor.lastScrollX = scrollX; anchor.lastScrollY = scrollY;
				anchor.lastW = innerWidth; anchor.lastH = innerHeight;
				changed = true;
			}
			anchor.idleFrames = changed ? 0 : (anchor.idleFrames || 0) + 1;
			if (anchor.idleFrames < 20) {
				anchor.raf = requestAnimationFrame(tick);
			} else {
				anchor.raf = 0; // suspended
			}
		};
		// Exception recovery: a throwing tick (hostile rect getter, exploding
		// layout read) must not wedge the loop forever \u2014 raf stays set, so
		// wake() would refuse restart. Clear the poisoned key, retry a few
		// frames, then suspend until the next real wake (which resets the count).
		const tick = () => {
			try { tickInner(); }
			catch {
				if (!anchor) return;
				anchor.last = '';
				anchor.errCount = (anchor.errCount || 0) + 1;
				anchor.raf = anchor.errCount <= 3 ? requestAnimationFrame(tick) : 0;
			}
		};
		anchor.wake = () => {
			if (!anchor || anchor.raf) return;
			anchor.idleFrames = 0;
			anchor.errCount = 0;
			anchor.raf = requestAnimationFrame(tick);
		};
		addEventListener('scroll', anchor.wake, { capture: true, passive: true });
		for (const doc of feedbackEventDocuments) {
			if (doc === document) continue;
			doc.addEventListener('scroll', anchor.wake, { capture: true, passive: true });
			anchor.scrollDocuments.add(doc);
		}
		addEventListener('resize', anchor.wake);
		// Pinch zoom moves the visual viewport without necessarily firing a window
		// resize/scroll, so wake on its own events too or the ring stays behind.
		const vv = window.visualViewport;
		anchor.vvWake = () => anchor.wake();
		vv?.addEventListener('resize', anchor.vvWake);
		vv?.addEventListener('scroll', anchor.vvWake);
		// Attribute-only layout shifts (class/style/hidden) and scroll inside a
		// page shadow root do not reach the window listener above.
		anchor.wheelWake = () => anchor.wake();
		addEventListener('wheel', anchor.wheelWake, { capture: true, passive: true });
		addEventListener('pointerdown', anchor.wheelWake, { capture: true, passive: true });
		// Focus-driven reflow (sticky/footers shifting when fields gain focus)
		// moves targets with no scroll/resize/mutation the loop can hear.
		addEventListener('focusin', anchor.wake, { capture: true, passive: true });
		anchor.attrObserver = new MutationObserver((records) => {
			if (records.some(r => !isRfChrome(r.target))) anchor.wake();
		});
		anchor.attrObserver.observe(document, { subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] });
		// Height changes inside the popover itself (tab switch, selection list
		// growth, lost state, textarea resize) must re-place it on the same side
		// or the bottom spills off-screen until the target happens to move. The
		// anchor loop suspends when idle, so an observer is what wakes it. The
		// re-place only sets a transform, which never resizes the popover, so
		// this cannot loop.
		anchor.ro = null;
		try {
			const popEl = popoverRoot?.querySelector('.rf-popover');
			if (popEl && typeof ResizeObserver !== 'undefined') {
				anchor.ro = new ResizeObserver(() => anchor.wake());
				anchor.ro.observe(popEl);
			}
		} catch {}
		try {
			if (typeof ResizeObserver !== 'undefined') anchor.targetRo = new ResizeObserver(() => anchor.wake());
		} catch {}
		anchor.lastScrollX = scrollX; anchor.lastScrollY = scrollY;
		anchor.lastW = innerWidth; anchor.lastH = innerHeight;
		anchor.raf = requestAnimationFrame(tick);
	}

	function stopAnchor() {
		if (!anchor) return;
		cancelAnimationFrame(anchor.raf);
		removeEventListener('scroll', anchor.wake, { capture: true });
		removeEventListener('wheel', anchor.wheelWake, { capture: true });
		removeEventListener('pointerdown', anchor.wheelWake, { capture: true });
		removeEventListener('focusin', anchor.wake, { capture: true });
		anchor.attrObserver?.disconnect();
		anchor.ro?.disconnect();
		anchor.targetRo?.disconnect();
		for (const doc of anchor.scrollDocuments) doc.removeEventListener('scroll', anchor.wake, { capture: true });
		removeEventListener('resize', anchor.wake);
		const vv = window.visualViewport;
		vv?.removeEventListener('resize', anchor.vvWake);
		vv?.removeEventListener('scroll', anchor.vvWake);
		anchor = null;
	}

	// When the viewport is narrower than the panel, `max < min`: return the
	// smaller bound instead of placing the surface off-screen.
	function clamp(v, min, max) { return max < min ? min : Math.min(max, Math.max(v, min)); }

	// Keep Tab cycling inside an open surface. Without this, Tab from the last
	// control falls into the host page and the controls visually above the
	// comment box are reached only after travelling through the whole page.
	// Mouse interaction is untouched: chord-clicking the page while the
	// popover is open still works, this only wraps keyboard Tab at the ends.
	function containTab(root, container) {
		root.addEventListener('keydown', (e) => {
			if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return;
			// During a pick, Tab must reach page elements (focus-driven preview +
			// Enter confirms), so containment stands down until the pick ends.
			if (pickMode) return;
			const els = [...container.querySelectorAll('button, input, textarea, [tabindex]')]
				.filter(el => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length);
			if (!els.length) return;
			const active = root.activeElement;
			if (!e.shiftKey && active === els[els.length - 1]) { e.preventDefault(); els[0].focus({ preventScroll: true }); }
			else if (e.shiftKey && active === els[0]) { e.preventDefault(); els[els.length - 1].focus({ preventScroll: true }); }
		});
	}

	// The panel header close button: the focus landing pad when a card or
	// popover save leaves nothing else to refocus.
	function panelCloseBtn() {
		return panelRoot?.querySelector('.rf-panel-header [aria-label="Close feedback panel"]') || null;
	}

	// The element to refocus when a surface closes. document.activeElement only
	// names the shadow HOST for anything focused inside a shadow root, and a
	// plain host div is not focusable \u2014 restoring it silently leaves focus on
	// <body>. Resolve through our own retained roots first (closed in prod),
	// then through any open page shadow roots.
	function returnFocusTarget() {
		let el = document.activeElement;
		if (!el || el.nodeType !== 1) return null;
		for (const root of [panelRoot, popoverRoot, fabEl?.root]) {
			if (root?.host === el && root.activeElement) return root.activeElement;
		}
		while (el.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
		return el;
	}

	// --- Show popover (shadow DOM, tabbed comment-first) ---
	function showPopover(el, data, initial) {
		const prior = document.activeElement;
		const panelPrior = prior === panelEl && panelRoot ? panelRoot.activeElement : null;
		const priorDeep = returnFocusTarget();
		hidePopover();
		// Record the return targets only AFTER hidePopover: it consumes the
		// previous popover's targets, so recording first would clear the new
		// popover's own restore target before it ever opened.
		restoreFocusEl = prior && prior.nodeType === 1 && prior !== document.body && !isRfChrome(prior) ? priorDeep : null;
		popoverPanelReturnEl = panelPrior;
		// Pin the record being edited by identity so a panel delete that shifts
		// array indices mid-edit cannot redirect Submit onto another annotation.
		if (initial && Number.isInteger(initial.editIndex) && !initial.editRef && annotations[initial.editIndex]) {
			initial.editRef = annotations[initial.editIndex];
		}
		// Top-layer paint order is show order: the ring and marker overlay must
		// exist before the editor, or it draws across the form.
		ensureOverlayChrome();
		const { host, root } = createShadowRoot({ transient: true });
		// top:0;left:0 is load-bearing: the host is parked after <body>, so its
		// static position sits at the end of document flow. Without an explicit
		// origin, every translate3d placement is displaced downward by the whole
		// page height and the popover renders off-screen on all but short pages.
		host.style.cssText = `all:initial;position:fixed;top:0;left:0;z-index:${Z.surface};pointer-events:none`;
		hardenHost(host);
		reseatChrome();
		root.appendChild(shadowStyle());
		const ps = document.createElement('style');
		ps.textContent = popoverStyles();
		root.appendChild(ps);
		adoptStyles(root);

		const popover = document.createElement('div');
		popover.className = 'rf-popover';
		popover.style.pointerEvents = 'auto';
		popover.setAttribute('role', 'dialog');
		// Deliberately NOT aria-modal: the page stays pointer-live while the
		// editor is open (chord-add grows the selection mid-edit), so modality
		// would be a false claim. Tab containment below is cycling, not modality.
		popover.setAttribute('aria-label', 'Add feedback for ' + (data?.tag || 'element'));

		// Drag handle. The whole strip is the grip; the drag threshold inside
		// beginPopoverDrag distinguishes drags from clicks on it.
		const dragHandle = document.createElement('div');
		dragHandle.className = 'rf-drag-handle';
		dragHandle.title = 'Drag to move. Alt+Shift+R resets the position.';
		dragHandle.tabIndex = 0;
		dragHandle.setAttribute('aria-label', 'Move popover with arrow keys; Alt+Shift+R resets its position');
		dragHandle.addEventListener('keydown', (e) => {
			const step = e.shiftKey ? 24 : 8;
			let dx = 0, dy = 0;
			if (e.key === 'ArrowLeft') dx = -step;
			else if (e.key === 'ArrowRight') dx = step;
			else if (e.key === 'ArrowUp') dy = -step;
			else if (e.key === 'ArrowDown') dy = step;
			else return;
			e.preventDefault();
			e.stopPropagation();
			const base = popoverOffset || currentAutoPosition(host);
			const { pad } = POPOVER_INSETS;
			const vb = viewportBox();
			popoverOffset = {
				x: clamp(base.x + dx, vb.left + pad, Math.max(vb.left + pad, vb.left + vb.width - POPOVER_W - pad)),
				y: clamp(base.y + dy, vb.top + pad, Math.max(vb.top + pad, vb.top + vb.height - measurePopover() - pad)),
			};
			applyPopoverPosition(host, popoverOffset.y, popoverOffset.x);
			savePopoverOffset();
		});
		dragHandle.addEventListener('pointerdown', (e) => {
			e.stopPropagation();
			host.style.userSelect = 'none';
			document.documentElement.classList.add('rf-dragging');
			beginPopoverDrag(e, host);
		});
		dragHandle.addEventListener('click', (e) => e.stopPropagation());
		popover.appendChild(dragHandle);

		const adjustedStyles = { ...(initial?.adjustedStyles || {}) };
		const suppressStyleReplay = !!initial?.recoveredDraft;
		let zoomTarget = el;
		// curData tracks whichever element the popover currently describes, so the
		// header, the style defaults and the saved annotation never disagree.
		let curData = data;
		// The live selection. members[0] is the primary — the element the header, the
		// zoom row and the annotation record describe; the rest ride along as group
		// members. Holding live nodes (not frozen refs) is what makes the list
		// editable: rows can be dropped, promoted or added while the popover is open.
		let members = (initial?.members?.length ? initial.members : [el]).filter(m => m?.isConnected);
		let missingMembers = [...(initial?.missingMembers || [])];
		// A deliberate draft mutation re-arms the two-stage Escape guard. Dirtiness
		// itself is derived from an immutable opening snapshot, never from a latch,
		// so undoing an action returns the draft to pristine.
		let draftWroteHere = false;
		const snapshotDraft = () => {
			if (!draftDirty()) {
				if (draftWroteHere) { clearStoredDraft(); draftWroteHere = false; }
				return;
			}
			writeStoredDraft({
				v: 1, ts: Date.now(), url: safeUrl(location.href),
				primary: { ...curData },
				members: members.slice(1).filter(m => m.isConnected).map(captureRef),
				missingMembers: [...missingMembers],
				destination: destData,
				comment: ta.value, category: selCat, adjustedStyles: { ...adjustedStyles },
			});
			draftWroteHere = true;
		};
		const touchDraft = () => {
			draftEscSignature = null;
			clearTimeout(draftSaveTimer);
			draftSaveTimer = setTimeout(() => { try { snapshotDraft(); } catch {} }, 300);
		};
		draftPersistHook = () => { try { snapshotDraft(); } catch {} };
		if (!initial) clearStoredDraft();
		let similarAdded = [];
		if (!members.includes(el)) members.unshift(el);
		// Assigned once the styles grid exists; zooming re-seeds it.
		let refreshStyleInputs = () => {};

		// Title + source + selector + text
		const titleEl = document.createElement('div');
		titleEl.className = 'rf-title';
		const sourceEl = document.createElement('div');
		sourceEl.className = 'rf-source';
		const selEl = document.createElement('div');
		selEl.className = 'rf-sub';
		const quoteEl = document.createElement('div');
		quoteEl.className = 'rf-quote';

		popover.appendChild(titleEl);
		popover.appendChild(sourceEl);
		popover.appendChild(selEl);
		popover.appendChild(quoteEl);

		function renderHeader() {
			titleEl.textContent = members.length > 1
				? targetLabel({ ...curData, comment: '' }) + ' +' + (members.length - 1)
				: targetLabel({ ...curData, comment: '' });
			if (curData.source?.ref) {
				sourceEl.style.display = 'block';
				const trail = componentTrail(curData.source, true);
				sourceEl.textContent = '◈ ' + (trail || curData.source.ref) + (curData.source.viaAncestor ? ' (ancestor)' : '');
				sourceEl.title = curData.source.ref + (trail ? ' | ' + trail : '');
			} else if (curData.source?.status === 'svelte-production-build') {
				sourceEl.style.display = 'block';
				sourceEl.textContent = '◈ Svelte production build · source mapping unavailable';
				sourceEl.title = 'Run the page in Svelte development mode to expose component source locations';
			} else {
				sourceEl.style.display = 'none';
				sourceEl.title = '';
			}
			selEl.textContent = (curData.piercedLayer ? 'Passed through ' + curData.piercedLayer + ' \u00b7 ' : '') + (compactAncestorChain(curData.selector) || curData.selector);
			if (curData.text) {
				quoteEl.style.display = 'block';
				quoteEl.textContent = '\u201c' + curData.text + '\u201d';
			} else {
				quoteEl.style.display = 'none';
			}
		}
		renderHeader();

		// Selection list \u2014 built below, populated by renderMembers().
		const selBox = document.createElement('div');
		selBox.className = 'rf-sel';
		const selHead = document.createElement('div');
		selHead.className = 'rf-sel-head';
		const selCount = document.createElement('span');
		const similarBtn = document.createElement('button');
		similarBtn.className = 'rf-btn rf-btn-sm';
		similarBtn.textContent = '⧉ Select similar';
		const addBtn = document.createElement('button');
		addBtn.className = 'rf-btn rf-btn-sm';
		addBtn.textContent = '+ Add element';
		selHead.appendChild(selCount);
		selHead.appendChild(similarBtn);
		selHead.appendChild(addBtn);
		const selList = document.createElement('div');
		selList.className = 'rf-sel-list';
		selBox.appendChild(selHead);
		selBox.appendChild(selList);
		popover.appendChild(selBox);
		// Keyboard equivalent of the row hover preview: focusing a row's \u2605/\u00d7
		// outlines that member, focus leaving the list restores the primary.
		selList.addEventListener('focusin', (e) => {
			const row = e.target.closest?.('.rf-sel-row');
			if (!row) return;
			const idx = [...selList.querySelectorAll('.rf-sel-row')].indexOf(row);
			const m = members[idx];
			if (m) showOutline(m, idx === 0 ? 'target' : 'member');
		});
		selList.addEventListener('focusout', restoreEditorOutline);

		// Zoom row \u2014 walk the tree to retarget. Ambiguous for a group, so hidden there.
		const zoomRow = document.createElement('div');
		zoomRow.className = 'rf-zoom-row';
		const upBtn = document.createElement('button');
		upBtn.textContent = '\u25B2';
		upBtn.title = 'Parent';
		upBtn.setAttribute('aria-label', 'Parent');
		const downBtn = document.createElement('button');
		downBtn.textContent = '\u25BC';
		downBtn.title = 'First child';
		downBtn.setAttribute('aria-label', 'First child');
		const prevBtn = document.createElement('button');
		prevBtn.textContent = '\u25C0';
		prevBtn.title = 'Previous sibling';
		prevBtn.setAttribute('aria-label', 'Previous sibling');
		const nextBtn = document.createElement('button');
		nextBtn.textContent = '\u25B6';
		nextBtn.title = 'Next sibling';
		nextBtn.setAttribute('aria-label', 'Next sibling');
		const zoomTag = document.createElement('span');
		zoomTag.className = 'rf-zoom-tag';
		zoomTag.textContent = compactLabel(zoomTarget);

		function repositionTo(target) {
			const r = getFixedRect(target);
			placePopoverAt(host, r, popover.offsetHeight || 480, true);
		}

		// Everything that has to agree with the current selection: the page markers,
		// which elements live style edits drive, and the list itself. Re-applying the
		// pending edits after retargeting is what carries a tweak onto a newly added
		// member and lifts it off one that was just removed.
		function syncSelection() {
			members = members.filter(m => m?.isConnected);
			if (!members.length) { setLostState(); return; }
			if (!zoomTarget?.isConnected) {
				// Revival after a loss: the old primary is gone, so header, zoom
				// and style seeding must re-seat on the first surviving member
				// instead of describing the disconnected element forever.
				zoomTarget = members[0];
				curData = capturableEl(members[0]).data;
				zoomTag.textContent = compactLabel(members[0]);
				refreshStyleInputs();
			}
			// Reviving from a lost state must undo everything setLostState changed.
			popover.classList.remove('rf-lost');
			selEl.classList.remove('rf-lost-status');
			similarBtn.disabled = false;
			submitBtn.title = '';
			renderHeader();
			// Badge the non-primary members 1..N; the primary is called out as 1 in
			// the selection header, so the visible numbering never starts at 2.
			// The popover's header calls members[0] "1", so non-primary badges
			// must continue at 2 — otherwise the same ordinal names two different
			// elements across the chord and popover states.
			setSelectionMarkers(members.slice(1), 1);
			setStyleTargets(members);
			if (!suppressStyleReplay) for (const k in adjustedStyles) applyStyle(k, adjustedStyles[k], adjustedStyles);
			renderMembers();
			// Keep the primary ring on for the whole edit. Hover used to be the
			// only way to see it, which left touch and keyboard with no on-page
			// cue once the popover opened (#92).
			showEditorOutline(zoomTarget);
		}

		// Every selected element left the DOM (SPA swap, re-render). Keep the draft
		// visible and submit-able: curData still contains the captured target details,
		// and a chord-add can revive the popover.
		function setLostState() {
			clearEditorOutline();
			setSelectionMarkers([]);
			setStyleTargets([]);
			popover.classList.add('rf-lost');
			titleEl.textContent = 'Element no longer on page';
			sourceEl.style.display = 'none';
			selEl.classList.add('rf-lost-status');
			selEl.textContent = 'Source element gone — captured details will still be saved \u00b7 ' + (curData.selector || '');
			quoteEl.style.display = 'none';
			selList.innerHTML = '';
			selList.style.display = 'none';
			zoomRow.style.display = 'none';
			// Nothing found: the stale count/hint and a Select-similar aimed at a
			// disconnected element only confuse. Add-element stays available \u2014
			// picking a live element is exactly how a lost draft revives.
			selCount.textContent = 'Selection \u2014 none found';
			primaryHint.style.display = 'none';
			similarBtn.disabled = true;
			submitBtn.title = 'The selected element is gone — captured details will be saved';
		}

		function setPrimary(next) {
			if (!next) return;
			zoomTarget = next;
			curData = capturableEl(next).data;
			zoomTag.textContent = compactLabel(next);
			syncSelection();
			refreshStyleInputs();
			repositionTo(next);
			announceState('Now targeting ' + compactLabel(next));
		}

		// renderMembers rebuilds the rows, destroying the button just clicked;
		// without this, keyboard focus falls to <body> mid-selection-editing.
		// Land on the same row's × (the row that took its place), or Add element
		// when the list itself is gone.
		function focusMemberControl(rowIndex) {
			const rows = [...selList.querySelectorAll('.rf-sel-row')];
			if (!rows.length) { addBtn.focus({ preventScroll: true }); return; }
			const row = rows[Math.min(Math.max(rowIndex, 0), rows.length - 1)];
			const del = [...row.querySelectorAll('.rf-sel-act')].find(b => b.textContent === '×');
			(del || row.querySelector('.rf-sel-act'))?.focus({ preventScroll: true });
		}

		// Dim zoom directions that have nowhere to go (no parent/child/sibling),
		// so a dead click reads as unavailable instead of broken. aria-disabled
		// plus tabIndex -1: real disabled would drop focus from the button the
		// user just pressed to zoom here, and a Tab stop that does nothing is
		// its own small trap.
		function syncZoomButtons() {
			const setOff = (btn, off) => { btn.classList.toggle('rf-zoom-off', off); btn.setAttribute('aria-disabled', String(off)); btn.tabIndex = off ? -1 : 0; };
			const doc = zoomTarget.ownerDocument || document;
			const p = zoomTarget.parentElement;
			setOff(upBtn, !p || p === doc.body || p === doc.documentElement);
			setOff(downBtn, !zoomTarget.firstElementChild);
			setOff(prevBtn, !zoomTarget.previousElementSibling);
			setOff(nextBtn, !zoomTarget.nextElementSibling);
		}

		function renderMembers() {
			const total = members.length + missingMembers.length;
			selCount.textContent = 'Selection — ' + total + (total === 1 ? ' element' : ' elements');
			selList.innerHTML = '';
			// A one-row list is pure noise; the header already names that element.
			selList.style.display = total > 1 ? 'block' : 'none';
			zoomRow.style.display = total > 1 ? 'none' : 'flex';
			// The primary explainer is only meaningful once a group exists; for a
			// single element it is a clipped line of noise above the tabs.
			primaryHint.style.display = total > 1 ? 'block' : 'none';
			syncZoomButtons();
			if (missingMembers.length) {
				const status = document.createElement('div');
				status.className = 'rf-sel-status';
				status.textContent = members.length + ' of ' + total + ' elements still found';
				selList.appendChild(status);
			}
			if (members.length > 1 || missingMembers.length) {
				const labels = members.map(compactLabel);
				members.forEach((m, i) => {
					const row = document.createElement('div');
					row.className = 'rf-sel-row' + (i === 0 ? ' primary' : '');
					const name = document.createElement('span');
					name.className = 'rf-sel-name';
					const label = labels[i];
					name.textContent = (i === 0 ? '● ' : '○ ') + label + (labels.filter(l => l === label).length > 1 ? ' (' + positionalLabel(m) + ')' : '');
					const memberSource = capturableEl(m).data.source;
					name.title = describeElement(m) + (memberSource?.ref ? '\nSource: ' + (componentTrail(memberSource, true) || memberSource.ref) : '');
					row.appendChild(name);
					if (i > 0) {
						const star = document.createElement('button');
						star.className = 'rf-sel-act';
						star.textContent = '★';
						star.title = 'Make primary';
						star.setAttribute('aria-label', 'Make primary');
						star.addEventListener('click', () => {
							touchDraft();
							members.splice(i, 1);
							members.unshift(m);
							setPrimary(m);
							focusMemberControl(0);
						});
						row.appendChild(star);
					}
					const del = document.createElement('button');
					del.className = 'rf-sel-act';
					del.textContent = '×';
					del.title = 'Remove from selection';
					del.setAttribute('aria-label', 'Remove from selection');
					del.addEventListener('click', () => {
						touchDraft();
						members.splice(i, 1);
						if (i === 0) setPrimary(members[0]);
						else {
							syncSelection();
							const totalLeft = members.length + missingMembers.length;
							announceState('Element removed, ' + totalLeft + (totalLeft === 1 ? ' element' : ' elements') + ' selected');
						}
						focusMemberControl(i);
					});
					row.appendChild(del);
					row.addEventListener('mouseenter', () => showOutline(m, i === 0 ? 'target' : 'member'));
					row.addEventListener('mouseleave', restoreEditorOutline);
					selList.appendChild(row);
				});
				missingMembers.forEach((ref, i) => {
					const row = document.createElement('div');
					row.className = 'rf-sel-row missing';
					const name = document.createElement('span');
					name.className = 'rf-sel-name';
					name.textContent = '○ ' + compactRefLabel(ref) + ' (not found)';
					name.title = ref.selector || 'Could not resolve selector';
					// Repair (#81): a stored candidate that uniquely re-resolves under
					// the same tag/text sanity as reopen is offered explicitly; the
					// repaired selector joins the draft and persists only on Submit.
					const repairCands = (ref.selectorCandidates || [])
						.map(c => ({ c, el: resolveStoredMember({ ...ref, selector: c.value }) }))
						.filter(x => x.el).slice(0, 3);
					for (const { c, el } of repairCands) {
						const repair = document.createElement('button');
						repair.className = 'rf-sel-act';
						repair.textContent = 'Repair';
						repair.title = 'Use ' + c.kind + ' selector: ' + c.value;
						repair.setAttribute('aria-label', 'Repair member selector with ' + c.kind + ' candidate');
						repair.addEventListener('click', () => {
							touchDraft();
							// No ref mutation: Submit recaptures from the live element,
							// so Cancel leaves the stored row exactly as it was.
							missingMembers.splice(i, 1);
							members.push(el);
							syncSelection();
							showToast('Selector repaired in draft');
						});
						row.appendChild(repair);
					}
					const del = document.createElement('button');
					del.className = 'rf-sel-act';
					del.textContent = '×';
					del.title = 'Drop unresolvable member';
					del.setAttribute('aria-label', 'Drop unresolvable member');
					del.addEventListener('click', () => {
							touchDraft();
							missingMembers.splice(i, 1);
							renderMembers();
							focusMemberControl(members.length + i);
							const totalLeft = members.length + missingMembers.length;
							announceState('Element removed, ' + totalLeft + (totalLeft === 1 ? ' element' : ' elements') + ' selected');
						});
					row.appendChild(name);
					row.appendChild(del);
					selList.appendChild(row);
				});
			}
			renderHeader();
		}

		// Direct siblings are predictable repeated peers and avoid sweeping unrelated page content.
		// When the primary carries its own Svelte dev metadata, siblings rendered by
		// the same component file are a stronger signal than tag+class — but only
		// elements with their OWN metadata count (inherited/viaAncestor would sweep
		// in shared wrappers), and we fall back to the class signature otherwise.
		function directSvelteFile(el) {
			const meta = readSvelteMeta(el);
			// meta may be {file} without {loc}: frameFromSvelteNode accepts either
			// shape, so resolve the file the same way here instead of assuming loc.
			return meta ? (meta.loc?.file || meta.file || null) : null;
		}

		function selectSimilar() {
			if (similarAdded.length) {
				// The user may have promoted one of the added siblings to primary, in
				// which case undo drops it and the popover has to re-seat onto a member
				// that is still selected — otherwise the saved annotation would describe
				// an element the user just removed.
				const droppedPrimary = similarAdded.includes(members[0]);
				members = members.filter(member => !similarAdded.includes(member));
				similarAdded = [];
				similarBtn.textContent = '⧉ Select similar';
				if (droppedPrimary) setPrimary(members[0]);
				else syncSelection();
				showToast('Similar selection undone');
				return;
			}
			const directFile = directSvelteFile(zoomTarget);
			let allMatches;
			if (directFile) {
				allMatches = [...(zoomTarget.parentElement?.children || [])].filter(candidate => {
					if (candidate === zoomTarget) return false;
					const f = directSvelteFile(candidate);
					return f && f === directFile && !members.includes(candidate);
				});
			} else {
				const signature = filterClasses(classNameOf(zoomTarget)).sort().join(' ');
				allMatches = [...(zoomTarget.parentElement?.children || [])].filter(candidate => {
					return candidate.tagName === zoomTarget.tagName && filterClasses(classNameOf(candidate)).sort().join(' ') === signature;
				}).filter(candidate => !members.includes(candidate));
			}
			const matches = allMatches.slice(0, SIMILAR_MAX);
			if (!matches.length) { showToast('No similar siblings found'); return; }
			similarAdded = matches;
			touchDraft();
			members.push(...matches);
			similarBtn.textContent = 'Undo similar selection';
			syncSelection();
			showToast('Added ' + matches.length + ' similar element' + (matches.length === 1 ? '' : 's') + (directFile ? ' by component' : '') + (allMatches.length > SIMILAR_MAX ? ' (capped at ' + SIMILAR_MAX + ')' : ''));
		}

		similarBtn.addEventListener('click', selectSimilar);

		addBtn.addEventListener('click', () => {
			revertStyles();
			enterPick('member', zoomTarget, curData, currentDraft());
		});

		// Retargeting resets style edits: they belong to the element they were made
		// against, so we put that one back before moving on.
		function setZoomTarget(next) {
			if (!next || next === zoomTarget) return;
			touchDraft();
			revertStyles();
			for (const k in adjustedStyles) delete adjustedStyles[k];
			members[0] = next;
			setPrimary(next);
		}

		upBtn.addEventListener('click', () => {
			const p = zoomTarget.parentElement;
			const ownerDoc = zoomTarget.ownerDocument || document;
			if (p && p !== ownerDoc.body && p !== ownerDoc.documentElement) setZoomTarget(p);
		});
		downBtn.addEventListener('click', () => setZoomTarget(zoomTarget.firstElementChild));
		prevBtn.addEventListener('click', () => setZoomTarget(zoomTarget.previousElementSibling));
		nextBtn.addEventListener('click', () => setZoomTarget(zoomTarget.nextElementSibling));
		zoomRow.appendChild(upBtn);
		zoomRow.appendChild(downBtn);
		zoomRow.appendChild(prevBtn);
		zoomRow.appendChild(nextBtn);
		zoomRow.appendChild(zoomTag);
		popover.appendChild(zoomRow);
		const primaryHint = document.createElement('div');
		primaryHint.className = 'rf-primary-hint';
		primaryHint.textContent = '1 \u25cf Primary \u2014 controls styles, zoom, destination, and exported Where';
		popover.appendChild(primaryHint);

		// Tab row — a real tab pattern, so the selected panel and its relationship
		// to the tab are available to assistive tech, not just a CSS class.
		const tabRow = document.createElement('div');
		tabRow.className = 'rf-tab-row';
		tabRow.setAttribute('role', 'tablist');
		tabRow.setAttribute('aria-label', 'Feedback editor');
		const commentTab = document.createElement('button');
		commentTab.className = 'rf-tab-btn active';
		commentTab.textContent = 'Comment';
		commentTab.id = 'rf-tab-comment';
		commentTab.setAttribute('role', 'tab');
		commentTab.setAttribute('aria-controls', 'rf-panel-comment');
		commentTab.setAttribute('aria-selected', 'true');
		commentTab.tabIndex = 0;
		const stylesTab = document.createElement('button');
		stylesTab.className = 'rf-tab-btn';
		stylesTab.textContent = 'Styles';
		stylesTab.id = 'rf-tab-styles';
		stylesTab.setAttribute('role', 'tab');
		stylesTab.setAttribute('aria-controls', 'rf-panel-styles');
		stylesTab.setAttribute('aria-selected', 'false');
		stylesTab.tabIndex = -1;
		tabRow.appendChild(commentTab);
		tabRow.appendChild(stylesTab);
		popover.appendChild(tabRow);

		// Comment body
		const commentBody = document.createElement('div');
		commentBody.id = 'rf-panel-comment';
		commentBody.setAttribute('role', 'tabpanel');
		commentBody.setAttribute('aria-labelledby', 'rf-tab-comment');
		const ta = document.createElement('textarea');
		ta.className = 'rf-popover-ta';
		ta.setAttribute('aria-label', 'Feedback comment');
		ta.placeholder = isCoarsePointer() ? 'What should change?' : 'What should change? (⌘/Ctrl+Enter to submit)';
		if (initial?.comment) ta.value = initial.comment;
		commentBody.appendChild(ta);

		// Category bar
		const catBar = document.createElement('div');
		catBar.className = 'rf-cat-bar';
		let selCat = initial?.category || activeCategory;
		for (const c of CATEGORIES) {
			const btn = document.createElement('button');
			btn.className = 'rf-cat-btn' + (c.id === selCat ? ' active' : '');
			btn.setAttribute('aria-pressed', String(c.id === selCat));
			btn.textContent = c.label;
			btn.addEventListener('click', () => {
				catBar.querySelectorAll('.rf-cat-btn').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
				btn.classList.add('active');
				btn.setAttribute('aria-pressed', 'true');
				selCat = c.id;
			});
			catBar.appendChild(btn);
		}
		commentBody.appendChild(catBar);

		// Pick destination
		let destData = initial?.destination || null;
		// A reflex Escape must not nuke real work, but a pristine draft closes
		// normally. Compare against the OPENING state, not emptiness: clearing a
		// destination or resetting saved tweaks is work, while reopening an
		// annotation that already has them is not.
		const openComment = initial?.comment || '';
		const openCategory = initial?.category || activeCategory;
		const openStyles = JSON.stringify(adjustedStyles);
		const openDest = JSON.stringify(destData || null);
		const openMembers = members.slice();
		const openMissing = missingMembers.slice();
		draftFingerprint = () => JSON.stringify([
			ta.value, selCat, adjustedStyles, destData,
			members.map(m => m.isConnected ? describeElement(m) : null),
			missingMembers.map(r => r.selector)
		]);
		popoverDraftGuard = () => {
			// Membership counts only changes the USER made. The page removing an
			// element (partial/total loss re-sync) is not draft work: comparing
			// against the opening snapshot naively would make a pristine lost
			// popover demand two Escapes. Survivors keep their opening order;
			// additions, user removals of still-connected members, and
			// promotions (reorder) all count.
			const openSurvivors = openMembers.filter(m => members.includes(m));
			const membershipDirty = members.some(m => !openMembers.includes(m))
				|| openMembers.some(m => m.isConnected && !members.includes(m))
				|| members.some((m, i) => m !== openSurvivors[i]);
			return ta.value !== openComment
				|| selCat !== openCategory
				|| JSON.stringify(adjustedStyles) !== openStyles
				|| JSON.stringify(destData || null) !== openDest
				|| membershipDirty
				|| missingMembers.length !== openMissing.length
				|| missingMembers.some((r, i) => r !== openMissing[i]);
		};
		draftEscSignature = null;
		activeEditRef = initial?.editRef || null;

		const destRow = document.createElement('div');
		destRow.className = 'rf-dest-row';
		const destBtn = document.createElement('button');
		destBtn.className = 'rf-btn rf-dest-btn';
		destBtn.textContent = destData ? 'Change destination' : 'Pick destination';
		const destTag = document.createElement('span');
		destTag.className = 'rf-dest-tag';
		if (destData) {
			destTag.textContent = '\u2192 ' + (compactAncestorChain(destData.selector, 2) || destData.selector)
				+ (destData.text ? ' \u00b7 ' + destData.text.slice(0, 32) : '');
			destTag.title = (destData.source?.ref ? 'Source: ' + (componentTrail(destData.source, true) || destData.source.ref) + '\n' : '')
				+ destData.selector;
		}
		const destClear = document.createElement('button');
		destClear.className = 'rf-btn rf-btn-sm';
		destClear.textContent = '\u00d7';
		destClear.title = 'Clear destination';
		destClear.setAttribute('aria-label', 'Clear destination');
		destClear.style.display = destData ? 'block' : 'none';
		destClear.addEventListener('click', () => {
			touchDraft();
			destData = null;
			destTag.textContent = '';
			destClear.style.display = 'none';
			destBtn.textContent = 'Pick destination';
			// Hiding the focused × would drop focus to <body>; park it on the
			// destination button that now describes the cleared state.
			destBtn.focus({ preventScroll: true });
		});
		// Everything the popover would lose by closing for a pick mode. Reopening
		// against the zoomed element means retargeting isn't lost either.
		function currentDraft() {
			return {
				comment: ta.value,
				category: selCat,
				adjustedStyles: { ...adjustedStyles },
				styleRestore: pendingStyleRestore(),
				destination: destData,
				members: [...members],
				missingMembers: [...missingMembers],
				editIndex: initial?.editIndex,
				editRef: initial?.editRef || null,
			};
		}

		destBtn.addEventListener('click', () => {
			revertStyles();
			enterPick('destination', zoomTarget, curData, currentDraft());
		});
		destRow.appendChild(destBtn);
		destRow.appendChild(destTag);
		destRow.appendChild(destClear);
		commentBody.appendChild(destRow);

		popover.appendChild(commentBody);

		// Styles body
		const stylesBody = document.createElement('div');
		stylesBody.id = 'rf-panel-styles';
		stylesBody.setAttribute('role', 'tabpanel');
		stylesBody.setAttribute('aria-labelledby', 'rf-tab-styles');
		stylesBody.style.display = 'none';
		const stylesGrid = document.createElement('div');
		stylesGrid.className = 'rf-styles-grid';
		// One cell per property — label directly above its input, so the 2-column
		// grid pairs them visually. Appending every label first and every input
		// second would lay out two separate blocks and mislabel every row.
		// Keep each input paired with its property so seeding and resetting can't
		// drift out of alignment.
		const styleInputs = new Map();
		for (const ap of ADJUSTABLE_PROPS) {
			const cell = document.createElement('div');
			const label = document.createElement('label');
			label.textContent = ap.label;
			const inp = document.createElement('input');
			inp.id = 'rf-style-' + ap.key;
			label.htmlFor = inp.id;
			if (ap.isRange) {
				inp.type = 'range';
				inp.min = ap.min;
				inp.max = ap.max;
				inp.step = ap.step;
				inp.addEventListener('input', () => applyStyle(ap.key, inp.value, adjustedStyles));
			} else {
				inp.type = 'text';
				inp.placeholder = '\u2014';
				inp.addEventListener('input', () => applyStyle(ap.key, inp.value.trim(), adjustedStyles));
				inp.addEventListener('keydown', (e) => {
					if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
					e.preventDefault();
					const match = inp.value.match(/^(-?[\d.]+)(.*)$/);
					if (!match) return;
					let num = parseFloat(match[1]);
					const unit = match[2] || '';
					const step = e.shiftKey ? 10 : Math.abs(num) < 1 ? 0.1 : 1;
					num = Math.round((num + (e.key === 'ArrowUp' ? step : -step)) * 100) / 100;
					inp.value = num + unit;
					applyStyle(ap.key, inp.value.trim(), adjustedStyles);
				});
			}
			styleInputs.set(ap, inp);
			cell.appendChild(label);
			cell.appendChild(inp);
			stylesGrid.appendChild(cell);
		}

		// Seed inputs from the current element, preferring any pending edit.
		refreshStyleInputs = () => {
			for (const [ap, inp] of styleInputs) {
				const val = adjustedStyles[ap.key] || curData.styles?.[ap.key] || '';
				if (ap.isRange) {
					const v = parseFloat(val);
					inp.value = isNaN(v) ? 1 : v;
				} else {
					inp.value = val;
				}
			}
		};
		refreshStyleInputs();

		stylesBody.appendChild(stylesGrid);
		const resetBtn = document.createElement('button');
		resetBtn.className = 'rf-btn rf-btn-sm';
		resetBtn.textContent = 'Reset';
		resetBtn.style.cssText = 'margin-top:6px';
		resetBtn.addEventListener('click', () => {
			touchDraft();
			setStyleTargets(styleTargets);
			for (const k in adjustedStyles) delete adjustedStyles[k];
			refreshStyleInputs();
			showToast('Styles reset');
		});
		stylesBody.appendChild(resetBtn);
		popover.appendChild(stylesBody);

		// Tab switching keeps semantics and roving focus in step with the visuals.
		function selectTab(which) {
			const comment = which === 'comment';
			commentTab.classList.toggle('active', comment);
			stylesTab.classList.toggle('active', !comment);
			commentTab.setAttribute('aria-selected', String(comment));
			stylesTab.setAttribute('aria-selected', String(!comment));
			commentTab.tabIndex = comment ? 0 : -1;
			stylesTab.tabIndex = comment ? -1 : 0;
			commentBody.style.display = comment ? 'block' : 'none';
			stylesBody.style.display = comment ? 'none' : 'block';
			(comment ? commentTab : stylesTab).focus({ preventScroll: true });
		}
		commentTab.addEventListener('click', () => selectTab('comment'));
		stylesTab.addEventListener('click', () => selectTab('styles'));
		tabRow.addEventListener('keydown', (e) => {
			// Only unmodified keys belong to the tabs pattern; browser shortcuts
			// such as Cmd/Ctrl+Arrow must keep their own meaning.
			if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
			let next = null;
			if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') next = commentTab.tabIndex === 0 ? stylesTab : commentTab;
			else if (e.key === 'Home') next = commentTab;
			else if (e.key === 'End') next = stylesTab;
			if (!next) return;
			e.preventDefault();
			e.stopPropagation();
			selectTab(next === commentTab ? 'comment' : 'styles');
		});

		// Actions
		// The non-primary members, frozen into the shape the export and storage use.
		function memberRefs() {
			const refs = members.slice(1).filter(m => m.isConnected).map(captureRef).concat(missingMembers);
			// Candidate storage is capped per annotation: a large similar-set
			// would multiply candidate bytes by group size for little repair value.
			if (members.length > 10) for (const r of refs) r.selectorCandidates = null;
			return refs.length ? refs : null;
		}

		// Restore points for the tweaks about to be committed, keyed by selector so
		// the panel's Revert button can put the page back after Submit. Only
		// elements we actually touched are captured; members that never resolve
		// again simply can't be reverted.
		function pendingStyleRestore() {
			if (!styleSnapshot || !Object.keys(adjustedStyles).length) return null;
			const restore = [];
			for (const el of styleTargets) {
				if (!styleSnapshot.has(el)) continue;
				const selector = describeElement(el);
				if (!selector) continue;
				restore.push({ selector, framePath: framePathFor(el), style: styleSnapshot.get(el) });
			}
			return restore.length ? {
				primary: curData.selector,
				primaryFramePath: curData.framePath || framePathFor(members[0]),
				targets: restore,
			} : null;
		}

		// One shape-builder for Submit and Cut — the two paths construct the same
		// annotation record and must never drift apart.
		function buildAnnotationData(comment) {
			return {
				...curData,
				comment,
				url: curData.url || safeUrl(location.href),
				pageTitle: document.title,
				category: selCat,
				adjustedStyles: Object.keys(adjustedStyles).length ? { ...adjustedStyles } : null,
				styleRestore: pendingStyleRestore(),
				destination: destData,
				targets: memberRefs(),
			};
		}

		function submit() {
			// Keep the reviewer's prose intact: tweaks are rendered once by the
			// exporter's Tweak: block, not appended to the stored comment.
			const comment = ta.value.trim();
			if (!comment && !Object.keys(adjustedStyles).length) { showToast('Please enter a comment or adjust a style'); return; }
			const annotationData = buildAnnotationData(comment);
			let written = null;
			const { ok: saved, readOnly: savedReadOnly } = commit(() => {
				// Replace by identity, not raw index: the panel can delete other
				// rows while this popover is open, shifting indices. If the
				// original record is gone, append instead of overwriting a
				// stranger that slid into its slot.
				const ref = initial?.editRef;
				const at = ref ? annotations.indexOf(ref) : -1;
				const previous = at >= 0 ? annotations[at]
					: (Number.isInteger(initial?.editIndex) && !ref ? annotations[initial.editIndex] : null);
				// Editing replaces the existing record. Keep its id, otherwise the
				// merge-on-save sees a new row and revives the old one from storage.
				const replacement = makeAnnotation({
					...annotationData,
					id: previous?.id || annotationData.id,
					ts: Date.now()
				});
				written = replacement;
				if (at >= 0) annotations[at] = replacement;
				else if (previous) annotations[initial.editIndex] = replacement;
				else annotations.push(replacement);
			}, { quietFail: true });
			if (!saved) { showToast(savedReadOnly ? 'Not saved \u2014 saved data uses a newer format; update Rapid Feedback' : 'Not saved \u2014 storage full; export before closing', 'error'); return; }
			clearStoredDraft();
			keepStyles();
			hidePopover();
			showToast('Saved');
			// A save with the panel open has a visible post-condition: reveal the
			// card that was just written, whether it was appended or edited in place.
			if (panelRoot && panelEl && panelEl.style.display !== 'none' && panelListEl && written) {
				const at = annotations.indexOf(written);
				const card = panelCategoryFilter ? null
					: panelListEl.querySelector('.rf-card[data-idx="' + at + '"]');
				if (card) {
					// Scroll only the list, never the page: scrollIntoView also
					// drags every scrollable ancestor along, page included.
					const listRect = panelListEl.getBoundingClientRect();
					const cr = card.getBoundingClientRect();
					if (cr.top < listRect.top) panelListEl.scrollTop -= listRect.top - cr.top;
					else if (cr.bottom > listRect.bottom) panelListEl.scrollTop += cr.bottom - listRect.bottom;
				}
				else panelListEl.scrollTop = panelSortNewest ? 0 : panelListEl.scrollHeight;
			}
		}

		const actions = document.createElement('div');
		actions.className = 'rf-actions';
		const cancelBtn = document.createElement('button');
		cancelBtn.className = 'rf-btn';
		cancelBtn.textContent = 'Cancel';
		cancelBtn.addEventListener('click', () => {
			// Touch fat-finger guard: a dirty draft needs a second tap to
			// discard (the proven armed-delete pattern); pristine drafts
			// and fine pointers keep the immediate cancel.
			if (isCoarsePointer() && draftDirty() && !cancelBtn.classList.contains('rf-btn-armed')) {
				const original = cancelBtn.textContent;
				cancelBtn.classList.add('rf-btn-armed');
				cancelBtn.textContent = 'Tap again to discard';
				setTimeout(() => { if (cancelBtn.isConnected) { cancelBtn.classList.remove('rf-btn-armed'); cancelBtn.textContent = original; } }, 3000);
				return;
			}
			cancelPopover();
		});
		const cutBtn = document.createElement('button');
		cutBtn.className = 'rf-btn';
		cutBtn.textContent = 'Cut';
		cutBtn.addEventListener('click', async () => {
			const ann = makeAnnotation(buildAnnotationData(ta.value.trim() || '(no comment)'));
			const hostAtCut = popoverEl;
			const ok = await copyText(toMarkdown([ann]));
			// Identity guard: if this popover was replaced during the await, a
			// late success must not hide the newer draft.
			if (ok && popoverEl === hostAtCut) { clearStoredDraft(); hidePopover(); }
			else if (!ok) showToast('Copy failed — draft kept', 'error');
		});
		const submitBtn = document.createElement('button');
		submitBtn.className = 'rf-btn rf-btn-primary';
		submitBtn.textContent = 'Submit';
		submitBtn.addEventListener('click', submit);
		actions.appendChild(cancelBtn);
		actions.appendChild(cutBtn);
		actions.appendChild(submitBtn);
		popover.appendChild(actions);

		ta.addEventListener('keydown', (e) => {
			e.stopPropagation();
			if (IS_SAVE_KEY(e)) { e.preventDefault(); submit(); }
		});
		ta.addEventListener('keydown', (e) => { if (e.key === 'Escape') e.stopPropagation(); }, true);
		// Typing is a deliberate draft mutation: schedule the session mirror.
		// (Dirtiness itself stays fingerprint-derived; this only arms the save.)
		ta.addEventListener('input', () => touchDraft());

		root.appendChild(popover);
		containTab(root, popover);

		host.style.position = 'fixed';
		placePopoverAt(host, getFixedRect(el), popover.offsetHeight || 480, true);

		popoverEl = host;
		popoverRoot = root;
		// Lets a chord gesture grow this selection instead of replacing the popover.
		popoverApi = {
			addMembers(els) {
				const fresh = els.filter(m => m?.isConnected && !members.includes(m));
				if (!fresh.length) { showToast('Already in the selection'); return; }
				touchDraft();
				members.push(...fresh);
				syncSelection();
				showToast('Added ' + fresh.length + ' element' + (fresh.length === 1 ? '' : 's'));
			}
		};
		// Draws the markers, points live styles at the whole selection and re-applies
		// any edits carried back from a pick mode.
		syncSelection();
		// State the selection cannot say for itself (#81): a fresh popover's
		// target is otherwise only visual, and missing members are a status line.
		if (missingMembers.length) {
			announceState(members.length + ' of ' + (members.length + missingMembers.length) + ' elements still found');
		} else if (!initial) {
			announceState('Annotating ' + compactLabel(el));
		}
		// syncSelection can grow/shrink the popover (selection list, zoom row);
		// re-place with the settled height before anyone sees it.
		placePopoverAt(host, getFixedRect(el), popover.offsetHeight || 480, true);
		startAnchor(host, () => zoomTarget);
		// SPA re-renders can remove every selected element mid-draft. The anchor loop
		// suspends when idle, so it can't be relied on to notice; a MutationObserver
		// stays silent until the page actually mutates, then runs one cheap
		// connectivity check. Revival is just syncSelection() re-running.
		let lastConnectedCount = members.length;
		const onDomChange = () => {
			// Any connectivity change re-syncs, not just total loss: without it a
			// partially removed group keeps showing (and saving) its dead members
			// with a stale count. syncSelection filters the dead, re-seats the
			// primary on a survivor, and drops to the lost state when none remain.
			const connectedCount = members.filter(m => m.isConnected).length;
			if (connectedCount !== lastConnectedCount) {
				lastConnectedCount = connectedCount;
				syncSelection();
				return;
			}
			if (members.some(m => m.isConnected)) {
				if (popover.classList.contains('rf-lost')) syncSelection();
				return;
			}
			if (!popover.classList.contains('rf-lost')) setLostState();
		};
		const watchedDocuments = new Set(members.map(member => member.ownerDocument));
		watchedDocuments.add(document);
		for (const ownerDoc of watchedDocuments) {
			if (ownerDoc?.documentElement) {
				const watcher = new MutationObserver(onDomChange);
				watcher.observe(ownerDoc.documentElement, { childList: true, subtree: true });
				domWatchers.push(watcher);
			}
		}
		syncFabPresentation();
		// On touch the keyboard would open before the user can verify the
		// target (and can cover Submit); tapping the field focuses it.
		if (!isCoarsePointer()) ta.focus({ preventScroll: true });
	}

	// A group is just the multi-member case of an annotation, so it reuses the same
	// popover — which gets it styles, destination and Cut for free.
	function showGroupPopover(targets) {
		if (!targets || targets.length < 2) return;
		showPopover(targets[0], capturableEl(targets[0]).data, { members: [...targets] });
	}

	// A selected element, frozen into the shape exports and storage read. Both
	// members and destinations use this one authority; raw attributes are kept
	// so labels/hints never have to parse values back out of an escaped selector.
	function captureRef(el) {
		const styles = getComputedStyles(el);
		const selector = describeElement(el);
		return {
			selector,
			selectorCandidates: selectorCandidates(el, selector),
			framePath: framePathFor(el),
			tag: el.tagName.toLowerCase(),
			text: stripBidi(getTextSnippet(el)),
			a11y: getA11y(el),
			rect: getBoundingRect(el),
			source: getSourceLoc(el),
			looks: getLooks(styles),
			href: el.getAttribute('href') || null,
			placeholder: el.getAttribute('placeholder') || null,
			name: el.getAttribute('name') || null,
			domId: el.id || null
		};
	}

	// Live style edits mutate the page. The restore point is the element's whole
	// inline `style` attribute captured before the first touch — restoring one raw
	// string is atomic and complete, even for properties other code changed in
	// the meantime (a per-property diff would miss those).
	function applyStyle(prop, val, adjustedStyles) {
		// Only values the element actually accepts count as tweaks: recording an
		// invalid value would export a tweak that was never on the page, and
		// would let an otherwise-empty submit pass as style-only. Invalid
		// behaves like empty (drops the tweak, removes the property) \u2014 which
		// also makes half-typed values inert until they become valid.
		let effective = val || null;
		if (effective) {
			try { if (typeof CSS !== 'undefined' && CSS.supports && !CSS.supports(prop, effective)) effective = null; }
			catch { effective = null; }
		}
		if (!effective) delete adjustedStyles[prop];
		else adjustedStyles[prop] = effective;
		for (const el of styleTargets) {
			if (styleSnapshot && !styleSnapshot.has(el)) styleSnapshot.set(el, el.getAttribute('style'));
			if (!effective) el.style.removeProperty(prop);
			else el.style.setProperty(prop, effective);
		}
	}

	// Point live editing at a new set of elements, putting the previous set back
	// first. Callers re-apply the pending edits afterwards if they still want them.
	function setStyleTargets(els) {
		revertStyles();
		styleTargets = els.slice();
		styleSnapshot = new Map();
	}

	// One restore primitive for live previews and saved post-submit undo.
	function restoreRawStyle(el, raw) {
		if (!el?.isConnected) return;
		if (raw === null || raw === undefined) el.removeAttribute('style');
		else el.setAttribute('style', raw);
	}

	function revertStyles() {
		if (!styleSnapshot) return;
		for (const [el, style] of styleSnapshot) restoreRawStyle(el, style);
		styleSnapshot = null;
	}

	// Keep the live edits on the page (used when the annotation is saved), so the
	// user can keep looking at what they just described.
	function keepStyles() {
		styleSnapshot = null;
		styleTargets = [];
	}

	// Post-submit undo: put every element a saved annotation tweaked back to its
	// pre-tweak inline style. Restore points are selector-keyed because the page
	// outlives the popover's live references; elements that no longer resolve are
	// reported so the card can say how much was actually undone.
	function revertSavedTweaks(a) {
		// A selector from another page can resolve to an unrelated element here.
		if (!a?.styleRestore || pageKey(a.url) !== pageKey(location.href)) return 0;
		let reverted = 0;
		for (const t of a.styleRestore.targets) {
			const el = resolveStoredMember(t);
			if (!el) continue;
			restoreRawStyle(el, t.style);
			reverted++;
		}
		if (reverted) showToast('Tweaks reverted on ' + reverted + ' element' + (reverted === 1 ? '' : 's'));
		else showToast('No tweaked elements found on this page');
		return reverted;
	}

	function hidePopover() {
		draftPersistHook = null;
		clearTimeout(draftSaveTimer);
		const editRefAtHide = activeEditRef;
		if (drag) {
			removeEventListener('pointermove', drag.move, true);
			removeEventListener('pointerup', drag.up, true);
			removeEventListener('pointercancel', drag.cancel || drag.up, true);
			for (const doc of drag.documents) {
				doc.removeEventListener('pointermove', drag.move, true);
				doc.removeEventListener('pointerup', drag.up, true);
				doc.removeEventListener('pointercancel', drag.cancel || drag.up, true);
			}
			drag = null;
		}
		for (const w of domWatchers) w.disconnect();
		domWatchers = [];
		// A deliberately dragged position survives across popovers — that's the
		// point of remembering it. Only an explicit Cancel/Esc resets it
		// (see cancelPopover).
		revertStyles();
		popoverApi = null;
		popoverDraftGuard = null;
		activeEditRef = null;
		draftEscSignature = null;
		if (popoverEl) { chromeHosts.delete(popoverEl); popoverEl.remove(); popoverEl = null; popoverRoot = null; }
		styleTargets = [];
		clearEditorOutline();
		clearSelectionMarkers();
		stopAnchor();
		const panelReturnEl = popoverPanelReturnEl;
		popoverPanelReturnEl = null;
		popoverSide = null;
		if (restoreFocusEl?.isConnected) {
			try { restoreFocusEl.focus({ preventScroll: true }); } catch {}
		} else if (panelReturnEl?.isConnected) {
			try { panelReturnEl.focus({ preventScroll: true }); } catch {}
		} else if (panelReturnEl && panelEl?.isConnected && panelEl.style.display !== 'none' && panelListEl) {
			// The panel rebuilt under the open popover (a save), so the exact
			// button is gone: refocus the edited card's Edit button instead.
			const editIdx = editRefAtHide ? annotations.findIndex(a => a === editRefAtHide || (editRefAtHide.id && a.id === editRefAtHide.id)) : -1;
			const card = editIdx >= 0 ? panelListEl.querySelector('.rf-card[data-idx="' + editIdx + '"]') : null;
			const target = card?.querySelector('.rf-btn-icon:not(.rf-btn-del):not(.rf-btn-revert)')
				|| panelCloseBtn();
			try { target?.focus({ preventScroll: true }); } catch {}
		} else {
			// No predecessor at all (chord click on a non-focusable element):
			// mirror closePanel's fallback so focus lands on the FAB instead of
			// <body>. Reveal first — it constructs the FAB on demand if this
			// session never revealed it — and let the grace timer take it away
			// again once focus moves on.
			revealFab();
			scheduleConcealFab();
			try { fabEl.btn.focus({ preventScroll: true }); } catch {}
		}
		restoreFocusEl = null;
		syncFabPresentation();
	}

	// One dismissal authority. Pick entry, route change, cancel and keyboard
	// recovery previously each hand-copied this sequence — one of those copies
	// already caused a click-through regression. Callers only pick options.
	function dismissTransient(reason, opts) {
		pickMode = null;
		setFeedbackCursor('');
		hidePickBanner();
		clearChordGesture();
		syncChromeClickThrough();
		hidePopover();
		if (opts && opts.resetOffset && popoverOffset) {
			popoverOffset = null;
			savePopoverOffset();
		}
		draftEscSignature = null;
	}

	// Cancel/Esc: discard the draft AND the dragged position — an explicit
	// "put everything back where it was" gesture.
	function cancelPopover() {
		clearStoredDraft();
		dismissTransient('cancel', { resetOffset: true });
	}

	// --- Popover dragging ---
	// The header is the grab handle. A pointer drag moves the popover by updating
	// its transform; the offset persists across popovers and reloads (per origin)
	// until Cancel/Esc resets it. Sub-4px movements are clicks, not drags.
	function beginPopoverDrag(e, host) {
		if (e.button != null && e.button !== 0) return;
		const startPointerId = e.pointerId != null ? e.pointerId : null;
		const startClient = topClientPoint(e);
		// Pointerdown on the non-focusable handle drops focus out of the
		// comment box; remember it so pointerup can hand it back.
		const activeAtDrag = host.shadowRoot?.activeElement || null;
		let base = popoverOffset || currentAutoPosition(host);
		let moved = false;
		const move = (ev) => {
			if (startPointerId != null && ev.pointerId !== startPointerId) return;
			const point = topClientPoint(ev);
			const dx = point.x - startClient.x;
			const dy = point.y - startClient.y;
			if (!moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
			moved = true;
			const { pad } = POPOVER_INSETS;
			const vb = viewportBox();
			popoverOffset = {
				x: clamp(base.x + dx, vb.left + pad, Math.max(vb.left + pad, vb.left + vb.width - POPOVER_W - pad)),
				y: clamp(base.y + dy, vb.top + pad, Math.max(vb.top + pad, vb.top + vb.height - measurePopover() - pad)),
			};
			applyPopoverPosition(host, popoverOffset.y, popoverOffset.x);
		};
		// pointercancel shares the pointerup teardown: a touch scroll/pinch
		// takeover cancels the pointer mid-drag, and without this the grabbing
		// cursor and userSelect stick and the move closure leaks.
		const finish = (ev) => {
			if (ev && startPointerId != null && ev.pointerId !== startPointerId) return;
			removeEventListener('pointermove', move, true);
			removeEventListener('pointerup', finish, true);
			removeEventListener('pointercancel', finish, true);
			for (const doc of drag.documents) {
				doc.removeEventListener('pointermove', move, true);
				doc.removeEventListener('pointerup', finish, true);
				doc.removeEventListener('pointercancel', finish, true);
			}
			drag = null;
			host.style.userSelect = '';
			document.documentElement.classList.remove('rf-dragging');
			if (activeAtDrag?.isConnected && popoverEl === host) { try { activeAtDrag.focus({ preventScroll: true }); } catch {} }
			anchor?.wake?.();
			if (moved) savePopoverOffset();
		};
		const documents = new Set([...feedbackEventDocuments].filter(doc => doc !== document));
		drag = { move, up: finish, cancel: finish, documents };
		addEventListener('pointermove', move, true);
		addEventListener('pointerup', finish, true);
		addEventListener('pointercancel', finish, true);
		for (const doc of documents) {
			doc.addEventListener('pointermove', move, true);
			doc.addEventListener('pointerup', finish, true);
			doc.addEventListener('pointercancel', finish, true);
		}
	}

	// Where the automatic placement would put the popover right now — the drag
	// baseline for the first drag before any offset exists. Mirrors the fallback
	// rect minus `right`: without it placePopover's side branches stay
	// unreachable for the synthetic rect, as today.
	function currentAutoPosition(host) {
		const el = anchor?.getTarget?.() || null;
		const vb = viewportBox();
		const r = el?.isConnected ? getFixedRect(el) : { bottom: vb.top + 80, left: Math.max(vb.left + POPOVER_INSETS.pad, vb.left + (vb.width - POPOVER_W) / 2), right: Math.max(vb.left + POPOVER_INSETS.pad, vb.left + (vb.width + POPOVER_W) / 2), top: vb.top + 80 };
		const pos = resolvePopoverPos(r, measurePopover(), false);
		return { x: pos.left, y: pos.top };
	}

	// --- Panel (shadow DOM) ---
	// Data updates rebuild only the card list — the panel chrome persists, so
	// scroll position and in-flight inline comment edits survive every save,
	// delete and clear instead of being blown away by an innerHTML wipe.
	function renderPanel() {
		ensurePanelShell();
		renderPanelList();
	}

	function ensurePanelShell() {
		if (panelRoot && panelListEl && panelEl?.isConnected) return;
		const { host, root } = createShadowRoot();
		host.style.cssText = `all:initial;position:fixed;top:0;right:0;z-index:${Z.surface}`;
		// Re-assert after cssText (which clears earlier !important declarations).
		hardenHost(host, true);
		panelEl = host;
		panelRoot = root;
		root.appendChild(shadowStyle());
		const ps = document.createElement('style');
		ps.textContent = panelStyles();
		root.appendChild(ps);
		adoptStyles(root);

		const panel = document.createElement('div');
		panel.className = 'rf-panel';
		panel.style.pointerEvents = 'auto';
		panel.setAttribute('role', 'dialog');
		// Not aria-modal for the same reason as the popover: the page and the
		// other surface stay live underneath; Tab cycling is containment only.
		panel.setAttribute('aria-label', 'Rapid Feedback panel');

		const header = document.createElement('div');
		header.className = 'rf-panel-header';
		const h2 = document.createElement('h2');
		h2.textContent = 'Rapid Feedback';
		const count = document.createElement('span');
		count.style.cssText = 'font-size:11px;color:#697783;font-weight:500';
		panelCountEl = count;
		count.textContent = String(annotations.length);
		const closeBtn = document.createElement('button');
		closeBtn.className = 'rf-btn-icon';
		closeBtn.style.cssText = 'font-size:20px';
		closeBtn.textContent = '\u00d7';
		closeBtn.setAttribute('aria-label', 'Close feedback panel');
		closeBtn.addEventListener('click', closePanel);
		const helpBtn = document.createElement('button');
		helpBtn.className = 'rf-btn-icon';
		helpBtn.textContent = '?';
		helpBtn.setAttribute('aria-label', 'Show feedback gestures');
		helpBtn.title = 'Show feedback gestures';
		helpBtn.addEventListener('click', () => showToast(isCoarsePointer()
			? 'Tap \u270f \u2192 Add feedback \u2192 tap a target \u00b7 or long-press an element \u00b7 \u2713 saves'
			: CHORD_HINT + ' · long-press · Alt+Shift+E · double-tap opens this panel · Alt+Shift+R returns the popover'));
		header.appendChild(h2);
		header.appendChild(count);
		header.appendChild(helpBtn);
		header.appendChild(closeBtn);

		const toolbar = document.createElement('div');
		toolbar.className = 'rf-panel-toolbar';
		function toolbarBtn(label, fn) {
			const b = document.createElement('button');
			b.className = 'rf-btn';
			b.textContent = label;
			b.addEventListener('click', fn);
			return b;
		}
		const copyBtn = toolbarBtn('Copy', async () => {
			if (!annotations.length) { showToast('Nothing to export'); return; }
			if (!(await copyText(toMarkdown(annotations)))) showToast('Copy failed \u2014 nothing was copied', 'error');
		});
		copyBtn.title = 'Copy feedback as Markdown';
		toolbar.appendChild(copyBtn);
		const jsonBtn = toolbarBtn('JSON', async () => {
			if (!annotations.length) { showToast('Nothing to export'); return; }
			if (!(await copyText(JSON.stringify(toFeedbackJSON(annotations))))) showToast('Copy failed \u2014 nothing was copied', 'error');
		});
		jsonBtn.title = 'Copy feedback as JSON';
		toolbar.appendChild(jsonBtn);
		const sortBtn = toolbarBtn(panelSortNewest ? 'Newest first' : 'Oldest first', () => {
			panelSortNewest = !panelSortNewest;
			sortBtn.textContent = panelSortNewest ? 'Newest first' : 'Oldest first';
			panelListScrollReset = true;
			renderPanelList();
		});
		sortBtn.title = 'Change the order of saved feedback';
		toolbar.appendChild(sortBtn);
		const filterBtn = toolbarBtn('Filter: All', () => {
			const ids = [null, ...CATEGORIES.map(c => c.id)];
			panelCategoryFilter = ids[(ids.indexOf(panelCategoryFilter) + 1) % ids.length];
			filterBtn.textContent = 'Filter: ' + (CATEGORIES.find(c => c.id === panelCategoryFilter)?.label || 'All');
			panelListScrollReset = true;
			renderPanelList();
		});
		filterBtn.title = 'Show only one category';
		toolbar.appendChild(filterBtn);
		const cutAllBtn = toolbarBtn('Cut All', async () => {
			if (!annotations.length) { showToast('Nothing to cut'); return; }
			if (!cutAllBtn.dataset.armed) {
				cutAllBtn.dataset.armed = '1';
				cutAllBtn.textContent = 'Really cut all?';
				cutAllBtn.classList.add('rf-btn-armed');
				showToast('Click Cut All again to confirm');
				setTimeout(() => {
					if (cutAllBtn.dataset.armed) {
						delete cutAllBtn.dataset.armed;
						cutAllBtn.textContent = 'Cut All';
						cutAllBtn.classList.remove('rf-btn-armed');
					}
				}, 2500);
				return;
			}
			delete cutAllBtn.dataset.armed;
			cutAllBtn.textContent = 'Cut All';
			cutAllBtn.classList.remove('rf-btn-armed');
			// Wipe only after the export is confirmed on the clipboard, and only
			// what was actually exported: a record merged in during the async
			// clipboard write must never be destroyed without being copied.
			const cut = annotations.slice();
			const cutSnapshot = new Map(cut.map(a => [a.id, a.ts]));
			const ok = await copyText(toMarkdown(cut));
			if (!ok) { showToast('Copy failed — nothing cut', 'error'); return; }
			persist(() => {
				// Version guard: a record edited while the copy was in flight has a
				// newer ts than the exported snapshot — it was not what got copied,
				// so it survives instead of being deleted unexported.
				const removed = cut.filter(a => {
					const cur = annotations.find(x => x.id === a.id);
					return cur && cur.ts === cutSnapshot.get(a.id);
				});
				const removedIds = new Set(removed.map(a => a.id));
				markDeleted(removed);
				annotations = annotations.filter(a => !removedIds.has(a.id));
			}, 'Cut');
		});
		cutAllBtn.style.minWidth = '110px'; // reserve the armed label's width
		toolbar.appendChild(cutAllBtn);
		// Two-step in-panel confirm: one misclick shouldn't wipe everything, and
		// native dialogs can't be trusted on pages that override window.confirm.
		const clearBtn = toolbarBtn('Clear', () => {
			if (!annotations.length) { showToast('Nothing to clear'); return; }
			if (clearBtn.dataset.armed) {
				delete clearBtn.dataset.armed;
				clearBtn.textContent = 'Clear';
				clearBtn.classList.remove('rf-btn-armed');
				persist(() => { markDeleted(annotations); annotations = []; }, 'Cleared');
				return;
			}
			clearBtn.dataset.armed = '1';
			clearBtn.textContent = 'Really clear?';
			clearBtn.classList.add('rf-btn-armed');
			setTimeout(() => {
				if (clearBtn.dataset.armed) {
					delete clearBtn.dataset.armed;
					clearBtn.textContent = 'Clear';
					clearBtn.classList.remove('rf-btn-armed');
				}
			}, 2500);
		});
		clearBtn.style.minWidth = '96px'; // reserve the armed label's width
		toolbar.appendChild(clearBtn);

		const list = document.createElement('div');
		list.className = 'rf-panel-list';
		panelListEl = list;

		// Comment-only editing, in place in the card. Used when the annotation's own
		// element is out of reach: a different page, or gone from this one.
		function toggleInlineComment(listEl, idx, a, editBtn) {
			const card = listEl.querySelector('.rf-card[data-idx="' + idx + '"]');
			const cel = card?.querySelector('.rf-comment');
			if (!cel) return;
			let saved = false;
			let cancelled = false;
			const originalText = cel.textContent;
			const leaveEditMode = () => {
				cel.removeAttribute('contenteditable');
				cel.style.background = '';
				cel.style.borderLeftColor = '';
				editBtn.textContent = '\u270E';
				if (inlineEditCanceller === cancelInline) inlineEditCanceller = null;
			};
			const saveInline = () => {
				if (saved || cancelled) return;
				saved = true;
				// Ctrl+Enter saves from inside the editor: removing contenteditable
				// drops focus to <body> before the list rebuild can snapshot it,
				// so hand focus to the rebuilt Edit button explicitly. Blur saves
				// (focus already moved on purpose) keep their new focus.
				const hadFocus = panelRoot?.activeElement === cel;
				leaveEditMode();
				const ok = editAnnotationById(a.id, row => { row.comment = cel.textContent.trim(); }, 'Comment saved');
				// On write failure the commit rolled the record back, but this DOM
				// node still shows the unsaved text (the list signature matches
				// again, so no rebuild overwrites it). Put the saved text back.
				if (!ok) cel.textContent = originalText;
				if (hadFocus) {
					const freshBtn = listEl.querySelector('.rf-card[data-idx="' + idx + '"] .rf-btn-icon:not(.rf-btn-del):not(.rf-btn-revert)');
					(freshBtn || editBtn).focus({ preventScroll: true });
				}
			};
			// Escape means cancel here too, not save-and-close: restore the text
			// as it was, exit edit mode, and hand focus to the Edit button. The
			// global Escape handler invokes this because it runs (capture, at
			// the window) before this editor's own keydown ever sees the key.
			const cancelInline = () => {
				if (saved || cancelled) return;
				cancelled = true;
				cel.textContent = originalText;
				leaveEditMode();
				editBtn.focus({ preventScroll: true });
			};
			if (cel.getAttribute('contenteditable') === 'true') { saveInline(); return; }
			cel.setAttribute('contenteditable', 'true');
			cel.style.background = '#fff';
			cel.style.borderLeftColor = '#258a55';
			editBtn.textContent = '✓';
			// The inline editor is reachable from any page, so it needs the same
			// commit affordances as the popover: click ✓, Ctrl/Cmd+Enter, or blur.
			inlineEditCanceller = cancelInline;
			cel.addEventListener('blur', () => setTimeout(saveInline, 0), { once: true });
			cel.addEventListener('keydown', (e) => {
				if (IS_SAVE_KEY(e)) { e.preventDefault(); e.stopPropagation(); saveInline(); }
				if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelInline(); }
			});
			cel.focus({ preventScroll: true });
		}

		// Edit/delete delegation. e.target may be presented as a host modal's
		// element while a modal is open; recover the real button from the path.
		list.addEventListener('click', (e) => {
			const origin = rfComposedTarget(e);
			const editBtn = origin.closest?.('.rf-btn-icon.rf-btn-del') ? null : origin.closest?.('.rf-btn-icon:not(.rf-btn-revert)');
			const delBtn = origin.closest?.('.rf-btn-del');
			const btn = editBtn || delBtn;
			if (!btn || !list.contains(btn)) return;
			const idx = parseInt(btn.getAttribute('data-idx'), 10);
			const a = annotations[idx];
			if (!a) return;
			if (delBtn) {
				// Two-tap arm, like Clear/Cut All: this ~21px \u00d7 sits 4px from \u270e and
				// the delete is tombstoned cross-tab with no undo, so one stray tap
				// must not be enough. First tap arms (visible red + toast), second
				// tap within the window deletes.
				if (!delBtn.dataset.armed) {
					delBtn.dataset.armed = '1';
					delBtn.classList.add('rf-btn-armed');
					delBtn.title = 'Click again to delete';
					showToast('Click \u00d7 again to delete');
					setTimeout(() => {
						if (delBtn.dataset.armed && delBtn.isConnected) {
							delete delBtn.dataset.armed;
							delBtn.classList.remove('rf-btn-armed');
							delBtn.title = 'Delete annotation';
						}
					}, 2500);
					return;
				}
				persist(() => { markDeleted([a]); annotations.splice(idx, 1); }, 'Deleted');
				return;
			}
			// Already editing this record? The documented ✎ gesture returns the
			// open popover to its target; rebuilding it here would drop the draft.
			if (popoverEl && activeEditRef === a) { resetPopoverPosition(); return; }
			// Reopening the popover only makes sense on the page the annotation was
			// taken on — the same selector can match an unrelated element elsewhere,
			// which would silently retarget the annotation. Anywhere else, or when the
			// element has gone, fall back to editing the comment in place so a comment
			// is always editable.
			const primary = a.url === location.href ? resolveStoredMember(a) : null;
			if (!primary) { toggleInlineComment(list, idx, a, btn); return; }
			const refs = a.targets || [];
			const found = refs.map(resolveStoredMember);
			showPopover(primary, capturableEl(primary).data, {
				comment: a.comment,
				category: a.category,
				adjustedStyles: a.adjustedStyles,
				destination: a.destination,
				members: [primary, ...found.filter(Boolean)],
				missingMembers: refs.filter((ref, i) => !found[i]),
				editIndex: idx,
			});
		});

		const footer = document.createElement('div');
		footer.className = 'rf-panel-footer';
		const ftCatBar = document.createElement('div');
		ftCatBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px';
		for (const c of CATEGORIES) {
			const btn = document.createElement('button');
			btn.className = 'rf-cat-btn' + (c.id === activeCategory ? ' active' : '');
			btn.setAttribute('aria-pressed', String(c.id === activeCategory));
			btn.textContent = c.label;
			btn.addEventListener('click', () => {
				ftCatBar.querySelectorAll('.rf-cat-btn').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
				btn.classList.add('active');
				btn.setAttribute('aria-pressed', 'true');
				activeCategory = c.id;
			});
			ftCatBar.appendChild(btn);
		}
		const genTa = document.createElement('textarea');
		genTa.className = 'rf-popover-ta';
		genTa.style.cssText = 'min-height:44px;margin-bottom:6px';
		genTa.placeholder = isCoarsePointer() ? 'Quick feedback\u2026' : 'Quick feedback\u2026 Ctrl+Enter sends';
		genTa.setAttribute('aria-label', 'Quick feedback');
		const genBtn = document.createElement('button');
		genBtn.className = 'rf-btn';
		genBtn.textContent = 'Send';
		const sendQuick = () => {
			const t = genTa.value.trim();
			if (!t) return;
			const ok = persist(() => { annotations.push(makeAnnotation({ comment: t, category: activeCategory })); });
			// A failed write must not erase the only copy of what the user typed.
			if (!ok) return;
			genTa.value = '';
			showToast('Saved');
		};
		genBtn.addEventListener('click', sendQuick);
		genTa.addEventListener('keydown', (e) => {
			e.stopPropagation();
			if (IS_SAVE_KEY(e)) { e.preventDefault(); sendQuick(); }
		});
		footer.appendChild(ftCatBar);
		footer.appendChild(genTa);
		footer.appendChild(genBtn);

		panel.appendChild(header);
		panel.appendChild(toolbar);
		panel.appendChild(list);
		panel.appendChild(footer);
		root.appendChild(panel);
		containTab(root, panel);
	}

	// Rebuilds only the annotation cards. The panel chrome (header, toolbar,
	// footer) persists, so list scroll position and any in-flight inline comment
	// edit survive every data change.
	function renderPanelList() {
		if (!panelListEl || renderingPanel) return;
		if (panelEl && panelEl.style.display === 'none') return;
		renderingPanel = true;
		try {
		const list = panelListEl;
		const keepScroll = panelListScrollReset ? 0 : list.scrollTop;
		panelListScrollReset = false;
		// Flush an in-flight inline edit before its node is discarded, otherwise
		// a save triggered by an unrelated action silently loses the keystrokes.
		for (const cel of [...list.querySelectorAll('.rf-comment[contenteditable="true"]')]) {
			// Resolve by stable card id, never by positional data-idx: a cross-tab
			// delete/reorder since the edit began would otherwise flush the draft
			// onto whichever record now sits at that index.
			const cardId = cel.closest('.rf-card')?.getAttribute('data-id');
			const a = annotations.find(x => x.id === cardId);
			if (a) editAnnotationById(a.id, row => { row.comment = cel.textContent.trim(); });
		}
		// The rebuild below destroys whichever card control holds focus (delete,
		// edit, revert, or an inline comment being flushed above); without this,
		// keyboard focus falls to <body> while the panel stays open. Remember
		// the card by annotation id plus its visible position, then land on the
		// same control kind on that card (or its successor if it was deleted).
		let focusRestore = null;
		const restoreListFocus = () => {
			if (!focusRestore) return;
			const cards = [...list.querySelectorAll('.rf-card')];
			if (!cards.length) { panelCloseBtn()?.focus({ preventScroll: true }); return; }
			let card = null;
			if (focusRestore.annId) {
				const idx = annotations.findIndex(a => a.id === focusRestore.annId);
				if (idx >= 0) card = cards.find(c => c.getAttribute('data-idx') === String(idx));
			}
			card = card || cards[Math.min(Math.max(focusRestore.at, 0), cards.length - 1)];
			const btn = focusRestore.kind === 'del' ? card.querySelector('.rf-btn-del')
				: focusRestore.kind === 'revert' ? card.querySelector('.rf-btn-revert') : null;
			(btn || card.querySelector('.rf-btn-icon:not(.rf-btn-del):not(.rf-btn-revert)') || card.querySelector('.rf-btn-del'))?.focus({ preventScroll: true });
		};
		const activeEl = panelRoot?.activeElement;
		if (activeEl && list.contains(activeEl)) {
			const card = activeEl.closest('.rf-card');
			if (card) {
				const idx = parseInt(card.getAttribute('data-idx'), 10);
				focusRestore = {
					annId: annotations[idx]?.id,
					at: [...list.querySelectorAll('.rf-card')].indexOf(card),
					kind: activeEl.classList.contains('rf-btn-del') ? 'del' : activeEl.classList.contains('rf-btn-revert') ? 'revert' : 'edit',
				};
			}
		}
		// Every field the card rendering reads must be in the signature, or a
		// cross-tab change to text/selector/target details leaves a stale card.
		const sig = JSON.stringify([panelSortNewest, panelCategoryFilter, annotations.map(a => [
			a.id, a.comment, a.category, a.url, a.source?.ref, a.adjustedStyles,
			a.text, a.selector, a.tag, a.href, a.styleRestore ? 1 : 0,
			a.targets?.map(t => [t.selector, t.tag, t.domId, t.text, t.a11y?.name]),
			pageKey(a.url) === pageKey(location.href)
		])]);
		if (sig === panelListSig && list.childElementCount) {
			list.scrollTop = keepScroll;
			return;
		}
		panelListSig = sig;
		list.innerHTML = '';
		if (draftPending) {
			const bar = document.createElement('div');
			bar.className = 'rf-draft-bar';
			bar.style.cssText = 'display:flex;align-items:center;gap:8px;padding:8px 10px;margin-bottom:8px;background:#fff8e6;border:1px solid #e6c87a;border-radius:8px;font-size:12px;color:#5c4a12';
			const barLabel = document.createElement('span');
			barLabel.textContent = 'Recovered draft available';
			barLabel.style.cssText = 'flex:1';
			const discardBtn = document.createElement('button');
			discardBtn.className = 'rf-btn';
			discardBtn.textContent = 'Discard draft';
			discardBtn.setAttribute('aria-label', 'Discard recovered draft');
			discardBtn.addEventListener('click', () => {
				clearStoredDraft();
				panelListSig = null;
				renderPanelList();
				syncFabPresentation();
				showToast('Draft discarded');
			});
			bar.appendChild(barLabel);
			bar.appendChild(discardBtn);
			list.appendChild(bar);
		}
		const rows = [];
		for (let i = 0; i < annotations.length; i++) {
			const a = annotations[i];
			if (panelCategoryFilter && a.category !== panelCategoryFilter) continue;
			rows.push({ a, i });
		}
		if (panelSortNewest) rows.reverse();
		// Header count is the total, not the filtered rows, so filtering never
		// looks like annotations were deleted.
		panelCountEl && (panelCountEl.textContent = String(annotations.length));
		if (!rows.length) {
			const empty = document.createElement('div');
			empty.className = 'rf-empty';
			if (!annotations.length && isCoarsePointer()) {
				empty.textContent = 'No annotations yet. Long-press any element, or aim with a tap:';
				const aimBtn = document.createElement('button');
				aimBtn.className = 'rf-btn';
				aimBtn.textContent = 'Add feedback';
				aimBtn.style.marginTop = '10px';
				aimBtn.addEventListener('click', () => { closePanel(); enterPick('annotate', null, null, { fromPanel: true }); });
				empty.appendChild(document.createElement('br'));
				empty.appendChild(aimBtn);
			} else {
				empty.textContent = annotations.length
					? 'No feedback in this category.'
					: 'No annotations yet. ' + CHORD_HINT + ' any element.';
			}
			list.appendChild(empty);
			restoreListFocus();
			return;
		}
		for (const { a, i } of rows) {
			const card = document.createElement('div');
			card.className = 'rf-card';
			card.setAttribute('data-idx', String(i));
			card.setAttribute('data-id', a.id);
			const body = document.createElement('div');
			body.style.cssText = 'display:flex;justify-content:space-between;align-items:flex-start;gap:8px';
			const left = document.createElement('div');
			left.style.cssText = 'flex:1;min-width:0';
			const titleRow = document.createElement('div');
			titleRow.style.cssText = 'display:flex;align-items:center;gap:6px;margin-bottom:4px';
			const cardTitle = document.createElement('span');
			cardTitle.className = 'rf-card-title';
			// Lead with what the reviewer said; the selector is secondary context.
			cardTitle.textContent = targetLabel(a) || shortSelector(a) || a.selector;
			titleRow.appendChild(cardTitle);
			const catLabel = CATEGORIES.find(c => c.id === (a.category || 'general'))?.label || '';
			if (catLabel) {
				const cat = document.createElement('span');
				cat.className = 'rf-card-cat';
				cat.textContent = catLabel;
				titleRow.appendChild(cat);
			}
			if (a.targets?.length) {
				const g = document.createElement('span');
				g.className = 'rf-card-cat';
				g.textContent = '⧉ ' + (a.targets.length + 1);
				g.title = a.targets.map(t => compactRefLabel(t)).join(', ');
				titleRow.appendChild(g);
			}
			left.appendChild(titleRow);
			if (a.source?.ref) {
				const s = document.createElement('div');
				s.style.cssText = 'font-size:10px;color:#2f855a;margin-bottom:4px;font-family:monospace;word-break:break-all';
				s.textContent = '\u25CE ' + a.source.ref;
				left.appendChild(s);
			}
			const commentEl = document.createElement('div');
			commentEl.className = 'rf-comment';
			commentEl.setAttribute('aria-label', 'Annotation comment');
			commentEl.textContent = a.comment || '';
			left.appendChild(commentEl);
			if (a.adjustedStyles && Object.keys(a.adjustedStyles).length) {
				const entries = document.createElement('div');
				entries.style.cssText = 'font-size:10px;color:#697783;margin-top:4px;font-family:monospace';
				entries.textContent = Object.entries(a.adjustedStyles).map(([k, v]) => k + ': ' + v).join('; ');
				left.appendChild(entries);
			}
			const urlEl = document.createElement('div');
			urlEl.className = 'rf-url';
			urlEl.textContent = a.url;
			left.appendChild(urlEl);
			const right = document.createElement('div');
			right.style.cssText = 'display:flex;gap:4px;flex-shrink:0';
			// Post-submit undo: only when this annotation carries a restore point
			// and at least one tweaked element still resolves here.
			const restoreRefs = a.styleRestore && [
				{ selector: a.styleRestore.primary, framePath: a.styleRestore.primaryFramePath },
				...(Array.isArray(a.styleRestore.targets) ? a.styleRestore.targets : []),
			];
			if (pageKey(a.url) === pageKey(location.href) && restoreRefs?.some(resolveStoredMember)) {
				const revBtn = document.createElement('button');
				revBtn.className = 'rf-btn-icon rf-btn-revert';
				revBtn.textContent = '⎌';
				revBtn.title = 'Revert style tweaks to their originals';
				revBtn.setAttribute('aria-label', 'Revert style tweaks');
				revBtn.addEventListener('click', () => revertSavedTweaks(a));
				right.appendChild(revBtn);
			}
			// Primary repair (#81): the popover cannot open on a lost primary, so
			// the panel offers a stored candidate that uniquely re-resolves under
			// the same tag/text sanity as reopen. Explicit click only.
			if (a.url === location.href && a.selectorCandidates?.length && !resolveStoredMember(a)) {
				const cand = a.selectorCandidates
					.map(c => ({ c, el: resolveStoredMember({ ...a, selector: c.value }) }))
					.find(x => x.el);
				if (cand) {
					const repairBtn = document.createElement('button');
					repairBtn.className = 'rf-btn-icon';
					repairBtn.textContent = 'Repair';
					repairBtn.style.cssText = 'font-size:10px;width:auto;padding:0 6px';
					repairBtn.title = 'Selector no longer resolves. Use ' + cand.c.kind + ' candidate: ' + cand.c.value;
					repairBtn.setAttribute('aria-label', 'Repair selector with ' + cand.c.kind + ' candidate');
					repairBtn.addEventListener('click', (e) => {
						e.stopPropagation();
						editAnnotationById(a.id, (row) => { row.selector = cand.c.value; }, 'Selector repaired');
					});
					right.appendChild(repairBtn);
				}
			}
			const editBtn = document.createElement('button');
			editBtn.className = 'rf-btn-icon';
			editBtn.setAttribute('data-idx', String(i));
			editBtn.textContent = '\u270E';
			editBtn.setAttribute('aria-label', 'Edit annotation');
			const delBtn = document.createElement('button');
			delBtn.className = 'rf-btn-icon rf-btn-del';
			delBtn.setAttribute('data-idx', String(i));
			delBtn.textContent = '\u00d7';
			delBtn.setAttribute('aria-label', 'Delete annotation');
			delBtn.title = 'Delete annotation';
			right.appendChild(editBtn);
			right.appendChild(delBtn);
			body.appendChild(left);
			body.appendChild(right);
			card.appendChild(body);
			list.appendChild(card);
		}
		list.scrollTop = keepScroll;
		restoreListFocus();
		} finally { renderingPanel = false; }
	}

	let panelReturnFocus = null;
	// Cancels the in-flight panel inline comment edit (Escape semantics live in
	// the global handler below, which sees the key before the editor does).
	let inlineEditCanceller = null;
	function openPanel() {
		ensurePanelShell();
		raiseChrome(panelEl);
		panelEl.style.setProperty('display', 'block', 'important');
		syncPanelViewport();
		renderPanelList();
		// Record the return target BEFORE syncFabPresentation: at narrow widths
		// that sync conceals the (focused) FAB, and hiding the focused element
		// drops focus to <body> before it could be recorded.
		panelReturnFocus = document.activeElement === panelEl ? null : returnFocusTarget();
		syncFabPresentation();
		if (!popoverEl && !isCoarsePointer()) panelCloseBtn()?.focus({ preventScroll: true });
	}

	function closePanel() {
		if (panelEl) panelEl.style.setProperty('display', 'none', 'important');
		syncFabPresentation();
		const returnTarget = panelReturnFocus && panelReturnFocus !== document.body && panelReturnFocus.isConnected ? panelReturnFocus : null;
		if (returnTarget) {
			// Narrow-viewport FAB return target is concealed while the panel is
			// open; reveal it first or focus() silently no-ops and focus drops
			// to <body> with no tabbable way back in.
			if (returnTarget === fabEl?.btn && !fabEl.btn.classList.contains('rf-fab-on')) revealFab();
			try { returnTarget.focus({ preventScroll: true }); } catch {}
		} else {
			// Opened with no focusable predecessor (e.g. chord double-tap): land
			// on the FAB instead of dropping focus to <body>. Reveal first
			// (constructing it on demand if needed) — at
			// narrow widths the FAB was concealed while the panel was open, and
			// a concealed button silently refuses focus. The panel is already
			// display:none, so the presentation sync will not re-conceal it.
			revealFab();
			try { fabEl.btn.focus({ preventScroll: true }); } catch {}
		}
		panelReturnFocus = null;
	}

	// --- Chord-hold outline & selection markers ---
	// Both live in ONE shared overlay shadow root instead of the light DOM: page
	// CSS can't restyle them and the pulse keyframes live inside the root. The
	// chord-hover hit test does use one retained, synchronously toggled style
	// node in the page (see inspectionElementsAt), never a node per frame.
	// Everything stays under the standard chrome click-through rules.
	let overlayChrome = null;
	// Last page top-layer surface the ring was raised above, for one chord gesture.
	let lastOutlineLayer = null;

	function ensureOverlayChrome() {
		if (overlayChrome?.host?.isConnected) return overlayChrome;
		const { host, root } = createShadowRoot();
		const s = document.createElement('style');
		s.textContent = `
@keyframes rf-outline-pulse{0%,100%{opacity:1}50%{opacity:0.45}}
.rf-outline{box-sizing:border-box;position:fixed;pointer-events:none;border-radius:3px;transition:top 0.05s,left 0.05s,width 0.05s,height 0.05s}
.rf-marker{box-sizing:border-box;position:fixed;top:0;left:0;pointer-events:none;border:2px solid #258a55;border-radius:3px;background:rgba(37,138,85,0.08);transition:transform 0.05s,width 0.05s,height 0.05s}
.rf-marker-badge{position:absolute;top:-9px;left:-9px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#1f7a4a;border:2px solid #fff;color:#fff;font:700 11px/14px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;text-align:center;box-shadow:0 2px 6px rgba(23,32,45,0.35)}
@media (prefers-reduced-motion: reduce){.rf-outline{animation:none !important}.rf-outline,.rf-marker{transition:none}}
`;
		root.appendChild(s);
		adoptStyles(root);
		overlayChrome = { host, root };
		return overlayChrome;
	}

	const OUTLINE_VARIANTS = {
		target: 'border:2px solid #2b6de8;animation:rf-outline-pulse 1.4s ease-in-out infinite;box-shadow:0 0 0 1px rgba(43,109,232,0.30),0 0 12px rgba(43,109,232,0.50)',
		dest: 'border:2px dashed #2b6de8;box-shadow:0 0 0 1px rgba(43,109,232,0.30),0 0 12px rgba(43,109,232,0.35)',
		member: 'border:2px solid #258a55;box-shadow:0 0 0 4px rgba(37,138,85,0.18)',
		// The open editor's marker: the preview ring without the pulse, which is
		// a distraction for as long as someone is typing.
		editing: 'border:2px solid #2b6de8;box-shadow:0 0 0 1px rgba(43,109,232,0.30),0 0 12px rgba(43,109,232,0.50)',
	};

	function showOutline(el, variant) {
		const v = variant || 'target';
		const { host, root } = ensureOverlayChrome();
		// A page popover/menu opened after our host wins top-layer paint order on
		// engines that delay or omit its `toggle` event (Safari). Re-raise the
		// ring when the chord target is inside such a surface so it paints above
		// the popup instead of being hidden behind it.
		const layer = topLayerOwner(el);
		const fresh = !outlineEl || !outlineEl.isConnected;
		if (layer && (fresh || layer !== lastOutlineLayer)) {
			raiseChrome(host, { force: true });
			// The editor stays above its own ring. Re-showing blurs, so leave a
			// focused editor where it is.
			if (popoverEl && document.activeElement !== popoverEl) raiseChrome(popoverEl, { force: true });
		}
		lastOutlineLayer = layer;
		if (fresh) {
			outlineEl = document.createElement('div');
			outlineEl.className = 'rf-outline';
			outlineEl.setAttribute('data-rf-outline', '');
			root.appendChild(outlineEl);
		}
		if (outlineEl.dataset.rfVariant !== v) {
			outlineEl.dataset.rfVariant = v;
			outlineEl.style.cssText = OUTLINE_VARIANTS[v];
		}
		positionOutline(el);
	}

	function positionOutline(el) {
		if (!outlineEl) return;
		// Sit 2px outside each edge so the ring never covers content. An edge flush
		// with the viewport pulls its side inward instead of drawing it off screen
		// (#93); an edge already scrolled past stays off screen.
		// The ring is fixed-positioned, so use fixed coordinates (pinch-zoom safe).
		const r = getFixedRect(el);
		const view = document.compatMode === 'BackCompat' ? document.body : document.documentElement;
		const vw = view.clientWidth, vh = view.clientHeight;
		const near = (edge) => edge >= 0 ? Math.max(0, edge - 2) : edge - 2;
		const far = (edge, max) => edge <= max ? Math.min(max, edge + 2) : edge + 2;
		const top = near(r.top), left = near(r.left);
		outlineEl.style.top = top + 'px';
		outlineEl.style.left = left + 'px';
		outlineEl.style.width = far(r.left + r.width, vw) - left + 'px';
		outlineEl.style.height = far(r.top + r.height, vh) - top + 'px';
	}

	function hideOutline() {
		if (outlineEl) { outlineEl.remove(); outlineEl = null; }
		lastOutlineLayer = null;
	}

	function showEditorOutline(el) {
		editorOutlineTarget = el || null;
		restoreEditorOutline();
	}

	function clearEditorOutline() {
		editorOutlineTarget = null;
		hideOutline();
	}

	function restoreEditorOutline() {
		if (popoverEl && editorOutlineTarget?.isConnected) showOutline(editorOutlineTarget, 'editing');
		else hideOutline();
	}

	// --- Pick modes ---
	// "Pick destination" and "+ Add element" share one driver: both close the
	// popover and put the page into a plain-click selection mode (no chord needed,
	// next left click picks, Escape cancels, draft popover restored afterwards).
	// Each mode declares its banner, color, hover outline variant, rejection rule
	// and how a clicked element becomes its result.
	const PICK_MODES = {
		member: {
			banner: 'Click an element to add to the selection',
			color: '#1f7a4a',
			outline: 'member',
			rejectIf: (el, pm) => ((pm.draft?.members || []).includes(el) ? 'Already selected' : null),
			convert: (el) => el,
		},
		destination: {
			banner: 'Click the destination element',
			color: '#2b6de8',
			outline: 'dest',
			rejectIf: (el, pm) => (el === pm.sourceEl ? 'That is the source element' : null),
			convert: (el) => captureRef(el),
		},
		// Touch-first entry from the panel empty state: tap-to-aim reusing
		// the same banner/cancel/reject machinery as the other pick kinds.
		annotate: {
			banner: 'Tap or click an element to annotate',
			color: '#1f7a4a',
			outline: 'target',
			rejectIf: () => null,
			convert: (el) => el,
		},
	};

	function enterPick(kind, sourceEl, sourceData, draft) {
		dismissTransient('pick');
		pickMode = { kind, sourceEl, sourceData, draft };
		setFeedbackCursor('crosshair');
		syncChromeClickThrough();
		showPickBanner(kind);
	}

	function exitPick(result) {
		if (!pickMode) return;
		const { kind, sourceEl, sourceData, draft } = pickMode;
		// One teardown authority: going through dismissTransient keeps chord
		// cleanup and cursor/click-through state in sync with every other exit.
		dismissTransient('pick-exit');
		if (kind === 'member') {
			if (result) draft.members = [...(draft.members || [sourceEl]), result];
			showPopover(sourceEl, sourceData, draft);
			if (result) showToast('Added to selection');
			else announceState('Picking cancelled');
		} else if (kind === 'annotate') {
			if (result) showPopover(result, capturableEl(result).data);
			else if (draft?.fromPanel) openPanel();
		} else {
			showPopover(sourceEl, sourceData, { ...draft, destination: result || draft.destination });
			if (result) showToast('Destination set');
			else announceState('Destination picking cancelled');
		}
	}

	let pickBannerEl = null;

	function showPickBanner(kind) {
		hidePickBanner();
		const spec = PICK_MODES[kind];
		const { host, root } = createShadowRoot({ transient: true });
		host.style.cssText = `all:initial;position:fixed;top:calc(12px + env(safe-area-inset-top));${CENTERED_CSS};z-index:${Z.overlay};pointer-events:none`;
		hardenHost(host);
		root.appendChild(shadowStyle());
		const s = document.createElement('style');
		s.textContent = `
.rf-banner{background:${spec.color};color:#fff;padding:8px 16px;border-radius:999px;font:12px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 8px 24px rgba(23,32,45,0.22);display:flex;gap:10px;align-items:center}
.rf-banner b{font-weight:600}
@media (pointer: coarse){.rf-banner{min-height:44px}}
.rf-banner span{opacity:0.85}
`;
		root.appendChild(s);
		adoptStyles(root);
		const b = document.createElement('div');
		b.className = 'rf-banner';
		b.style.cursor = 'pointer';
		b.title = 'Cancel picking';
		b.tabIndex = 0;
		b.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); exitPick(null); }
		});
		// Clicking the banner cancels the pick and restores the draft, instead
		// of picking whatever element happens to sit underneath the banner.
		b.addEventListener('click', () => exitPick(null));
		// The banner is created on entry, so a live region announces the new
		// mode (and how to leave it) without moving focus out of the page.
		b.setAttribute('role', 'status');
		b.setAttribute('aria-live', 'polite');
		const strong = document.createElement('b');
		strong.textContent = spec.banner;
		const hint = document.createElement('span');
		hint.textContent = isCoarsePointer() ? 'Tap here to cancel' : 'Tab to an element, Enter picks \u00b7 Esc cancels';
		b.appendChild(strong);
		b.appendChild(hint);
		root.appendChild(b);
		host.style.pointerEvents = 'auto';
		pickBannerEl = host;
	}

	function hidePickBanner() {
		if (pickBannerEl) { chromeHosts.delete(pickBannerEl); pickBannerEl.remove(); pickBannerEl = null; }
	}

	// One hit-test policy for chord and pick modes. The options preserve the
	// genuinely different bookkeeping (shadow retargeting for chords, sticky
	// pierced-layer tracking for pick) without duplicating the scan itself.
	function resolvePiercedTarget(e, hint, opts) {
		const o = opts || {};
		if (o.resetPierced) lastPiercedLayer = null;
		const path = e.composedPath ? e.composedPath() : [e.target];
		let target = hint || path.find(n => n && n.nodeType === 1) || e.target;
		if (!target || target.nodeType !== 1 || isRfChrome(target)) return null;
		const ownerDoc = target.ownerDocument || document;
		const layerRoot = topLayerOwner(target);
		const shouldPierce = !o.onlyIfTargetIsLayer || isPierceLayer(target, ownerDoc);
		if (shouldPierce && typeof ownerDoc.elementsFromPoint === 'function'
			&& Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
			const stack = inspectionElementsAt(ownerDoc, e.clientX, e.clientY);
			for (let si = 0; si < Math.min(stack.length, 12); si++) {
				const el = stack[si];
				if (el.nodeType !== 1) continue;
				if (isPierceLayer(el, ownerDoc)) {
					lastPiercedLayer = el;
					continue;
				}
				if (isRfChrome(el)) continue;
				if (el === ownerDoc.body || el === ownerDoc.documentElement) continue;
				// Keep a top-layer target inside its own surface: a hit-test that
				// misses the dialog/popover must not pull the annotation out to the
				// page behind it.
				if (layerRoot && !layerRoot.contains(el)) continue;
				if (o.preserveComposedPath) {
					let root = target?.getRootNode?.();
					while (root?.host && root.host !== el) root = root.host.getRootNode();
					if (root?.host !== el) target = el;
				} else target = el;
				break;
			}
		}
		if (!target || target.nodeType !== 1 || target === ownerDoc.body || target === ownerDoc.documentElement) return null;
		return target;
	}

	function destTargetFrom(e) {
		return resolvePiercedTarget(e, null, { onlyIfTargetIsLayer: true });
	}

	// --- Events ---

	let chordGesture = null;
	const CHORD_GESTURE_MS = 1500;

	function killEvent(e) {
		e.preventDefault();
		e.stopPropagation();
		if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
	}

	// One draft contract for both surfaces, used by Escape and beforeunload.
	function draftDirty() {
		if (!popoverEl || !popoverDraftGuard) return false;
		try { return !!popoverDraftGuard(); } catch { return false; }
	}
	function panelQuickDirty() {
		const gen = panelRoot?.querySelector('.rf-panel-footer textarea');
		return !!(panelEl && panelEl.style.display !== 'none' && gen && String(gen.value || '').trim());
	}

	// One ownership authority. The boot guard distrusts a bare marker attribute,
	// so the hit-test must too: a page-injected <div data-rf-chrome> under <html>
	// must never make a subtree unannotatable. Re-injected instances reuse the
	// same boot token, so stamped hosts from a prior injection are still ours.
	function isOwnChrome(node) {
		if (!node || node.nodeType !== 1) return false;
		if (chromeHosts.has(node)) return true;
		return node.hasAttribute?.(RF_CHROME_ATTR)
			&& node.parentElement === node.ownerDocument?.documentElement
			&& !!bootToken
			&& node.__rfBootToken === bootToken;
	}

	// Walks out through shadow boundaries as well as up the light tree: composedPath
	// hands us nodes from inside our own shadow roots, and those must never be
	// annotatable either.
	function isRfChrome(el) {
		if (!el || el.nodeType !== 1) return false;
		for (let node = el; node;) {
			if (isOwnChrome(node)) return true;
			const root = node.getRootNode?.();
			node = root && root.host ? root.host : node.parentElement;
		}
		return false;
	}

	// A press in our chrome may be presented to the page as coming from inside
	// a host modal (see the press presentation at the top): e.target then
	// names that modal's element, not our control. Our own handlers recover
	// the truth from composedPath(), where the real path still follows the
	// presented prefix — the first chrome node on it is the real inner node.
	function eventFromRfChrome(e) {
		try {
			const path = typeof e.composedPath === 'function' ? e.composedPath() : null;
			if (Array.isArray(path) && path.some(n => n && n.nodeType === 1 && isRfChrome(n))) return true;
		} catch {}
		return !!e.target && isRfChrome(e.target);
	}
	function rfComposedTarget(e) {
		try {
			const path = typeof e.composedPath === 'function' ? e.composedPath() : null;
			const own = Array.isArray(path) ? path.find(n => n && n.nodeType === 1 && isRfChrome(n)) : null;
			if (own) return own;
		} catch {}
		return e.target;
	}

	// Heuristic for modal/drawer scrims: a fixed or absolutely positioned shell
	// that covers nearly the whole viewport and either carries an overlay-ish name
	// or paints opaque with no text. Class-name lists can't cover every framework;
	// geometry + naming/paint is the portable signal.
	const OVERLAY_NAME_RE = /modal|overlay|backdrop|drawer|scrim|dialog|sheet/i;
	let lastPiercedLayer = null;
	function isOverlayShell(el, ownerDoc = el.ownerDocument || document) {
		if (el === ownerDoc.body || el === ownerDoc.documentElement) return false;
		const cs = getComputedStyle(el);
		if (cs.position !== 'fixed' && cs.position !== 'absolute') return false;
		const r = el.getBoundingClientRect();
		const view = ownerDoc.defaultView || window;
		if (r.width < view.innerWidth * 0.9 || r.height < view.innerHeight * 0.9) return false;
		if (OVERLAY_NAME_RE.test(classNameOf(el)) || OVERLAY_NAME_RE.test(el.id)) return true;
		const bg = cs.backgroundColor;
		const alpha = bg.startsWith('rgba') ? parseFloat(bg.slice(5, -1).split(',')[3]) : 1;
		return (alpha >= 0.35 && !(el.textContent || '').trim());
	}

	// Inspection targets painted elements, not just interactive ones. Briefly let
	// native hit-testing see pointer-transparent guidance/decorations, then remove
	// the override synchronously (before any page event can use it). The browser
	// still owns paint order, clipping and transforms; no bounding-box guessing.
	const inspectionStyles = new WeakMap();
	const inspectionCache = new WeakMap();
	let inspectionOverrideWorks = true;
	// A chord hover is one hit-test per frame at nearly the same point. Reuse a
	// fresh result while the pointer barely moves; the global pointer-events
	// override is what invalidates style across the whole document.
	addEventListener('scroll', () => inspectionCache.delete(document), { capture: true, passive: true });
	addEventListener('resize', () => inspectionCache.delete(document), { passive: true });
	function inspectionElementsAt(ownerDoc, x, y) {
		const cached = inspectionCache.get(ownerDoc);
		if (cached && performance.now() - cached.at < 80
			&& Math.abs(cached.x - x) < 6 && Math.abs(cached.y - y) < 6) return cached.result;
		if (!inspectionOverrideWorks) return ownerDoc.elementsFromPoint(x, y);
		let style = inspectionStyles.get(ownerDoc);
		if (!style?.isConnected) {
			style = ownerDoc.createElement('style');
			style.textContent = `html.rf-inspection *{pointer-events:auto !important} html.rf-inspection [${RF_CHROME_ATTR}]{pointer-events:none !important}`;
			(ownerDoc.head || ownerDoc.documentElement).appendChild(style);
			inspectionStyles.set(ownerDoc, style);
			// A strict style-src refuses the sheet; detect once and degrade to
			// native hit-testing rather than churning a node every hover frame.
			try { inspectionOverrideWorks = !!(style.sheet && style.sheet.cssRules.length); }
			catch { inspectionOverrideWorks = false; }
		}
		const rootEl = ownerDoc.documentElement;
		rootEl.classList.add('rf-inspection');
		let result;
		try { result = ownerDoc.elementsFromPoint(x, y); }
		finally { rootEl.classList.remove('rf-inspection'); }
		inspectionCache.set(ownerDoc, { x, y, at: performance.now(), result });
		return result;
	}

	function isPierceLayer(el, ownerDoc) {
		if (!el || el.nodeType !== 1) return false;
		// Known overlay class names stay a fast-path signal; the shell heuristic
		// catches frameworks that name their scrims differently.
		if (el.matches?.('.modal-overlay,.drawer-overlay,.sheet-overlay')) return true;
		return isOverlayShell(el, ownerDoc || el.ownerDocument || document);
	}

	function resolveChordTarget(e, hint) {
		return resolvePiercedTarget(e, hint, { resetPierced: true, preserveComposedPath: true });
	}

	// A target inside a top-layer surface — a native modal dialog or an open
	// popover — is authoritative. Some engines omit top-layer content from
	// elementsFromPoint, so the piercing scan would otherwise retarget a child
	// of a modal to its page parent (or to something behind the modal). When we
	// are in one, only accept a hit-test replacement from the same surface.
	function topLayerOwner(el) {
		for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
			try { if (node.matches('dialog[open], [popover]:popover-open')) return node; } catch {}
		}
		return null;
	}

	function capturableEl(el) {
		const styles = getComputedStyles(el);
		const shadowRoot = el.getRootNode?.();
		const selector = describeElement(el);
		const data = {
			// A selector rooted inside a shadow tree cannot be resolved from the
			// document; recording the host keeps the export honest about that.
			inShadowRoot: !!shadowRoot?.host,
			shadowHost: shadowRoot?.host?.tagName?.toLowerCase() || null,
			piercedLayer: lastPiercedLayer ? (classNameOf(lastPiercedLayer).split(/\s+/)[0] || lastPiercedLayer.tagName.toLowerCase()) : null,
			selector,
			selectorCandidates: selectorCandidates(el, selector),
			framePath: framePathFor(el),
			tag: el.tagName.toLowerCase(),
			text: stripBidi(getTextSnippet(el)),
			styles,
			looks: getLooks(styles),
			rect: getBoundingRect(el),
			source: getSourceLoc(el),
			a11y: getA11y(el),
			href: el.getAttribute('href') || null,
			placeholder: el.getAttribute('placeholder') || null,
			name: el.getAttribute('name') || null,
			domId: el.id || null
		};
		return { el, data };
	}

	function openChordAnnotation(e, hint) {
		const target = resolveChordTarget(e, hint);
		if (!target) return;
		hidePopover();
		showPopover(target, capturableEl(target).data);
	}

	// One gesture spans the whole chord hold, so repeat clicks accumulate instead of
	// each one starting over. An existing unopened gesture continues even if the
	// wall clock expired — only a resolved or cleared gesture starts fresh.
	function armChordGesture(e) {
		if (chordGesture && !chordGesture.opened) { chordGesture.armedAt = performance.now(); return; }
		const path = e.composedPath ? e.composedPath() : [e.target];
		const hint = path.find(n => n && n.nodeType === 1) || e.target;
		chordGesture = {
			x: e.clientX,
			y: e.clientY,
			targetHint: hint,
			accumulated: [],
			opened: false,
			armedAt: performance.now()
		};
	}

	function addToChordGroup(e) {
		// Stale-but-held gestures keep accumulating: only a resolved/closed gesture
		// blocks, and every arriving click carries the chord anyway.
		if (!chordGesture || chordGesture.opened) return;
		const target = resolveChordTarget(e, null);
		if (!target) return;
		const accumulated = chordGesture.accumulated;
		if (!accumulated.includes(target)) {
			accumulated.push(target);
			// Without markers there's no way to tell that a multi-select is building.
			setSelectionMarkers(accumulated);
		}
		chordGesture.armedAt = performance.now();
	}

	function clearChordGesture() {
		chordGesture = null;
		clearSelectionMarkers();
	}

	// The wall-clock expiry marks the gesture stale so it can't swallow unrelated
	// clicks forever; it deliberately does NOT destroy it. A chord still physically
	// held (keys not yet released) must resolve its selection on keyup — the
	// "click, glance, release" rhythm routinely outlives CHORD_GESTURE_MS.
	function isLiveChordGesture() {
		if (!chordGesture) return false;
		return performance.now() - chordGesture.armedAt <= CHORD_GESTURE_MS;
	}

	// --- Selection markers ---
	// Green overlays over the non-primary members of the selection. Used while the
	// chord gesture accumulates clicks and again while the popover is open, so the
	// set you are about to annotate stays visible the whole way through.
	let selMarkers = [];

	// Each marker overlays its element and carries a numbered badge, so a growing
	// multi-select reads as an ordered list on the page itself. startIndex lets
	// the open-popover state number the non-primary members 1..N (the primary is
	// labelled 1 in the popover header, so the on-page list starts at 1 too).
	function setSelectionMarkers(els, startIndex) {
		clearSelectionMarkers();
		const { root } = ensureOverlayChrome();
		const base = startIndex || 0;
		for (let i = 0; i < els.length; i++) {
			const el = els[i];
			const node = document.createElement('div');
			node.className = 'rf-marker';
			node.setAttribute('data-rf-marker', '');
			const badge = document.createElement('span');
			badge.className = 'rf-marker-badge';
			badge.textContent = String(base + i + 1);
			node.appendChild(badge);
			root.appendChild(node);
			selMarkers.push({ el, node });
		}
		positionSelectionMarkers();
	}

	function positionSelectionMarkers() {
		let key = '';
		for (const { el, node } of selMarkers) {
			if (!el.isConnected) { node.style.display = 'none'; key += 'x|'; continue; }
			const r = getFixedRect(el);
			node.style.display = 'block';
			// Rect reads are unavoidable, but layout writes are not: a marker that
			// has not moved keeps its cached transform, and transforms are compositor
			// work instead of a four-property layout invalidation per frame.
			const rectKey = r.top + ':' + r.left + ':' + r.width + ':' + r.height;
			if (node._rfRectKey !== rectKey) {
				node._rfRectKey = rectKey;
				node.style.transform = 'translate3d(' + r.left + 'px,' + r.top + 'px,0)';
				node.style.width = r.width + 'px';
				node.style.height = r.height + 'px';
				// Keep the order badge on-screen for edge-anchored elements.
				const badge = node.firstElementChild;
				if (badge) {
					badge.style.top = r.top < 12 ? 'auto' : '-9px';
					badge.style.bottom = r.top < 12 ? '-9px' : 'auto';
					badge.style.left = r.left < 12 ? 'auto' : '-9px';
					badge.style.right = r.left < 12 ? '-9px' : 'auto';
				}
			}
			key += rectKey + '|';
		}
		return key;
	}

	function clearSelectionMarkers() {
		for (const { node } of selMarkers) node.remove();
		selMarkers = [];
	}

	const CAPTURE = { capture: true, passive: false };

	function shouldCaptureChord(e) {
		if (eventFromRfChrome(e)) return false;
		if (e.button != null && e.button !== 0) return false;
		// An armed but unresolved gesture owns the release even after its wall
		// clock expires; only a resolved gesture stops capturing.
		return IS_CHORD(e) || isLiveChordGesture() || !!(chordWasActive && chordGesture && !chordGesture.opened);
	}

	function finishChordGesture(e) {
		// Resolution is keyed to the physical chord release, not the wall clock:
		// a stale-but-held gesture must still open its popover here.
		if (!chordGesture && !IS_CHORD(e)) return;
		// Only meaningful when a pointer released over our chrome. On the keyup path
		// e.target is whatever holds focus, which is the popover's own textarea
		// whenever a popover is open — and that must not cancel the gesture.
		if (e.type !== 'keyup' && eventFromRfChrome(e)) { clearChordGesture(); return; }
		killEvent(e);
		const accumulated = chordGesture ? [...chordGesture.accumulated] : [];
		const alreadyOpened = !!(chordGesture && chordGesture.opened);
		if (chordGesture) chordGesture.opened = true;
		const hint = chordGesture ? chordGesture.targetHint : null;
		clearChordGesture();
		if (alreadyOpened) return;
		const unique = accumulated.filter((el, i) => accumulated.indexOf(el) === i);
		// With a popover already open the chord is a continuation, not a fresh start:
		// growing the selection keeps the draft comment, styles and destination that
		// replacing it would throw away.
		if (popoverApi && unique.length) { popoverApi.addMembers(unique); return; }
		if (unique.length >= 2) {
			showGroupPopover(unique);
		} else if (unique.length === 1) {
			// Prefer the element we actually recorded: on the keyup path `e` is a
			// keyboard event and carries no useful position.
			hidePopover();
			showPopover(unique[0], capturableEl(unique[0]).data);
		} else {
			openChordAnnotation(e, hint);
		}
	}

	// Destination-select mode: registered before the chord listeners so
	// stopImmediatePropagation here keeps the chord handlers out of it entirely.
	for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'auxclick']) {
		addFeedbackListener(type, (e) => {
			if (!pickMode) return;
			if (eventFromRfChrome(e)) return;
			killEvent(e);
		}, CAPTURE);
	}

	addFeedbackListener('click', (e) => {
		if (!pickMode) return;
		if (eventFromRfChrome(e)) return;
		killEvent(e);
		if (e.button != null && e.button !== 0) return;
		const target = destTargetFrom(e);
		if (!target) return;
		const spec = PICK_MODES[pickMode.kind];
		const reason = spec.rejectIf(target, pickMode);
		if (reason) { showToast(reason); return; }
		// Touch has no hover preview and the fingertip covers the target:
		// first tap previews, a second tap on the same element commits.
		if (isCoarsePointer() && pickMode.previewEl !== target) {
			pickMode.previewEl = target;
			showOutline(target, spec.outline);
			showToast('Tap the element again to confirm \u00b7 tap the banner to cancel');
			return;
		}
		exitPick(spec.convert(target));
	}, CAPTURE);

	// Keyboard pick completion: while picking, Tab reaches page focusables
	// (containment stands down), focusin previews the outline on the focused
	// element, and Enter confirms it through the same reject/convert path as
	// a click. Non-focusable targets remain pointer-only by necessity \u2014 a
	// keyboard cannot focus them \u2014 and Esc/banner-click still cancel.
	addFeedbackListener('focusin', (e) => {
		if (!pickMode) return;
		if (eventFromRfChrome(e)) return;
		let target = null;
		try { target = e.composedPath()[0]; } catch {}
		if (!target || target === document.body || isRfChrome(target)) return;
		showOutline(target, PICK_MODES[pickMode.kind].outline);
	}, CAPTURE);

	addFeedbackListener('keydown', (e) => {
		if (!pickMode || e.key !== 'Enter' || e.repeat) return;
		let target = null;
		try { target = e.composedPath()[0]; } catch {}
		const doc = target?.ownerDocument || document;
		const focused = doc.activeElement;
		if (!focused || focused === doc.body || focused !== target || isRfChrome(focused)) return;
		killEvent(e);
		const spec = PICK_MODES[pickMode.kind];
		const reason = spec.rejectIf(focused, pickMode);
		if (reason) { showToast(reason); return; }
		exitPick(spec.convert(focused));
	}, CAPTURE);

	// Chord-hold: show outline on mousemove. Hit-testing plus a rect read per event
	// is wasteful at mousemove rates, so coalesce to one update per frame.
	let hoverRaf = 0;
	let hoverEvent = null;

	function flushHover() {
		hoverRaf = 0;
		const e = hoverEvent;
		hoverEvent = null;
		if (!e) return;
		if (pickMode) {
			const target = destTargetFrom(e);
			if (target) showOutline(target, PICK_MODES[pickMode.kind].outline);
			return;
		}
		if (!IS_CHORD(e)) return restoreEditorOutline();
		const target = resolveChordTarget(e, null);
		if (target) showOutline(target);
	}

	function queueHover(e) {
		// Snapshot what the handlers read. composedPath() returns an empty array once
		// dispatch finishes, so it has to be resolved on the tick rather than later.
		const path = e.composedPath ? e.composedPath() : [e.target];
		// A held chord with the mouse gliding is an active gesture: refresh its arm
		// so a slow "click, glance, release" rhythm can't outlive CHORD_GESTURE_MS
		// and silently drop the selection.
		if (chordGesture && IS_CHORD(e)) chordGesture.armedAt = performance.now();
		hoverEvent = {
			clientX: e.clientX, clientY: e.clientY, target: e.target,
			altKey: e.altKey, metaKey: e.metaKey, ctrlKey: e.ctrlKey,
			composedPath: () => path,
		};
		if (!hoverRaf) hoverRaf = requestAnimationFrame(flushHover);
	}

	addFeedbackListener('mousemove', queueHover, true);

	addFeedbackListener('pointerdown', (e) => {
		if (!IS_CHORD(e) || eventFromRfChrome(e)) return;
		if (e.button != null && e.button !== 0) return;
		armChordGesture(e);
		killEvent(e);
		addToChordGroup(e);
	}, CAPTURE);

	addFeedbackListener('mousedown', (e) => {
		if (!shouldCaptureChord(e)) return;
		if (IS_CHORD(e)) armChordGesture(e);
		killEvent(e);
		addToChordGroup(e);
	}, CAPTURE);

	addFeedbackListener('pointerup', (e) => {
		if (!shouldCaptureChord(e)) return;
		killEvent(e);
	}, CAPTURE);

	// While the chord is still held, a mouseup only adds to the selection: the
	// gesture resolves on chord release (keyup) so multi-click grouping can build up.
	// Releasing the chord before the mouse is the single-click case, handled here.
	addFeedbackListener('mouseup', (e) => {
		if (!shouldCaptureChord(e)) return;
		killEvent(e);
		if (!isLiveChordGesture()) return;
		if (IS_CHORD(e)) return;
		const snap = chordGesture;
		queueMicrotask(() => {
			if (chordGesture !== snap) return;
			if (!chordGesture || chordGesture.opened) return;
			finishChordGesture(e);
		});
	}, CAPTURE);

	addFeedbackListener('click', (e) => {
		if (!isLiveChordGesture() && !IS_CHORD(e) && !(chordWasActive && chordGesture && !chordGesture.opened)) return;
		// Swallow the click so the host page never sees it, but leave the gesture
		// open while the chord is down.
		killEvent(e);
		if (IS_CHORD(e)) return;
		finishChordGesture(e);
	}, CAPTURE);

	addFeedbackListener('auxclick', (e) => {
		if (!shouldCaptureChord(e)) return;
		killEvent(e);
	}, CAPTURE);

	let chordWasActive = false;
	let lastChordRelease = -Infinity;
	const DOUBLE_TAP_MS = 300;

	// Named so the eat-and-replay handler can forward chrome-origin key
	// events to the ladder directly; its stopImmediatePropagation would
	// otherwise starve this window listener.
	function feedbackKeydown(e) {
		if (ladderForwarded.has(e)) return;
		// Option+Shift+R produces a composed character in `e.key` on macOS;
		// `e.code` is layout- and modifier-independent.
		if (e.altKey && e.shiftKey && (e.code === 'KeyR' || String(e.key).toLowerCase() === 'r')) {
			// Key-repeat would re-place, re-toast, and re-write the offset on
			// every autorepeat (#66); still swallow the press while open.
			if (popoverEl) { killEvent(e); if (!e.repeat) resetPopoverPosition(); }
			return;
		}
		// Non-pointer entry: annotate the focused element. Reuses the existing
		// popover path, so keyboard users get the same editor as chord clicks.
		if (e.altKey && e.shiftKey && e.code === 'KeyE') {
			killEvent(e);
			if (e.repeat) return; // autorepeat must not reopen/replace the editor
			const doc = e.view?.document || e.target?.ownerDocument || document;
			const focused = doc?.activeElement;
			if (focused && focused.nodeType === 1 && focused !== doc.body && !isRfChrome(focused)) {
				showPopover(focused, capturableEl(focused).data);
			} else showToast('Focus an element first, then Alt+Shift+E');
			return;
		}
		if (e.key === 'Escape') {
			// Pick mode is always the top layer.
			if (pickMode) { killEvent(e); exitPick(null); return; }
			// Dirty state, not focus, decides whether the first Escape protects
			// work: clicking a category chip or style button moves focus off the
			// textarea, and that must not turn Escape into a discard shortcut.
			const editable = eventFromEditable(e);
			// An inline panel edit owns Escape first: cancel the edit, keep the
			// panel open. This must precede every branch below \u2014 each of them
			// blurs the editor, and the blur flush would silently save the very
			// edit being cancelled.
			if (inlineEditCanceller && editable && panelRoot?.contains(editable)) { killEvent(e); inlineEditCanceller(); return; }
			if (draftDirty()) {
				killEvent(e);
				const sig = draftFingerprint();
				if (draftEscSignature === sig) {
					draftEscSignature = null;
					cancelPopover();
					return;
				}
				draftEscSignature = sig;
				if (editable) {
					// Leave the comment box without leaving the popover: park focus
					// on Cancel instead of dropping it on <body>. The second
					// Escape still cancels, and Tab gets back to the actions.
					const cancelBtn = popoverRoot?.contains(editable) ? popoverRoot.querySelector('.rf-actions .rf-btn') : null;
					try { if (cancelBtn) cancelBtn.focus({ preventScroll: true }); else editable.blur(); } catch {}
				}
				return;
			}
			// The quick draft only owns Escape when the popover does not: with a
			// popover open, Escape from inside it (or from nowhere) addresses
			// the popover first; Escape from the panel itself still parks here.
			const inPopover = !!(popoverEl && editable && popoverRoot?.contains(editable));
			if (panelQuickDirty() && !inPopover && !(popoverEl && !editable)) {
				killEvent(e);
				if (draftEscSignature === 'panel') { draftEscSignature = null; closePanel(); return; }
				draftEscSignature = 'panel';
				if (editable) {
					const closeBtn = panelRoot?.contains(editable) ? panelRoot.querySelector('[aria-label="Close feedback panel"]') : null;
					try { if (closeBtn) closeBtn.focus({ preventScroll: true }); else editable.blur(); } catch {}
				}
				return;
			}
			draftEscSignature = null;
			if (popoverEl) { killEvent(e); cancelPopover(); return; }
			if (panelEl && panelEl.style.display !== 'none') { killEvent(e); closePanel(); return; }
		}
		if (IS_CHORD(e)) {
			if (!e.repeat) revealFab();
			chordWasActive = true;
			syncChromeClickThrough();
		}
	}
	addFeedbackListener('keydown', feedbackKeydown, true);

	function feedbackKeyup(e) {
		if (ladderForwarded.has(e)) return;
		if (chordWasActive && !IS_CHORD(e)) {
			chordWasActive = false;
			syncChromeClickThrough();
			hideOutline();
			restoreEditorOutline();
			// Chord released: resolve whatever was selected during the hold. One target
			// opens the normal popover, several open the merged group popover. Any
			// unopened gesture resolves here, live or wall-clock-stale — the physical
			// key release is what ends it, and dropping a stale one silently ate
			// selections from the common "click, glance, release" rhythm.
			if (chordGesture && !chordGesture.opened) {
				killEvent(e);
				finishChordGesture(e);
				return;
			}
			const now = performance.now();
			if (now - lastChordRelease < DOUBLE_TAP_MS) {
				lastChordRelease = -Infinity;
				if (panelEl && panelEl.style.display !== 'none') closePanel();
				else openPanel();
				return;
			}
			lastChordRelease = now;
		}
		if (!IS_CHORD(e) && !hasAnnotations()) scheduleConcealFab();
	}
	addFeedbackListener('keyup', feedbackKeyup, true);

	// A chord keyup can be lost (Cmd-Tab, focus entering a cross-origin frame).
	// Without a reset the chrome stays pointer-transparent and clicks fall through
	// to the page. Any later non-chord interaction is a safe release point.
	function releaseChordFromFocusLoss() {
		if (!chordWasActive) return;
		chordWasActive = false;
		// A lost keyup would otherwise leave an unresolved gesture that swallows
		// the next unrelated click (the wall-clock safety valve no longer applies).
		clearChordGesture();
		syncChromeClickThrough();
		hideOutline();
		restoreEditorOutline();
	}
	addEventListener('blur', releaseChordFromFocusLoss);
	addEventListener('focusin', releaseChordFromFocusLoss, true);
	addEventListener('pointerdown', (e) => {
		if (chordWasActive && !e.altKey && !e.metaKey && !e.ctrlKey) releaseChordFromFocusLoss();
	}, true);

	// Touch devices have no Alt+chord. A stationary long-press annotates the
	// element under the finger; any drag cancels it so scrolling still works.
	let touchHoldTimer = null;
	let touchStart = null;
	let touchPreviewTimer = null;
	let touchPreviewShown = false;
	function clearTouchPreview() { if (touchPreviewTimer) { clearTimeout(touchPreviewTimer); touchPreviewTimer = null; } }
	function clearTouchPreviewShown() { clearTouchPreview(); if (touchPreviewShown) { touchPreviewShown = false; restoreEditorOutline(); } }
	// A long-press that opened an editor must not also activate a link/button in
	// the page when the browser synthesises the click after touchend.
	let suppressClick = null;
	addEventListener('touchstart', (e) => {
		// A hold during pick/chord would open a competing popover whose
		// commit bypasses exitPick; pick taps and chord clicks own the finger.
		if (pickMode || chordWasActive) return;
		// A second finger means the user is pinching, scrolling or otherwise
		// gesturing: a pending single-finger hold must not fire mid-gesture.
		if (e.touches.length !== 1) {
			if (touchHoldTimer) { clearTimeout(touchHoldTimer); touchHoldTimer = null; touchStart = null; clearTouchPreviewShown(); }
			return;
		}
		suppressClick = null;
		const t = e.touches[0];
		touchStart = { x: t.clientX, y: t.clientY, el: t.target };
		// Pending feedback halfway through the hold: preview the would-be
		// target so a blind 550ms commit becomes a verifiable one.
		clearTouchPreview();
		touchPreviewTimer = setTimeout(() => {
			touchPreviewTimer = null;
			const heldPreview = touchStart;
			if (!heldPreview) return;
			const syntheticPreview = {
				clientX: heldPreview.x, clientY: heldPreview.y, target: heldPreview.el,
				composedPath: () => [heldPreview.el], view: window
			};
			const previewEl = resolveChordTarget(syntheticPreview, heldPreview.el) || heldPreview.el;
			if (previewEl && previewEl.nodeType === 1 && !isRfChrome(previewEl)) {
				touchPreviewShown = true;
				showOutline(previewEl);
				try { navigator.vibrate?.(8); } catch {}
			}
		}, 250);
		touchHoldTimer = setTimeout(() => {
			touchHoldTimer = null;
			clearTouchPreview();
			touchPreviewShown = false;
			const held = touchStart;
			if (!held) return;
			// Resolve the same "thing" the chord path would: pierce transparent
			// guidance layers and re-check the element under the recorded point.
			const synthetic = {
				clientX: held.x, clientY: held.y, target: held.el,
				composedPath: () => [held.el], view: window
			};
			const el = resolveChordTarget(synthetic, held.el) || held.el;
			if (el && el.nodeType === 1 && !isRfChrome(el)) {
				// Suppress by the *touched* node and point, not the pierced target:
				// the browser's synthetic click goes to the layer under the finger.
				suppressClick = { el: held.el, x: held.x, y: held.y, until: performance.now() + 600 };
				// Clear any native selection/callout the hold started, so the
				// OS toolbar does not compete with the editor for the screen.
				try { window.getSelection?.()?.removeAllRanges(); } catch {}
				try { navigator.vibrate?.(10); } catch {}
				showPopover(el, capturableEl(el).data);
				// Touch entry point: reveal the FAB behind the editor so a
				// touch-first session discovers the panel path (corner hover and
				// chord do not exist on touch-only devices).
				revealFab();
			}
		}, 550);
	}, { passive: true });
	// Capture before the page sees the synthetic click. A click in our own
	// chrome is never that synthetic page click — and its presented path may
	// cross the touched node — so it must not be suppressed.
	addEventListener('click', (e) => {
		if (!suppressClick) return;
		if (eventFromRfChrome(e)) { suppressClick = null; return; }
		const live = performance.now() < suppressClick.until;
		const path = e.composedPath ? e.composedPath() : [e.target];
		const point = topClientPoint(e);
		const near = Math.abs(point.x - suppressClick.x) < 24 && Math.abs(point.y - suppressClick.y) < 24;
		if (live && (path.includes(suppressClick.el) || near)) killEvent(e);
		suppressClick = null;
	}, true);
	addEventListener('touchmove', (e) => {
		// Check every active touch: movement by the second finger must cancel the
		// hold just as movement by the original finger does.
		const moved = [...e.touches].some(t => touchStart && Math.hypot(t.clientX - touchStart.x, t.clientY - touchStart.y) > 12);
		if (touchHoldTimer && touchStart && moved) {
			clearTimeout(touchHoldTimer);
			touchHoldTimer = null;
			clearTouchPreviewShown();
		}
	}, { passive: true });
	const cancelTouchHold = () => { if (touchHoldTimer) { clearTimeout(touchHoldTimer); touchHoldTimer = null; } clearTouchPreviewShown(); };
	// The synthetic click follows touchend, so the suppression window starts at
	// release, not when the hold timer fired (which a long press can precede by
	// much more than 600 ms).
	addEventListener('touchend', () => {
		cancelTouchHold();
		if (suppressClick) suppressClick.until = performance.now() + 600;
	}, { passive: true });
	addEventListener('touchcancel', () => { cancelTouchHold(); suppressClick = null; }, { passive: true });
	// While a hold is pending (or just fired), the native context menu / link
	// preview / callout would fight the annotate gesture; eat the menu only.
	addEventListener('contextmenu', (e) => {
		if (touchHoldTimer || touchPreviewTimer || (suppressClick && performance.now() < suppressClick.until)) {
			try { e.preventDefault(); } catch {}
		}
	}, true);

	// A selector can point at a different component after a route swap, so closing is
	// safer than silently retargeting an unsaved draft onto the new screen. But SPAs
	// and analytics fire pushState/replaceState constantly without changing the URL
	// — only an actual location change counts as navigation.
	let lastRouteUrl = location.href;
	function handleRouteChange(reason) {
		if (location.href === lastRouteUrl) return;
		const from = new URL(lastRouteUrl, location.href);
		const to = new URL(location.href, location.href);
		lastRouteUrl = location.href;
		if (!popoverEl && !pickMode && !chordGesture) return;
		// Query churn (analytics, filters) never swaps a document. Plain in-page
		// anchors keep the draft when reached through a hashchange; a pushState
		// hash change is an SPA route, and route-shaped hashes swap views too.
		const docChanged = from.origin + from.pathname !== to.origin + to.pathname;
		const hashChanged = from.hash !== to.hash;
		// Chrome fires popstate as well as hashchange for `location.hash = …`,
		// so the in-page-anchor exemption applies to both (route-shaped hashes
		// still tear down).
		if (!docChanged && (!hashChanged || ((reason === 'hashchange' || reason === 'popstate') && !looksLikeRouteHash(to.hash)))) {
			anchor?.wake?.();
			return;
		}
		dismissTransient('route');
		showToast('Draft selection closed after page navigation');
	}
	for (const method of ['pushState', 'replaceState']) {
		try {
			const original = history[method];
			if (typeof original !== 'function' || original.__rfPatched) continue;
			const patched = function (...args) {
				const result = original.apply(this, args);
				handleRouteChange('history');
				return result;
			};
			patched.__rfPatched = true;
			history[method] = patched;
		} catch {
			// A frozen or hostile `history` degrades to "no SPA close" instead
			// of throwing here and aborting the rest of init.
		}
	}
	addEventListener('popstate', () => handleRouteChange('popstate'));
	// Hash-router SPAs never touch the History API; without this their route
	// changes would leave a draft pointing at the old screen.
	addEventListener('hashchange', () => handleRouteChange('hashchange'));

	// Another tab (or a same-origin frame instance) changed the shared record.
	// Reconcile instead of letting the next save clobber it.
	addEventListener('storage', (e) => {
		if (e.key !== STORAGE_KEY) return;
		// Reconcile from the event payload, not a second synchronous read of storage.
		// A synthetic event can omit newValue; fall back to reading it then.
		reconcileStored(e.newValue === null ? undefined : e.newValue);
		if (panelRoot) renderPanel();
		showToast('Annotations updated in another tab');
	});
	addEventListener('beforeunload', (e) => {
		if (draftDirty() || panelQuickDirty()) { e.preventDefault(); e.returnValue = ''; }
	});
	// Flush the session draft snapshot on the way out so a reload/crash keeps
	// the recoverable copy current (the debounce alone would lose the tail).
	addEventListener('pagehide', () => { try { draftPersistHook?.(); } catch {} });
	// When a page top-layer element closes or toggles, re-raise our hosts so they
	// stay above whatever is left in the top layer. Our own hide+show fires these
	// events too — ignoring them is what stops a re-raise from re-raising itself.
	function onPageLayerChange(e) {
		inspectionCache.delete(document);
		if (isOwnChrome(e.target)) return;
		reseatChrome();
	}
	addEventListener('close', onPageLayerChange, true);
	addEventListener('toggle', onPageLayerChange, true);

	// A narrow product configuration surface: it holds no user data and cannot
	// read comments or clear them, so it is safe under @grant none. The full
	// page-facing object below stays harness-only.
	try {
		Object.defineProperty(window, 'rapidFeedback', {
			value: Object.freeze({ setProjectRoot }), configurable: false, writable: false
		});
	} catch { try { window.rapidFeedback = { setProjectRoot }; } catch {} }

	// The page-facing global is a harness affordance, not a product API. Under
	// @grant none a page script would otherwise read every comment and call
	// clear(). The dev-only test harness sets __RF_TEST_MODE__ before injecting.
	if (window.__RF_TEST_MODE__) {
		window.__SCOPE_FEEDBACK_API__ = {
			markdown() { return toMarkdown(annotations); },
			json() { return toFeedbackJSON(annotations); },
			get annotations() { return annotations; },
			clear() { persist(() => { markDeleted(annotations); annotations = []; }); },
			openPanel() { openPanel(); },
			setProjectRoot,
		};
	}

	// --- Init ---
	load();
	loadPopoverOffset();
	let domBooted = false;
	function maybeShowCoarseHint() {
		try {
			if (localStorage.getItem(COARSE_HINT_KEY)) return;
			localStorage.setItem(COARSE_HINT_KEY, '1');
		} catch { /* storage-unavailable session: hint once per load */ }
		showToast('Tap \u270f \u2192 Add feedback \u2192 tap a target \u00b7 or long-press an element', 'hint');
	}
	function bootDom() {
		if (domBooted || !document.documentElement) return;
		domBooted = true;
		observeChromeHeal();
		if (IS_TOP_FRAME) scanFeedbackFrames(document);
		// No eager FAB build (#62): revealFab constructs it on demand, so a page
		// that never reveals it pays no shadow host, style blocks, or button.
		if (hasAnnotations() || isCoarsePointer()) revealFab();
		loadRecoveredDraft();
		if (draftPending) revealFab();
		if (isCoarsePointer()) maybeShowCoarseHint();
	}
	if (document.readyState === 'loading' || !document.documentElement) {
		document.addEventListener('DOMContentLoaded', bootDom, { once: true });
	} else {
		bootDom();
	}
})();
