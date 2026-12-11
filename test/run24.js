// SubQ backfill fixes (2026-12-11): panel footer chips wrap at phone widths,
// a lost popover revived by chord re-seats its header on a surviving element
// (and shows honest none-found state while lost), the help toast no longer
// repeats "click", and clicking the pick banner cancels the pick instead of
// picking whatever sits underneath it. (The quota double-toast SubQ noted is
// collapsed to one composed message in the Crux round-A fix; see run27.)
const { POP, createReporter, withPage, waitForPopover, waitForPopoverGone, waitFor } = require('./common');

const delay = (ms) => new Promise(r => setTimeout(r, ms));
const PANEL = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;
const TOASTS = `[...document.querySelectorAll('[data-rf-toast]')].map(h => h.shadowRoot?.textContent?.trim())`;

module.exports = async function run24() {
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

		// --- 1: footer chips wrap instead of overflowing a 320px panel ---
		await page.setViewport({ width: 320, height: 480 });
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(300);
		const chips = await page.evaluate(`(() => { const root = ${PANEL};
			const bar = root.querySelector('.rf-panel-footer > div');
			const q = [...bar.querySelectorAll('.rf-cat-btn')].find(b => b.textContent === 'Question');
			const r = q.getBoundingClientRect();
			return { barScrollW: bar.scrollWidth, barClientW: bar.clientWidth, qRight: Math.round(r.right), iw: innerWidth }; })()`);
		check('panel footer chips wrap within a 320px viewport',
			chips.qRight <= chips.iw && chips.barScrollW <= chips.barClientW + 1, JSON.stringify(chips));
		await page.setViewport({ width: 1200, height: 800 });
		await delay(200);

		// --- 2: help toast copy ---
		await page.evaluate(`(() => { const root = ${PANEL};
			root.querySelector('[aria-label="Show feedback gestures"]')?.click(); })()`);
		await delay(250);
		const toasts = await page.evaluate(TOASTS);
		check('help toast does not repeat the word click',
			toasts.some(t => /long-press/.test(t || '')) && !toasts.some(t => /click \\+ click/.test(t || '')), JSON.stringify(toasts));

		// --- 3: banner click cancels the pick, draft restored ---
		await annot('#c1');
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-popover-ta').value = 'keep me'; p.querySelector('.rf-dest-btn').click(); })()`);
		await delay(250);
		const bannerBox = await page.evaluate(() => {
			for (const h of [...document.body.children, ...document.documentElement.children]) {
				const b = h.shadowRoot?.querySelector('.rf-banner');
				if (b) { const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }
			}
			return null;
		});
		check('pick banner is present', !!bannerBox, '');
		await page.mouse.click(bannerBox.x, bannerBox.y);
		await delay(300);
		const afterBanner = await page.evaluate(`(() => { const p = ${POP};
			return p ? { comment: p.querySelector('.rf-popover-ta').value, destBtn: p.querySelector('.rf-dest-btn').textContent } : null; })()`);
		check('clicking the banner cancels the pick and restores the draft untouched',
			afterBanner && afterBanner.comment === 'keep me' && afterBanner.destBtn === 'Pick destination', JSON.stringify(afterBanner));
		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);

		// --- 4: lost state honesty + chord revival re-seats the header ---
		await annot('#c1');
		await page.evaluate(() => document.getElementById('c1').remove());
		await delay(350);
		const lost = await page.evaluate(`(() => { const p = ${POP};
			const similar = [...p.querySelectorAll('.rf-btn-sm')].find(b => b.textContent.includes('Select similar'));
			return {
				lostClass: p.classList.contains('rf-lost'),
				count: p.querySelector('.rf-sel-head span').textContent,
				hint: p.querySelector('.rf-primary-hint').style.display,
				similarDisabled: similar.disabled,
			}; })()`);
		check('lost state shows none-found count, no hint, Select similar disabled',
			lost.lostClass && /none found/.test(lost.count) && lost.hint === 'none' && lost.similarDisabled, JSON.stringify(lost));
		await page.keyboard.down('Alt');
		await page.keyboard.down('Meta');
		await chordClick('#c2');
		await page.keyboard.up('Meta');
		await page.keyboard.up('Alt');
		await delay(350);
		const revived = await page.evaluate(`(() => { const p = ${POP};
			if (!p) return null;
			const similar = [...p.querySelectorAll('.rf-btn-sm')].find(b => b.textContent.includes('Select similar'));
			return {
				lostClass: p.classList.contains('rf-lost'),
				title: p.querySelector('.rf-title').textContent,
				similarDisabled: similar.disabled,
			}; })()`);
		check('chord revival describes the surviving element, not the dead one',
			revived && !revived.lostClass && /Second/.test(revived.title) && revived.similarDisabled === false, JSON.stringify(revived));
		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);

		return finish();
	});
};
