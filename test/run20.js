// Round-one UX-run fixes (2026-12-11 report): Styles grid pairing, Tab
// containment in both dialogs, chip pressed state, destination-clear and
// drag focus parking, inline-edit Escape cancel, zoom disabled affordance,
// primary-hint visibility, panel open focus, sort scroll reset, header
// count under filter, and mouse-corner FAB reveal.
const { POP, createReporter, withPage, waitFor, waitForPopover, waitForPopoverGone } = require('./common');

const KEY = 'scope_feedback_annotations';
const delay = (ms) => new Promise(r => setTimeout(r, ms));
const PANEL = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;
const popActive = () => page.evaluate(`(() => { const p = ${POP}; if (!p) return null; const a = p.getRootNode().host.shadowRoot?.activeElement; return a ? { tag: a.tagName, cls: a.className || '', text: (a.textContent || '').trim() } : null; })()`);

let pageRef = null;
const popActiveP = () => pageRef.evaluate(`(() => { const p = ${POP}; if (!p) return null; const a = p.getRootNode().host.shadowRoot?.activeElement; return a ? { tag: a.tagName, cls: a.className || '', text: (a.textContent || '').trim() } : null; })()`);

module.exports = async function run20() {
	const { check, finish } = createReporter();
	return withPage(async (page, chordClick) => {
		pageRef = page;
		const annot = async (sel) => {
			await page.keyboard.down('Alt');
			await page.keyboard.down('Meta');
			await chordClick(sel);
			await page.keyboard.up('Meta');
			await page.keyboard.up('Alt');
			await waitForPopover(page);
		};
		const cancel = async () => {
			await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
			await waitForPopoverGone(page);
		};
		const seed = async (rows) => {
			await page.evaluate((rows, key) => {
				localStorage.setItem(key, JSON.stringify({ annotations: rows, deleted: [] }));
				window.dispatchEvent(new StorageEvent('storage', { key }));
			}, rows, KEY);
		};

		// --- FAB corner reveal for mouse-only users (before any annotation) ---
		await page.mouse.move(1190, 790);
		await delay(300);
		let fab = await page.evaluate(() => { for (const h of [...document.body.children, ...document.documentElement.children]) { const b = h.shadowRoot?.querySelector('.rf-fab'); if (b) return { on: b.classList.contains('rf-fab-on'), tabIndex: b.tabIndex }; } return null; });
		check('hovering the bottom-right corner reveals the FAB without the chord', fab && fab.on && fab.tabIndex === 0, JSON.stringify(fab));
		await page.mouse.move(400, 300);
		await delay(1600);
		fab = await page.evaluate(() => { for (const h of [...document.body.children, ...document.documentElement.children]) { const b = h.shadowRoot?.querySelector('.rf-fab'); if (b) return { on: b.classList.contains('rf-fab-on') }; } return null; });
		check('FAB conceals again after the mouse leaves the corner', fab && !fab.on, JSON.stringify(fab));

		// --- Popover round-one behaviour ---
		await annot('#c1');
		await delay(200);

		// Styles grid pairing: one cell per property, label above its input.
		await page.evaluate(`(() => { const p = ${POP}; p.querySelectorAll('.rf-tab-btn')[1].click(); })()`);
		await delay(250);
		const grid = await page.evaluate(`(() => { const p = ${POP};
			const cells = [...p.querySelectorAll('.rf-styles-grid > div')];
			const first = cells[0];
			const label = first?.querySelector('label')?.getBoundingClientRect();
			const input = first?.querySelector('input')?.getBoundingClientRect();
			return {
				cells: cells.length,
				paired: cells.every(c => c.querySelector('label') && c.querySelector('input')),
				firstLabel: first?.querySelector('label')?.textContent,
				labelAboveInput: !!(label && input && input.top >= label.bottom - 1 && Math.abs(input.left - label.left) < 4),
			}; })()`);
		check('Styles grid pairs each label directly above its input', grid.cells >= 8 && grid.paired && grid.labelAboveInput && grid.firstLabel === 'Padding', JSON.stringify(grid));
		await page.evaluate(`(() => { const p = ${POP}; p.querySelectorAll('.rf-tab-btn')[0].click(); })()`);
		await delay(200);

		// Primary hint only for groups.
		let hint = await page.evaluate(`(() => { const p = ${POP}; return p.querySelector('.rf-primary-hint').style.display; })()`);
		check('primary hint hidden for a single-element annotation', hint === 'none', hint);
		await page.evaluate(`(() => { const p = ${POP}; [...p.querySelectorAll('.rf-btn-sm')].find(b => b.textContent.includes('Select similar'))?.click(); })()`);
		await delay(200);
		hint = await page.evaluate(`(() => { const p = ${POP}; return p.querySelector('.rf-primary-hint').style.display; })()`);
		check('primary hint appears once the selection grows', hint !== 'none', hint);
		await page.evaluate(`(() => { const p = ${POP}; [...p.querySelectorAll('.rf-btn-sm')].find(b => b.textContent.includes('Undo similar'))?.click(); })()`);
		await delay(200);

		// Zoom affordances at tree edges.
		const zoom = await page.evaluate(`(() => { const p = ${POP};
			const by = (n) => [...p.querySelectorAll('.rf-zoom-row button')].find(b => b.getAttribute('aria-label') === n);
			return { parent: by('Parent').getAttribute('aria-disabled'), child: by('First child').getAttribute('aria-disabled'), prev: by('Previous sibling').getAttribute('aria-disabled'), childTab: by('First child').tabIndex }; })()`);
		check('zoom buttons at tree edges report aria-disabled and leave the tab order (childless card: child+prev off, parent on)',
			zoom.child === 'true' && zoom.prev === 'true' && zoom.parent === 'false' && zoom.childTab === -1, JSON.stringify(zoom));

		// Category chip pressed state.
		const chip = await page.evaluate(`(() => { const p = ${POP};
			const chips = [...p.querySelectorAll('.rf-cat-btn')];
			return { activePressed: chips.find(c => c.classList.contains('active'))?.getAttribute('aria-pressed'), othersFalse: chips.filter(c => !c.classList.contains('active')).every(c => c.getAttribute('aria-pressed') === 'false') }; })()`);
		check('active category chip carries aria-pressed=true, others false', chip.activePressed === 'true' && chip.othersFalse, JSON.stringify(chip));

		// Tab containment: Submit is the last stop and wraps to Select similar;
		// Shift+Tab from there wraps back to Submit. Focus never reaches the page.
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-btn-primary').focus(); })()`);
		await page.keyboard.press('Tab');
		await delay(120);
		let active = await popActiveP();
		check('Tab from Submit wraps to the first popover control (drag handle) instead of the page',
			active && (active.cls || '').includes('rf-drag-handle'), JSON.stringify(active));
		await page.keyboard.down('Shift'); await page.keyboard.press('Tab'); await page.keyboard.up('Shift');
		await delay(120);
		active = await popActiveP();
		check('Shift+Tab from the first control wraps back to Submit', active && active.text === 'Submit', JSON.stringify(active));

		// Dragging the popover hands typing focus back to the comment box.
		await popEvalFocusTa(page);
		const handle = await page.evaluate(`(() => { const p = ${POP}; const r = p.querySelector('.rf-drag-handle').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
		await page.mouse.move(handle.x, handle.y);
		await page.mouse.down();
		await page.mouse.move(handle.x + 40, handle.y + 30, { steps: 5 });
		await page.mouse.up();
		await delay(200);
		active = await popActiveP();
		check('dragging the popover returns focus to the comment box', active && active.tag === 'TEXTAREA', JSON.stringify(active));

		// Clearing a destination parks focus on the destination button.
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-dest-btn').click(); })()`);
		await delay(200);
		const c2box = await page.$eval('#c2', el => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
		await page.mouse.click(c2box.x, c2box.y);
		await delay(300);
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('[aria-label="Clear destination"]').focus(); })()`);
		await page.keyboard.press('Enter');
		await delay(200);
		active = await popActiveP();
		check('clearing the destination parks focus on Pick destination', active && active.text.includes('Pick destination'), JSON.stringify(active));
		await cancel();

		// --- Panel round-one behaviour ---
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());
		const now = Date.now();
		await seed([
			{ id: 'r20a', ts: now, selector: '#c1', tag: 'div', text: 'First', category: 'general', url: 'https://elsewhere.test/p', comment: 'alpha' },
			{ id: 'r20b', ts: now + 1, selector: '#c2', tag: 'div', text: 'Second', category: 'bug', url: 'https://elsewhere.test/p', comment: 'bravo' },
			{ id: 'r20c', ts: now + 2, selector: '#c3', tag: 'div', text: 'Third', category: 'general', url: 'https://elsewhere.test/p', comment: 'charlie' },
		]);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(300);
		const panelActive = () => page.evaluate(`(() => { const root = ${PANEL}; const a = root?.activeElement; return a ? { label: a.getAttribute('aria-label'), text: (a.textContent || '').trim(), cls: a.className || '' } : null; })()`);
		let pa = await panelActive();
		check('panel opens with focus on its Close button', pa && pa.label === 'Close feedback panel', JSON.stringify(pa));

		// Inline edit Escape cancels (text restored, panel stays open, focus on ✎).
		await page.evaluate(`(() => { const root = ${PANEL}; root.querySelector('.rf-card .rf-btn-icon:not(.rf-btn-del):not(.rf-btn-revert)')?.click(); })()`);
		await delay(200);
		await page.keyboard.type(' MUTATED');
		await page.keyboard.press('Escape');
		await delay(250);
		const inline = await page.evaluate(`(() => { const root = ${PANEL};
			const cel = root.querySelector('.rf-comment[contenteditable="true"]');
			const a = root.activeElement;
			return {
				panelOpen: root.host?.style.display !== 'none',
				stillEditable: !!cel,
				comment: window.__SCOPE_FEEDBACK_API__.annotations.find(x => x.id === 'r20a')?.comment,
				activeText: (a?.textContent || '').trim(),
			}; })()`);
		check('Escape in an inline edit cancels it and keeps the panel open',
			inline.panelOpen && !inline.stillEditable && inline.comment === 'alpha' && inline.activeText === '✎', JSON.stringify(inline));

		// Header count stays the total under a filter.
		await page.evaluate(`(() => { const root = ${PANEL};
			const b = [...root.querySelectorAll('.rf-panel-toolbar button')].find(x => /Filter/.test(x.textContent));
			b.click(); b.click(); })()`);
		await delay(200);
		const hdr = await page.evaluate(`(() => { const root = ${PANEL}; return root.querySelector('.rf-panel-header span')?.textContent; })()`);
		check('header count stays at the total (3) while filtered to 1', hdr === '3', hdr);
		await page.evaluate(`(() => { const root = ${PANEL};
			const b = [...root.querySelectorAll('.rf-panel-toolbar button')].find(x => /Filter/.test(x.textContent));
			for (let i = 0; i < 5 && !b.textContent.includes('All'); i++) b.click(); })()`);
		await delay(200);

		// Panel Tab containment: Send is the last stop and wraps to the first.
		await page.evaluate(`(() => { const root = ${PANEL};
			[...root.querySelectorAll('.rf-panel-footer button')].find(b => b.textContent === 'Send').focus(); })()`);
		await page.keyboard.press('Tab');
		await delay(120);
		pa = await panelActive();
		check('Tab from Send wraps to the first panel control instead of the page', pa && pa.text === '?', JSON.stringify(pa));

		// Sort toggle resets list scroll instead of jumping under a kept offset.
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());
		const many = [];
		for (let i = 0; i < 14; i++) many.push({ id: 'm' + i, ts: Date.now() + i, selector: '#c1', tag: 'div', text: 'Card ' + i, category: 'general', url: 'https://elsewhere.test/p', comment: 'note ' + i });
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await seed(many);
		await delay(300);
		const sortBox = await page.evaluate(`(() => { const root = ${PANEL};
			root.querySelector('.rf-panel-list').scrollTop = 320;
			const b = [...root.querySelectorAll('.rf-panel-toolbar button')].find(x => /first/.test(x.textContent));
			const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
		await page.mouse.click(sortBox.x, sortBox.y);
		await delay(250);
		const scrollAfter = await page.evaluate(`(() => { const root = ${PANEL}; return Math.round(root.querySelector('.rf-panel-list').scrollTop); })()`);
		check('sort toggle starts the list at the top instead of jumping under a kept offset', scrollAfter === 0, String(scrollAfter));
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());

		return finish();
	});
};

async function popEvalFocusTa(page) {
	await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-popover-ta')?.focus(); })()`);
}
