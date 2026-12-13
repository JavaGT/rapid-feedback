// Crux round-B fix (2026-12-11): closing a chord-opened popover that has no
// focusable predecessor (chord click on a non-focusable element) lands focus
// on the FAB instead of dropping it on <body> — mirroring closePanel. A real
// predecessor still wins over the FAB fallback.
const { POP, createReporter, withPage, waitForPopover, waitForPopoverGone } = require('./common');

const delay = (ms) => new Promise(r => setTimeout(r, ms));
const FABROOT = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-fab'))?.shadowRoot`;

module.exports = async function run30() {
	const { check, finish } = createReporter();
	return withPage(async (page, chordClick) => {
		const annot = async (sel) => {
			await page.keyboard.down('Alt');
			await page.keyboard.down('Meta');
			await chordClick(sel);
			await page.keyboard.up('Meta');
			await page.keyboard.up('Alt');
			await waitForPopover(page);
		};
		const fabFocused = () => page.evaluate(`(() => { const root = ${FABROOT};
			const b = root?.querySelector('.rf-fab');
			return !!b && root.activeElement === b && b.classList.contains('rf-fab-on'); })()`);

		// 1: pristine Escape after a chord click on a plain div.
		await annot('#c3');
		await page.keyboard.press('Escape');
		await waitForPopoverGone(page);
		await delay(200);
		check('pristine Escape after chord-open lands focus on the FAB', await fabFocused(), '');

		// 2: successful keyboard submit, same no-predecessor shape.
		await annot('#c1');
		await page.keyboard.type('fab landing');
		await page.keyboard.down('Control');
		await page.keyboard.press('Enter');
		await page.keyboard.up('Control');
		await waitForPopoverGone(page);
		await delay(200);
		check('Ctrl+Enter submit with no predecessor lands focus on the FAB', await fabFocused(), '');

		// 3: Cancel button, same shape.
		await annot('#c2');
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-actions .rf-btn').click(); })()`);
		await waitForPopoverGone(page);
		await delay(200);
		check('Cancel with no predecessor lands focus on the FAB', await fabFocused(), '');

		// 4: a real predecessor still wins over the FAB fallback.
		await page.evaluate(() => {
			const b = document.createElement('button');
			b.id = 'kb30';
			b.textContent = 'predecessor';
			document.body.appendChild(b);
			b.focus();
		});
		await page.keyboard.down('Alt');
		await page.keyboard.down('Shift');
		await page.keyboard.press('KeyE');
		await page.keyboard.up('Shift');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		await page.keyboard.press('Escape');
		await waitForPopoverGone(page);
		await delay(200);
		const restored = await page.evaluate(() => document.activeElement?.id || null);
		check('keyboard-opened popover still restores the page element, not the FAB', restored === 'kb30', String(restored));
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());

		return finish();
	});
};
