// #81 item 2: session draft recovery — a dirty popover draft mirrors to
// sessionStorage (debounced + pagehide flush), survives reload behind the
// FAB Recover-draft state (never auto-opened), and clears on Submit/Cut/
// Cancel. Restored tweaks are form state only: never replayed onto the page.
const fs = require('fs');
const path = require('path');
const { POP, createReporter, withPage, waitFor, waitForPopover, waitForPopoverGone } = require('./common');
const SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'rapid-feedback.user.js'), 'utf8');
const DRAFT_KEY = 'scope_feedback_draft';
const HOSTS = `[...document.body.children, ...document.documentElement.children]`;
const PANEL = `${HOSTS}.find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;
const FAB = `(() => { for (const h of ${HOSTS}) { const b = h.shadowRoot?.querySelector('.rf-fab'); if (b) return b; } return null; })()`;
const LIVE = `(() => { const h = ${HOSTS}.find(h => h.hasAttribute?.('data-rf-live') && h.shadowRoot);
  return h?.shadowRoot?.querySelector('[aria-live]')?.textContent || ''; })()`;
const TOASTS = `(() => ${HOSTS}.filter(h => h.hasAttribute?.('data-rf-toast') && h.shadowRoot)
  .map(h => h.shadowRoot.textContent.trim()))()`;
const delay = (ms) => new Promise(r => setTimeout(r, ms));

module.exports = async function run42() {
	const { check, finish } = createReporter();
	return withPage(async (page) => {
		const reloadPage = async () => {
			await page.reload();
			await page.evaluate(() => { window.__RF_TEST_MODE__ = true; });
			await page.evaluate(SCRIPT);
		};
		const openPopover = async (sel) => {
			const b = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect();
				return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel);
			await page.keyboard.down('Alt'); await page.keyboard.down('Meta');
			await page.mouse.click(b.x, b.y);
			await page.keyboard.up('Meta'); await page.keyboard.up('Alt');
			await waitForPopover(page);
		};
		const typeComment = async (text) => {
			await page.evaluate(`(() => { const p = ${POP}; const ta = p.querySelector('.rf-popover-ta');
				ta.value = ${JSON.stringify(text)};
				ta.dispatchEvent(new Event('input', { bubbles: true })); })()`);
			await delay(450); // let the 300ms debounce land
		};
		const fabLabel = () => page.evaluate(`(() => { const b = ${FAB}; return b?.getAttribute('aria-label') || ''; })()`);
		const draftKey = () => page.evaluate((k) => sessionStorage.getItem(k), DRAFT_KEY);
		const cancelPopover = () => page.evaluate(`(() => { const p = ${POP};
			[...p.querySelectorAll('.rf-btn')].find(b => b.textContent === 'Cancel')?.click(); })()`);

		// --- Dirty draft survives reload behind FAB state, never auto-opens ---
		await openPopover('#c1');
		await typeComment('recover me please');
		check('dirty draft is mirrored to sessionStorage', (await draftKey())?.includes('recover me please'), '');
		await reloadPage();
		check('reload does not auto-open the recovered popover', !(await page.evaluate(`!!(${POP})`)), '');
		const fabAfterReload = await page.evaluate(`(() => { const b = ${FAB};
			return { label: b?.getAttribute('aria-label'), on: b?.classList.contains('rf-fab-on') }; })()`);
		check('FAB shows revealed Recover-draft state after reload',
			fabAfterReload.label === 'Recover draft' && fabAfterReload.on === true, JSON.stringify(fabAfterReload));
		await page.evaluate(`(() => { ${FAB}?.click(); })()`);
		await waitForPopover(page);
		const restoredComment = await page.evaluate(`(() => ${POP}.querySelector('.rf-popover-ta').value)()`);
		check('FAB click restores the draft comment', restoredComment === 'recover me please', restoredComment);
		check('restore is announced', (await page.evaluate(LIVE)).includes('Recovered unsaved draft'), await page.evaluate(LIVE));
		await page.evaluate(`(() => { ${POP}.querySelector('.rf-btn-primary').click(); })()`);
		await waitForPopoverGone(page);
		const saved1 = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations.at(-1));
		check('restored draft submits as a normal annotation', saved1?.comment === 'recover me please', saved1?.comment);
		check('submit clears the stored draft', (await draftKey()) === null, '');

		// --- Cancel discards the stored draft ---
		await openPopover('#c2');
		await typeComment('discard me');
		await cancelPopover(); await waitForPopoverGone(page);
		check('cancel clears the stored draft', (await draftKey()) === null, '');
		await reloadPage();
		check('no Recover-draft fabrication after a cancelled draft', (await fabLabel()) === 'Open feedback panel', await fabLabel());

		// --- Pristine popover leaves nothing to recover ---
		await openPopover('#c1');
		await reloadPage();
		check('pristine popover stores no draft', (await draftKey()) === null, '');
		check('pristine reload shows no Recover-draft state', (await fabLabel()) !== 'Recover draft', await fabLabel());

		// --- Restored tweaks are form state only: recorded, not replayed ---
		await openPopover('#c1');
		await typeComment('style draft');
		await page.evaluate(`(() => { const p = ${POP}; p.querySelectorAll('.rf-tab-btn')[1].click(); })()`);
		await page.evaluate(`(() => { const p = ${POP};
			const t = [...p.querySelectorAll('.rf-styles-grid input')].find(i => i.type === 'text');
			t.value = '12px'; t.dispatchEvent(new Event('input', { bubbles: true })); })()`);
		await delay(450);
		await reloadPage();
		await page.evaluate(`(() => { ${FAB}?.click(); })()`);
		await waitForPopover(page);
		const inlinePad = await page.evaluate(() => document.querySelector('#c1')?.style.padding || '');
		check('recovered style tweak is NOT replayed onto the page', inlinePad === '', JSON.stringify(inlinePad));
		await page.evaluate(`(() => { ${POP}.querySelector('.rf-btn-primary').click(); })()`);
		await waitForPopoverGone(page);
		const savedStyle = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations.at(-1));
		check('recovered tweak still records on submit', savedStyle?.adjustedStyles?.padding === '12px', JSON.stringify(savedStyle?.adjustedStyles));

		// --- Orphan draft (primary gone): toast + panel discard path ---
		await openPopover('#c1');
		await typeComment('orphan draft');
		await reloadPage();
		await page.evaluate(() => { document.querySelector('#c1')?.remove(); });
		await page.evaluate(`(() => { ${FAB}?.click(); })()`);
		await waitFor(page, TOASTS + ".some(t => /no longer on this page/.test(t))", { description: 'orphan draft toast' });
		await waitFor(page, `!!(${PANEL}?.querySelector('[aria-label="Discard recovered draft"]'))`, { description: 'panel discard button' });
		await page.evaluate(`(() => { ${PANEL}.querySelector('[aria-label="Discard recovered draft"]').click(); })()`);
		check('panel discard clears the stored draft', (await draftKey()) === null, '');
		await page.evaluate(`(() => { ${PANEL}.querySelector('[aria-label="Close feedback panel"]')?.click(); })()`);
		check('FAB returns to Open state after discard', (await fabLabel()) === 'Open feedback panel', await fabLabel());

		// --- Corrupt stored draft is discarded, never crashes boot ---
		await page.evaluate((k) => sessionStorage.setItem(k, '{broken json'), DRAFT_KEY);
		await reloadPage();
		check('corrupt draft is removed and boot stays clean',
			(await draftKey()) === null && (await fabLabel()) === 'Open feedback panel', '');

		return finish();
	});
};

if (require.main === module) module.exports().then(ok => process.exit(ok ? 0 : 1)).catch(e => { console.error(e); process.exit(2); });
