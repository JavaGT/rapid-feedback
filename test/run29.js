// Seaglass round-B fixes (2026-12-11): a quota-failed inline save restores
// the displayed comment to the saved text, and external removal of the
// target does not make a pristine popover demand two Escapes (user-made
// membership edits still do).
const { POP, createReporter, withPage, waitForPopover, waitForPopoverGone } = require('./common');

const KEY = 'scope_feedback_annotations';
const delay = (ms) => new Promise(r => setTimeout(r, ms));
const PANEL = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;
const TOASTS = `[...document.querySelectorAll('[data-rf-toast]')].map(h => h.shadowRoot?.textContent?.trim())`;

module.exports = async function run29() {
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

		// --- 1: quota-failed inline save shows the saved text again ---
		await page.evaluate((key) => {
			localStorage.setItem(key, JSON.stringify({ annotations: [{ id: 'sgb1', ts: Date.now(), selector: '#c1', tag: 'div', text: 'One', category: 'general', url: 'https://elsewhere.test/p', comment: 'baseline' }], deleted: [] }));
			window.dispatchEvent(new StorageEvent('storage', { key }));
		}, KEY);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(250);
		await page.evaluate(`(() => { const root = ${PANEL};
			root.querySelector('.rf-card .rf-btn-icon:not(.rf-btn-del):not(.rf-btn-revert)')?.click();
			const cel = root.querySelector('.rf-comment[contenteditable="true"]');
			cel.textContent = 'changed'; cel.focus(); })()`);
		await page.evaluate(() => {
			window.__origSetItem29 = Storage.prototype.setItem;
			Storage.prototype.setItem = function (k, v) {
				if (k === 'scope_feedback_annotations') throw new DOMException('quota', 'QuotaExceededError');
				return window.__origSetItem29.call(this, k, v);
			};
		});
		await page.keyboard.down('Control');
		await page.keyboard.press('Enter');
		await page.keyboard.up('Control');
		await delay(300);
		const inlineSt = await page.evaluate(`(() => { const root = ${PANEL};
			const a = root?.activeElement;
			return {
				rendered: root?.querySelector('.rf-comment')?.textContent,
				saved: window.__SCOPE_FEEDBACK_API__.annotations.find(x => x.id === 'sgb1')?.comment,
				activeText: (a?.textContent || '').trim(),
				toasts: ${TOASTS},
			}; })()`);
		check('quota-failed inline save restores the displayed text and keeps focus on Edit',
			inlineSt.rendered === 'baseline' && inlineSt.saved === 'baseline' && inlineSt.activeText === '✎' && inlineSt.toasts.some(t => /Could not save/.test(t || '')),
			JSON.stringify(inlineSt));
		await page.evaluate(() => { Storage.prototype.setItem = window.__origSetItem29; });
		await page.evaluate(`(() => { const root = ${PANEL}; root?.querySelector('[aria-label="Close feedback panel"]')?.click(); })()`);
		await delay(200);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());

		// --- 2: user membership removal still gets two-stage Escape ---
		await page.keyboard.down('Alt');
		await page.keyboard.down('Meta');
		await chordClick('#c1');
		await chordClick('#c2');
		await page.keyboard.up('Meta');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		await page.evaluate(`(() => { const p = ${POP};
			const rows = [...p.querySelectorAll('.rf-sel-row')];
			[...rows[1].querySelectorAll('.rf-sel-act')].find(b => b.textContent === '×')?.click(); })()`);
		await delay(200);
		await page.keyboard.press('Escape');
		await delay(200);
		const afterFirst = await page.evaluate(`!!(${POP})`);
		check('user-removed member still protects the draft on first Escape', afterFirst, '');
		await page.keyboard.press('Escape');
		await waitForPopoverGone(page);
		check('second Escape closes after a user membership edit', true, '');

		// --- 3: pristine target removed externally closes on first Escape ---
		await annot('#c1');
		await page.evaluate(() => document.getElementById('c1').remove());
		await delay(350);
		const lostNow = await page.evaluate(`(() => { const p = ${POP}; return !!p && p.classList.contains('rf-lost'); })()`);
		await page.keyboard.press('Escape');
		await delay(250);
		const gone = await page.evaluate(`!(${POP})`);
		check('pristine lost popover closes on the first Escape', lostNow && gone, JSON.stringify({ lostNow, gone }));

		return finish();
	});
};
