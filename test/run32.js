// Terra-approved focus/deletion fixes (items 4+8): authored :focus-visible
// rings in both roots (panel previously had none), the shared armed style
// now ships to the panel, per-card delete is a two-tap arm (like Clear/Cut
// All) instead of one instant tap, and Clear on an empty panel says so.
const { POP, createReporter, withPage, waitForPopover } = require('./common');

const KEY = 'scope_feedback_annotations';
const delay = (ms) => new Promise(r => setTimeout(r, ms));
const PANEL = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;
const TOASTS = `[...document.querySelectorAll('[data-rf-toast]')].map(h => h.shadowRoot?.textContent?.trim())`;

module.exports = async function run32() {
	const { check, finish } = createReporter();
	return withPage(async (page, chordClick) => {
		const outlineOf = (rootExpr, sel) => page.evaluate(`(() => { const root = ${rootExpr};
			const el = root?.querySelector('${sel}');
			if (!el) return null;
			const cs = getComputedStyle(el);
			return { style: cs.outlineStyle, width: cs.outlineWidth, focused: root.activeElement === el }; })()`);

		// --- Clear on empty panel gives feedback ---
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(250);
		const clearBox = await page.evaluate(`(() => { const root = ${PANEL};
			const b = [...root.querySelectorAll('.rf-panel-toolbar button')].find(x => x.textContent === 'Clear');
			const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
		await page.mouse.click(clearBox.x, clearBox.y);
		await delay(250);
		let toasts = await page.evaluate(TOASTS);
		check('Clear with nothing saved says so', toasts.some(t => /Nothing to clear/.test(t || '')), JSON.stringify(toasts));

		// --- Panel focus ring (keyboard Tab from Close lands on Copy) ---
		await page.evaluate(`(() => { const root = ${PANEL}; root.querySelector('[aria-label="Close feedback panel"]').focus(); })()`);
		await page.keyboard.press('Tab');
		await delay(150);
		let ring = await outlineOf(PANEL, '.rf-panel-toolbar .rf-btn');
		check('panel toolbar button shows an authored focus ring', ring && ring.focused && ring.style === 'solid' && ring.width === '2px', JSON.stringify(ring));

		// --- Popover chip ring (Tab from the comment box reaches the chips) ---
		await page.keyboard.down('Alt');
		await page.keyboard.down('Meta');
		await chordClick('#c1');
		await page.keyboard.up('Meta');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		await page.keyboard.press('Tab');
		await delay(150);
		const POPROOT = `(${POP}).getRootNode()`;
		ring = await page.evaluate(`(() => { const root = (${POP}).getRootNode();
			const el = root.querySelector('.rf-cat-btn.active');
			if (!el) return null;
			const cs = getComputedStyle(el);
			return { style: cs.outlineStyle, width: cs.outlineWidth, focused: root.activeElement === el }; })()`);
		check('popover category chip shows an authored focus ring', ring && ring.focused && ring.style === 'solid' && ring.width === '2px', JSON.stringify(ring));
		await page.keyboard.press('Escape');
		await delay(200);

		// --- Per-card delete: first tap arms (style paints), second deletes ---
		await page.evaluate((key) => {
			localStorage.setItem(key, JSON.stringify({ annotations: [
				{ id: 'd1', ts: Date.now(), selector: '#c1', tag: 'div', text: 'One', category: 'general', url: 'https://elsewhere.test/p', comment: 'first' },
				{ id: 'd2', ts: Date.now() + 1, selector: '#c2', tag: 'div', text: 'Two', category: 'general', url: 'https://elsewhere.test/p', comment: 'second' },
			], deleted: [] }));
			window.dispatchEvent(new StorageEvent('storage', { key }));
		}, KEY);
		await delay(300);
		await page.evaluate((key) => {
			const fresh = [...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'));
			if (!fresh) return;
		}, KEY);
		await page.evaluate(`(() => { const root = ${PANEL}; root.querySelector('.rf-card .rf-btn-del').focus(); })()`);
		await page.keyboard.press('Enter');
		await delay(200);
		const armed = await page.evaluate(`(() => { const root = ${PANEL};
			const b = root.querySelector('.rf-card .rf-btn-del');
			const cs = b ? getComputedStyle(b) : null;
			return { cards: root.querySelectorAll('.rf-card').length, armedClass: !!b?.classList.contains('rf-btn-armed'), bg: cs?.backgroundColor, title: b?.title }; })()`);
		check('first tap arms the delete (style paints in panel, card intact)',
			armed.cards === 2 && armed.armedClass && armed.bg === 'rgb(253, 236, 234)', JSON.stringify(armed));
		await page.keyboard.press('Enter');
		await delay(300);
		const after = await page.evaluate(`(() => { const root = ${PANEL};
			const a = root?.activeElement;
			return { cards: root?.querySelectorAll('.rf-card').length, focusedDel: !!a?.classList.contains('rf-btn-del') }; })()`);
		check('second tap deletes and focus lands on the successor delete button',
			after.cards === 1 && after.focusedDel, JSON.stringify(after));
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());

		return finish();
	});
};
