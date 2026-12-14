// 2026-11-21 feedback: our input window owns interactions over its own surface
// (a click in the editor must not fire a page modal's outside-press/click-away),
// and a chord target inside a top-layer modal must keep that target even when
// the engine's elementsFromPoint omits top-layer content.
const { POP, createReporter, withPage, waitFor, waitForPopover } = require('./common');
const fs = require('fs');

const SCRIPT = fs.readFileSync(__dirname + '/../rapid-feedback.user.js', 'utf8');
const OUTLINE = `[...document.querySelectorAll('[data-rf-chrome]')].map(h => h.shadowRoot?.querySelector('[data-rf-outline]')).find(Boolean)`;
const delay = ms => new Promise(r => setTimeout(r, ms));

// Mirror the tool's platform detection so the chord fixture works in both the
// Chrome and Firefox harness runs.
const chordModifier = async (page) => {
	const useMeta = await page.evaluate(() => navigator.userAgentData?.platform
		? navigator.userAgentData.platform === 'macOS'
		: /Mac|iPhone|iPod|iPad/i.test(navigator.platform || ''));
	return useMeta ? 'Meta' : 'Control';
};

// A ui-sdk-style top-layer dialog (a popover div, like the real app's
// DialogContent) with a child target, plus the outside-press listener ui-sdk
// installs on window capture: a press outside the dialog content dismisses it.
const MAKE_DIALOG = () => {
	const dlg = document.createElement('div');
	dlg.id = 'rf-dialog';
	dlg.setAttribute('popover', 'manual');
	dlg.style.cssText = 'position:fixed;top:100px;left:300px;width:440px;height:280px;margin:0;padding:0;border:1px solid #999';
	dlg.innerHTML = '<dl><dt>Kind</dt><dd id="rf-child" style="width:220px;height:18px;background:#eef">Interview 07 — Marina · interview</dd></dl>';
	document.body.appendChild(dlg);
	dlg.showPopover();
	window.__rfDialogCloses = 0;
	addEventListener('pointerdown', (e) => {
		// ui-sdk treats a press as outside unless the composed path crosses the
		// dialog content. Our editor must present itself as inside that surface.
		if (e.composedPath().includes(dlg)) return;
		if (dlg.matches(':popover-open')) { dlg.hidePopover(); window.__rfDialogCloses++; }
	}, { capture: true });
};

// A plain (non-top-layer) modal like Scope's intake surface: a fixed backdrop
// div wrapping a fixed panel div — no <dialog>, no popover attribute, and
// (unless asked) no role="dialog" or modal-ish class names for a detector to
// lean on. Its click-away rule comes in the two other common forms: a
// target-containment check on pointerdown, and a composedPath check on
// mousedown. top-layer-only spoofing misses both.
const MAKE_PLAIN_MODAL = ({ role }) => {
	const backdrop = document.createElement('div');
	backdrop.id = 'rf-plain-backdrop';
	backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:50';
	const panel = document.createElement('div');
	panel.id = 'rf-plain-panel';
	if (role) { panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); }
	panel.style.cssText = 'position:fixed;top:120px;left:320px;width:560px;height:300px;margin:0;padding:18px 20px;background:#fff;border:1px solid #999';
	panel.innerHTML = '<div id="rf-intake-panel-head" style="height:52px">New artefact</div><p>Intake form</p>';
	backdrop.appendChild(panel);
	document.body.appendChild(backdrop);
	window.__rfPlainCloses = 0;
	const close = () => { if (backdrop.style.display !== 'none') { window.__rfPlainCloses++; backdrop.style.display = 'none'; } };
	addEventListener('pointerdown', (e) => { if (!panel.contains(e.target)) close(); }, { capture: true });
	addEventListener('mousedown', (e) => { if (!e.composedPath().includes(panel)) close(); }, { capture: true });
};

const PANEL_TA = `(() => { for (const h of document.querySelectorAll('[data-rf-chrome]')) { const t = h.shadowRoot?.querySelector('.rf-panel-footer textarea'); if (t) { const r = t.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, value: t.value }; } } return null; })()`;
const PANEL_OPEN = `[...document.querySelectorAll('[data-rf-chrome]')].some(h => h.shadowRoot?.querySelector('.rf-panel'))`;

module.exports = async function run() {
	const { check, finish } = createReporter();
	return withPage(async (page, chordClick) => {
		let chordKey;
		// --- A: the editor hijacks interactions over its own surface ---
		await page.evaluate(MAKE_DIALOG);
		await page.keyboard.down('Alt');
		chordKey = await chordModifier(page);
		await page.keyboard.down(chordKey);
		await chordClick('#rf-child');
		await page.keyboard.up(chordKey);
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		check('chord-click opened the editor', await page.evaluate(`!!(${POP})`));
		const closesAfterChord = await page.evaluate(() => window.__rfDialogCloses);
		check('the chord click itself kept the modal open', closesAfterChord === 0, String(closesAfterChord));

		const ta = await page.evaluate(`(() => {
			const p = ${POP}; const r = p.querySelector('.rf-popover-ta').getBoundingClientRect();
			const pr = p.getBoundingClientRect();
			return { x: r.x + r.width / 2, y: r.y + r.height / 2, r: r.toJSON(), popover: pr.toJSON() };
		})()`);
		await page.mouse.click(ta.x, ta.y);
		await delay(200);
		const afterEditorClick = await page.evaluate(`(() => ({
			open: document.getElementById('rf-dialog').matches(':popover-open'),
			closes: window.__rfDialogCloses,
			editor: !!(${POP}),
		}))()`);
		check('a click in the feedback editor does not click the modal away',
			afterEditorClick.open && afterEditorClick.closes === 0, JSON.stringify(afterEditorClick));
		check('the editor stays focused and open for typing', afterEditorClick.editor, JSON.stringify(afterEditorClick));
		const focus = await page.evaluate(`(() => { const ta = ${POP}.querySelector('.rf-popover-ta'); ta.focus(); return { active: document.activeElement === ta, activeTag: document.activeElement?.tagName, activeCls: document.activeElement?.className }; })()`);
		await page.keyboard.type('modal draft');
		const typed = await page.evaluate(`(() => ${POP}.querySelector('.rf-popover-ta').value)()`);
		check('the editor still receives keystrokes', typed === 'modal draft', JSON.stringify({ typed, focus }));

		// A click genuinely outside the modal must still dismiss it.
		await page.mouse.click(60, 700);
		await delay(200);
		const afterOutside = await page.evaluate(`(() => ({
			open: document.getElementById('rf-dialog').matches(':popover-open'),
			closes: window.__rfDialogCloses,
			editor: !!(${POP}),
		}))()`);
		check('an outside click still dismisses the modal', !afterOutside.open && afterOutside.closes === 1, JSON.stringify(afterOutside));
		check('the outside click does not close the editor', afterOutside.editor, JSON.stringify(afterOutside));

		// --- B: a top-layer child stays the target when hit-testing misses it ---
		await page.reload();
		await page.evaluate(() => { window.__RF_TEST_MODE__ = true; });
		await page.evaluate(SCRIPT);
		await page.evaluate(() => {
			const dlg = document.createElement('div');
			dlg.id = 'rf-dialog';
			dlg.setAttribute('popover', 'manual');
			dlg.style.cssText = 'position:fixed;top:100px;left:300px;width:440px;height:280px;margin:0;padding:0;border:1px solid #999';
			dlg.innerHTML = '<dl><dt>Kind</dt><dd id="rf-child" style="width:220px;height:18px;background:#eef">Interview 07 — Marina · interview</dd></dl>';
			document.body.appendChild(dlg);
			dlg.showPopover();
			// Simulate an engine whose elementsFromPoint omits top-layer content:
			// only page elements behind the modal are returned.
			const native = document.elementsFromPoint.bind(document);
			document.elementsFromPoint = (x, y) => native(x, y)
				.filter(el => !el.closest?.('dialog[open], [popover]:popover-open'));
		});
		const box = await page.evaluate(() => {
			const r = document.getElementById('rf-child').getBoundingClientRect();
			return { x: r.x + r.width / 2, y: r.y + r.height / 2, rect: { x: r.x, y: r.y, w: r.width, h: r.height } };
		});
		await page.keyboard.down('Alt');
		chordKey = await chordModifier(page);
		await page.keyboard.down(chordKey);
		await page.mouse.move(box.x, box.y);
		await waitFor(page, `!!(${OUTLINE})`, { description: 'outline for top-layer child' });
		await delay(150); // let the rAF coalesced hover settle on the final event
		const outline = await page.evaluate(`(() => { const r = ${OUTLINE}.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
		await page.keyboard.up(chordKey);
		await page.keyboard.up('Alt');
		check('outline tracks a modal child when hit-testing omits top layer',
			Math.abs(outline.x - (box.rect.x - 2)) <= 2 && Math.abs(outline.y - (box.rect.y - 2)) <= 2
				&& Math.abs(outline.w - (box.rect.w + 8)) <= 2 && Math.abs(outline.h - (box.rect.h + 8)) <= 2,
			JSON.stringify({ target: box.rect, outline }));

		// --- C: a backdrop rule that judges the press by geometry, not by path ---
		// ui-sdk's `pressedBackdrop` is `target === el && point outside el's rect`.
		// Section A only modelled the "path misses the layer" form, so prepending
		// the layer itself satisfied A and still fired this one: our editor sits
		// outside the dialog's box, so the press read as a backdrop click and
		// dismissed the palette. The fake path must not present the layer as its
		// first node.
		await page.reload();
		await page.evaluate(() => { window.__RF_TEST_MODE__ = true; });
		await page.evaluate(SCRIPT);
		await page.evaluate(() => {
			const dlg = document.createElement('div');
			dlg.id = 'rf-palette';
			dlg.setAttribute('popover', 'manual');
			// Narrow on purpose: the popover is ~380px wide, so a press on its
			// textarea centre lands outside this box in x. That is the shape that
			// exposes the bug — the reported palette is 520px wide and its editor
			// opened to the left of it.
			dlg.style.cssText = 'position:fixed;top:100px;left:300px;width:120px;height:200px;margin:0;padding:0;border:1px solid #999';
			dlg.innerHTML = '<h2 id="rf-pal-child" style="width:110px;height:20px">Palette</h2>';
			document.body.appendChild(dlg);
			dlg.showPopover();
			window.__rfBackdropCloses = 0;
			// ui-sdk's shape (foundation/popups/popup.js): `contains` is false when
			// the press is reported ON the layer at a point outside its own box, and
			// a layer whose `contains` is false is dismissed as an outside press.
			const outsideBox = (p, r) => p.x < r.left || p.x > r.right || p.y < r.top || p.y > r.bottom;
			addEventListener('pointerdown', (e) => {
				const target = e.composedPath()[0];
				const pressedBackdrop = target === dlg && 'clientX' in e
					&& outsideBox({ x: e.clientX, y: e.clientY }, dlg.getBoundingClientRect());
				const inside = (target && dlg.contains(target)) && !pressedBackdrop;
				if (!inside && dlg.matches(':popover-open')) {
					dlg.hidePopover();
					window.__rfBackdropCloses++;
				}
			}, { capture: true });
		});
		await page.keyboard.down('Alt');
		chordKey = await chordModifier(page);
		await page.keyboard.down(chordKey);
		await chordClick('#rf-pal-child');
		await page.keyboard.up(chordKey);
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		const ta2 = await page.evaluate(`(() => {
			const p = ${POP}; const r = p.querySelector('.rf-popover-ta').getBoundingClientRect();
			return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
		})()`);
		await page.mouse.click(ta2.x, ta2.y);
		await delay(200);
		const backdropState = await page.evaluate(`(() => ({
			open: document.getElementById('rf-palette').matches(':popover-open'),
			closes: window.__rfBackdropCloses,
			editor: !!(${POP}),
		}))()`);
		check('a click in the editor is not read as a backdrop press',
			backdropState.open && backdropState.closes === 0, JSON.stringify(backdropState));
		// And a genuine press on the backdrop (the layer itself, outside its box)
		// must still dismiss it — the fix must not make the layer immune.
		await page.mouse.click(60, 700);
		await delay(200);
		const afterBackdrop = await page.evaluate(`(() => ({
			open: document.getElementById('rf-palette').matches(':popover-open'),
			closes: window.__rfBackdropCloses,
			editor: !!(${POP}),
		}))()`);
		check('a real backdrop press still dismisses the layer',
			!afterBackdrop.open && afterBackdrop.closes === 1, JSON.stringify(afterBackdrop));

		// --- D: a plain-div modal (the reported Scope intake shape) ---
		// The editor's press must read as inside the panel for BOTH handler
		// forms — target containment and composedPath — on pointerdown and on
		// mousedown. The panel carries no role/class hooks: only the annotated
		// target's ancestor chain identifies the surface.
		await page.reload();
		await page.evaluate(() => { window.__RF_TEST_MODE__ = true; });
		await page.evaluate(SCRIPT);
		await page.evaluate(MAKE_PLAIN_MODAL, { role: false });
		await page.keyboard.down('Alt');
		chordKey = await chordModifier(page);
		await page.keyboard.down(chordKey);
		await chordClick('#rf-intake-panel-head');
		await page.keyboard.up(chordKey);
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		const plainAfterChord = await page.evaluate(() => window.__rfPlainCloses);
		check('chord-clicking inside a plain modal kept it open', plainAfterChord === 0, String(plainAfterChord));
		const ta3 = await page.evaluate(`(() => {
			const p = ${POP}; const r = p.querySelector('.rf-popover-ta').getBoundingClientRect();
			return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
		})()`);
		await page.mouse.click(ta3.x, ta3.y);
		await page.keyboard.type('plain modal draft');
		await delay(200);
		const plainAfterEditor = await page.evaluate(`(() => ({
			visible: document.getElementById('rf-plain-backdrop').style.display !== 'none',
			closes: window.__rfPlainCloses,
			editor: !!(${POP}),
			value: ${POP}.querySelector('.rf-popover-ta').value,
		}))()`);
		check('a click in the editor does not dismiss a plain modal',
			plainAfterEditor.visible && plainAfterEditor.closes === 0, JSON.stringify(plainAfterEditor));
		check('the plain-modal editor keeps the click focus and keystrokes',
			plainAfterEditor.editor && plainAfterEditor.value === 'plain modal draft', JSON.stringify(plainAfterEditor));
		await page.mouse.click(60, 700);
		await delay(200);
		const plainAfterOutside = await page.evaluate(`(() => ({
			visible: document.getElementById('rf-plain-backdrop').style.display !== 'none',
			closes: window.__rfPlainCloses,
		}))()`);
		check('a real outside press still dismisses the plain modal',
			!plainAfterOutside.visible && plainAfterOutside.closes === 1, JSON.stringify(plainAfterOutside));

		// --- E: panel interaction while a plain role=dialog modal is open ---
		// No annotated target lives in this modal, so the surface has to be
		// found generically. A click in the panel's own quick-comment box is
		// our chrome's press, not a click on the backdrop.
		await page.reload();
		await page.evaluate(() => { window.__RF_TEST_MODE__ = true; });
		await page.evaluate(SCRIPT);
		await page.evaluate(MAKE_PLAIN_MODAL, { role: true });
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await waitFor(page, PANEL_OPEN, { description: 'panel open' });
		const pta = await page.evaluate(PANEL_TA);
		await page.mouse.click(pta.x, pta.y);
		await page.keyboard.type('panel draft');
		await delay(200);
		const roleAfterPanel = await page.evaluate(`(() => ({
			visible: document.getElementById('rf-plain-backdrop').style.display !== 'none',
			closes: window.__rfPlainCloses,
		}))()`);
		const ptaAfter = await page.evaluate(PANEL_TA);
		check('a click in the panel does not dismiss the plain modal',
			roleAfterPanel.visible && roleAfterPanel.closes === 0, JSON.stringify(roleAfterPanel));
		check('the panel still receives the click and keystrokes', ptaAfter?.value === 'panel draft', JSON.stringify(ptaAfter));
		await page.mouse.click(60, 700);
		await delay(200);
		const roleAfterOutside = await page.evaluate(`(() => ({
			visible: document.getElementById('rf-plain-backdrop').style.display !== 'none',
			closes: window.__rfPlainCloses,
		}))()`);
		check('a real outside press still dismisses the role=dialog modal',
			!roleAfterOutside.visible && roleAfterOutside.closes === 1, JSON.stringify(roleAfterOutside));

		// --- F: panel list delegation survives the absorbed press ---
		// Presenting our press as the modal's changes what e.target says at
		// window/document level. Our own delegated panel handler reads
		// e.target.closest(...); it must still find the real button, or edits
		// and deletes silently stop working whenever a modal is open.
		await page.reload();
		await page.evaluate(() => { window.__RF_TEST_MODE__ = true; });
		await page.evaluate(SCRIPT);
		await page.keyboard.down('Alt');
		chordKey = await chordModifier(page);
		await page.keyboard.down(chordKey);
		await chordClick('#c1');
		await page.keyboard.up(chordKey);
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-popover-ta').value = 'made on plain page'; p.querySelector('.rf-btn-primary').click(); })()`);
		await waitFor(page, `!(${POP})`, { description: 'popover submitted' });
		await page.evaluate(MAKE_PLAIN_MODAL, { role: true });
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await waitFor(page, PANEL_OPEN, { description: 'panel open for delete' });
		const delPt = await page.evaluate(`(() => {
			for (const h of document.querySelectorAll('[data-rf-chrome]')) {
				const b = h.shadowRoot?.querySelector('.rf-btn-del');
				if (b) { const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }
			}
			return null;
		})()`);
		check('the panel shows the saved annotation', !!delPt, JSON.stringify(delPt));
		await page.mouse.click(delPt.x, delPt.y);
		await delay(150);
		await page.mouse.click(delPt.x, delPt.y); // second tap confirms the armed delete
		await delay(250);
		const afterDelete = await page.evaluate(`(() => ({
			annotations: window.__SCOPE_FEEDBACK_API__.annotations.length,
			visible: document.getElementById('rf-plain-backdrop').style.display !== 'none',
			closes: window.__rfPlainCloses,
		}))()`);
		check('delete still works while the plain modal is open', afterDelete.annotations === 0, JSON.stringify(afterDelete));
		check('and the delete press did not dismiss the modal',
			afterDelete.visible && afterDelete.closes === 0, JSON.stringify(afterDelete));

		// --- G: bubble-phase absorption + focus-outside dismissal (Safari/Scope) ---
		// 1. Metadata declares @run-at document-start so our window capture
		//    presentation registers before page scripts (e.g. ui-sdk's window
		//    capture outside-press listener).
		// 2. Bubble-phase listeners on document/window (click-away, geometry
		//    checks, keyboard shortcuts) never see events from our chrome.
		// 3. Focus-outside listeners (focusin capture, focusout relatedTarget)
		//    see focus entering our chrome as still inside the host dialog, while
		//    genuinely focusing a page control outside the dialog still closes it.
		check('userscript declares @run-at document-start', /^\/\/\s*@run-at\s+document-start\b/m.test(SCRIPT));
		await page.reload();
		await page.evaluate(() => { window.__RF_TEST_MODE__ = true; });
		await page.evaluate(SCRIPT);
		await page.evaluate(() => {
			const dlg = document.createElement('div');
			dlg.id = 'ui-sdk-cl-54-content';
			dlg.className = 'ia-account-dialog';
			dlg.setAttribute('role', 'dialog');
			dlg.setAttribute('popover', 'manual');
			dlg.style.cssText = 'position:fixed;top:40px;left:320px;width:440px;height:300px;background:#fff;border:1px solid #dde3ea;border-radius:12px;padding:16px';
			dlg.innerHTML = '<h2>Account &amp; profile</h2><button id="rf-acc-close" type="button">Close</button><input id="rf-acc-name" value="Alice">';
			document.body.appendChild(dlg);
			dlg.showPopover();
			const outsideBtn = document.createElement('button');
			outsideBtn.id = 'rf-outside-focusable';
			outsideBtn.textContent = 'Outside';
			outsideBtn.style.cssText = 'position:fixed;left:20px;bottom:20px';
			document.body.appendChild(outsideBtn);

			window.__rfBubbleSeen = [];
			window.__rfFocusCloses = 0;
			const closeDlg = () => { if (dlg.matches(':popover-open')) { dlg.hidePopover(); window.__rfFocusCloses++; } };
			for (const type of ['pointerdown', 'mousedown', 'click', 'focusin', 'keydown', 'input']) {
				document.addEventListener(type, (e) => { window.__rfBubbleSeen.push(type); });
				window.addEventListener(type, (e) => { window.__rfBubbleSeen.push('win:' + type); });
			}
			// Focus-outside dismissal in both common forms: capture focusin and
			// dialog-level focusout inspecting relatedTarget.
			window.addEventListener('focusin', (e) => {
				if (!dlg.contains(e.target) && !e.composedPath().includes(dlg)) closeDlg();
			}, { capture: true });
			dlg.addEventListener('focusout', (e) => {
				if (e.relatedTarget && !dlg.contains(e.relatedTarget)) closeDlg();
			});
			document.getElementById('rf-acc-name').focus();
		});
		await page.keyboard.down('Alt');
		chordKey = await chordModifier(page);
		await page.keyboard.down(chordKey);
		await chordClick('#ui-sdk-cl-54-content');
		await page.keyboard.up(chordKey);
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		// Clear any bubble events from the chord keydown/keyup on the page before
		// interacting with the popover itself.
		await page.evaluate(() => { window.__rfBubbleSeen.length = 0; });
		const ta4 = await page.evaluate(`(() => {
			const p = ${POP}; const r = p.querySelector('.rf-popover-ta').getBoundingClientRect();
			return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
		})()`);
		await page.mouse.click(ta4.x, ta4.y);
		await page.keyboard.type('absorbed');
		await delay(200);
		const afterAbsorb = await page.evaluate(`(() => ({
			open: document.getElementById('ui-sdk-cl-54-content').matches(':popover-open'),
			focusCloses: window.__rfFocusCloses,
			bubbleSeen: [...window.__rfBubbleSeen],
			editor: !!(${POP}),
			value: ${POP}?.querySelector('.rf-popover-ta')?.value || '',
		}))()`);
		check('clicking and typing in the popover keeps focus-outside dialog open',
			afterAbsorb.open && afterAbsorb.focusCloses === 0, JSON.stringify(afterAbsorb));
		check('popover absorbs pointer/mouse/click/focusin/key/input from page bubble listeners',
			afterAbsorb.bubbleSeen.length === 0, JSON.stringify(afterAbsorb.bubbleSeen));
		check('popover received the typed text',
			afterAbsorb.editor && afterAbsorb.value === 'absorbed', JSON.stringify(afterAbsorb));

		// Focusing a genuine outside page control still dismisses the dialog.
		await page.evaluate(() => { document.getElementById('rf-outside-focusable').focus(); });
		await delay(100);
		const afterRealFocusOut = await page.evaluate(() => ({
			open: document.getElementById('ui-sdk-cl-54-content').matches(':popover-open'),
			focusCloses: window.__rfFocusCloses,
		}));
		check('a genuine outside focus still dismisses the dialog',
			!afterRealFocusOut.open && afterRealFocusOut.focusCloses === 1, JSON.stringify(afterRealFocusOut));

		return finish();
	});
};
