// #81 item 5: pick/state aria-live announcements — transitions focus movement
// does not speak are announced in one persistent polite live region.
const { POP, createReporter, withPage, waitFor, waitForPopover, waitForPopoverGone } = require('./common');
const KEY = 'scope_feedback_annotations';
const HOSTS = `[...document.body.children, ...document.documentElement.children]`;
const PANEL = `${HOSTS}.find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;
const LIVE = `(() => { const h = ${HOSTS}.find(h => h.hasAttribute?.('data-rf-live') && h.shadowRoot);
  return h?.shadowRoot?.querySelector('[aria-live]')?.textContent || ''; })()`;
const liveIs = (substr) => `(${LIVE}).includes(${JSON.stringify(substr)})`;

module.exports = async function run41() {
	const { check, finish } = createReporter();
	return withPage(async (page) => {
		const chordDown = async () => { await page.keyboard.down('Alt'); await page.keyboard.down('Meta'); };
		const chordUp = async () => { await page.keyboard.up('Meta'); await page.keyboard.up('Alt'); };
		const clickSel = async (sel) => {
			const b = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect();
				return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel);
			await page.mouse.click(b.x, b.y);
		};
		const cancelPopover = () => page.evaluate(`(() => { const p = ${POP};
			[...p.querySelectorAll('.rf-btn')].find(b => b.textContent === 'Cancel')?.click(); })()`);
		const liveText = () => page.evaluate(LIVE);

		// --- Fresh chord open announces the target ---
		await chordDown(); await clickSel('#c1'); await chordUp();
		await waitForPopover(page);
		await waitFor(page, liveIs('Annotating'), { description: 'annotating announcement' });
		const t1 = await liveText();
		check('fresh popover announces its target', t1.includes('#c1'), t1);

		// --- Zoom retargeting announces the new target ---
		await page.evaluate(`(() => { const p = ${POP};
			p.querySelector('[aria-label="Parent"]').click(); })()`);
		await waitFor(page, liveIs('Now targeting'), { description: 'zoom announcement' });
		const t2 = await liveText();
		check('zoom announces the new target', t2.includes('#row'), t2);
		await cancelPopover(); await waitForPopoverGone(page);

		// --- Member removal announces the remaining count ---
		await chordDown(); await clickSel('#c1'); await clickSel('#c2'); await chordUp();
		await waitForPopover(page);
		await page.evaluate(`(() => { const p = ${POP};
			const rows = [...p.querySelectorAll('.rf-sel-row')];
			[...rows[1].querySelectorAll('.rf-sel-act')].find(b => b.textContent === '×').click(); })()`);
		await waitFor(page, liveIs('Element removed'), { description: 'member-removed announcement' });
		const t3 = await liveText();
		check('member removal announces the remaining selection count',
			t3.includes('1 element selected'), t3);

		// --- Pick cancel (member add) announces, draft survives ---
		await page.evaluate(`(() => { const p = ${POP};
			[...p.querySelectorAll('button')].find(b => b.textContent.includes('Add element'))?.click(); })()`);
		await page.keyboard.press('Escape');
		await waitFor(page, liveIs('Picking cancelled'), { description: 'pick-cancel announcement' });
		check('member pick cancel announces and restores the editor', await page.evaluate(`!!(${POP})`), '');

		// --- Destination pick cancel announces distinctly ---
		await page.evaluate(`(() => { const p = ${POP};
			[...p.querySelectorAll('button')].find(b => b.textContent.includes('Pick destination'))?.click(); })()`);
		await page.keyboard.press('Escape');
		await waitFor(page, liveIs('Destination picking cancelled'), { description: 'destination-cancel announcement' });
		check('destination pick cancel announces', (await liveText()).includes('Destination picking cancelled'), await liveText());
		await cancelPopover(); await waitForPopoverGone(page);

		// --- Missing members on reopen announce the found count ---
		await page.evaluate((k) => {
			localStorage.setItem(k, JSON.stringify({ schemaVersion: 1, deleted: [], annotations: [{
				id: 'r1', ts: 100, selector: '#c1', tag: 'div', text: 'First card',
				url: location.href, comment: 'reopen probe',
				targets: [{ selector: '.gone-row', tag: 'div', text: 'Second card' }],
			}] }));
			window.dispatchEvent(new StorageEvent('storage', { key: k }));
		}, KEY);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await page.evaluate(`(() => { const p = ${PANEL};
			p.querySelector('[aria-label="Edit annotation"]').click(); })()`);
		await waitForPopover(page);
		await waitFor(page, liveIs('still found'), { description: 'missing-on-reopen announcement' });
		const t4 = await liveText();
		check('reopen with a missing member announces the found count', t4.includes('1 of 2'), t4);
		await cancelPopover(); await waitForPopoverGone(page);

		// --- Live region survives host removal (recreated or reseated) ---
		await page.evaluate(() => {
			const h = [...document.body.children, ...document.documentElement.children]
				.find(h => h.hasAttribute?.('data-rf-live'));
			h?.remove();
		});
		await chordDown(); await clickSel('#c3'); await chordUp();
		await waitForPopover(page);
		await waitFor(page, liveIs('Annotating'), { description: 'announcement after host removal' });
		const t5 = await liveText();
		check('announcements still land after the live host is removed', t5.includes('#c3'), t5);
		await cancelPopover();

		return finish();
	});
};

if (require.main === module) module.exports().then(ok => process.exit(ok ? 0 : 1)).catch(e => { console.error(e); process.exit(2); });
