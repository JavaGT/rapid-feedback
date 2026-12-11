// Crux round-A fix (2026-12-11): a quota-failed popover Submit shows exactly
// one composed error toast (cause + next step), not two stacked messages.
// Generic save-failure toasts on other paths (delete etc.) are unchanged.
const { POP, createReporter, withPage, waitForPopover } = require('./common');

const delay = (ms) => new Promise(r => setTimeout(r, ms));
const TOASTS = `[...document.querySelectorAll('[data-rf-toast]')].map(h => h.shadowRoot?.textContent?.trim())`;

module.exports = async function run27() {
	const { check, finish } = createReporter();
	return withPage(async (page, chordClick) => {
		await page.evaluate(() => {
			window.__origSetItem27 = Storage.prototype.setItem;
			Storage.prototype.setItem = function (k, v) {
				if (k === 'scope_feedback_annotations') throw new DOMException('quota', 'QuotaExceededError');
				return window.__origSetItem27.call(this, k, v);
			};
		});
		await page.keyboard.down('Alt');
		await page.keyboard.down('Meta');
		await chordClick('#c1');
		await page.keyboard.up('Meta');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-popover-ta').value = 'quota draft'; })()`);
		const before = await page.evaluate(TOASTS);
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-btn-primary').click(); })()`);
		await delay(400);
		const after = await page.evaluate(TOASTS);
		const added = after.slice(before.length);
		const stillOpen = await page.evaluate(`!!(${POP})`);
		check('quota-failed Submit shows exactly one composed toast and keeps the draft',
			stillOpen && added.length === 1 && /Not saved.*storage full/.test(added[0]) && !/Could not save/.test(added[0]),
			JSON.stringify({ before, after, stillOpen }));
		await page.evaluate(() => { Storage.prototype.setItem = window.__origSetItem27; });
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-btn-primary').click(); })()`);
		await delay(300);
		const done = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations.length);
		check('retry after storage recovers saves exactly once', done === 1, String(done));
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());
		return finish();
	});
};
