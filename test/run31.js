// Terra-approved data-integrity fixes (items 1-3): stored-row validation on
// load and reconcile, export-time credential stripping (incl. fragment/
// userinfo/route), markdown first-line+bidi sanitisation, flush-by-stable-id,
// Cut All version guard, and popover Cut continuation identity.
const { POP, createReporter, withPage, waitForPopover, waitForPopoverGone } = require('./common');

const KEY = 'scope_feedback_annotations';
const delay = (ms) => new Promise(r => setTimeout(r, ms));
const PANEL = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;

module.exports = async function run31() {
	const { check, finish } = createReporter();
	return withPage(async (page, chordClick) => {
		const seedRaw = (obj) => page.evaluate((raw, key) => {
			localStorage.setItem(key, raw);
			window.dispatchEvent(new StorageEvent('storage', { key }));
		}, typeof obj === 'string' ? obj : JSON.stringify(obj), KEY);
		const clearAll = async () => { await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear()); await delay(150); };

		// --- 1: malformed rows are sanitised/skipped, exports don't throw ---
		await seedRaw(JSON.stringify({
			annotations: [
				{ id: 'ok1', ts: 10, selector: '#c1', tag: 'div', text: 'Good row', url: 'https://example.test/p', comment: 'fine', category: 'general' },
				{ id: 'bad1', ts: 11, selector: '#c2', tag: 'div', text: 12345, targets: 'not-an-array', url: 'https://example.test/q', comment: 'targets broke', adjustedStyles: [1, 2] },
				'just a string',
				null,
				{ id: 'bad2', ts: 12, selector: '#c3', tag: 'div', text: 'dest bad', url: 'https://example.test/r', comment: 'x', destination: 'nope' },
			],
			deleted: [],
		}));
		await delay(300);
		const exportState = await page.evaluate(() => {
			const api = window.__SCOPE_FEEDBACK_API__;
			let md = null, json = null, err = null;
			try { md = api.markdown(); json = api.json(); } catch (e) { err = e.message; }
			return { count: api.annotations.length, err, mdHasGood: !!md && md.includes('fine'), jsonOk: !!json && Array.isArray(json.items) };
		});
		check('malformed stored rows sanitised/skipped; panel data and exports survive',
			exportState.err === null && exportState.count === 3 && exportState.mdHasGood && exportState.jsonOk, JSON.stringify(exportState));
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(300);
		const cards = await page.evaluate(`(() => { const root = ${PANEL}; return root?.querySelectorAll('.rf-card').length; })()`);
		check('panel renders cards for sanitised rows', cards === 3, String(cards));
		await clearAll();

		// --- 2: credential stripping at export (fragment/userinfo/route/nested) ---
		await seedRaw({
			annotations: [{
				id: 'cred1', ts: 20, selector: '#c1', tag: 'div', text: 'cred row',
				url: 'https://user:pass@example.test/p?token=abc123&tab=1&jwt=xyz#fragtoken=zzz',
				comment: '# forged heading\nsecond line', category: 'general',
				destination: { selector: '#c2', text: '## forged dest\nbidi \u202Eevil', tag: 'div' },
				targets: [{ selector: '#c3', tag: 'div', text: 'member \u202Ebad' }],
			}],
			deleted: [],
		});
		await delay(250);
		const cred = await page.evaluate(() => {
			const api = window.__SCOPE_FEEDBACK_API__;
			return { md: api.markdown(), json: api.json() };
		});
		const md = cred.md || '';
		const allJson = JSON.stringify(cred.json || {});
		check('exports strip token/userinfo/fragment credentials and keep benign params',
			!/abc123|xyz=|user:pass|fragtoken/.test(md) && !/abc123|user:pass/.test(allJson) && md.includes('tab=1') && cred.json?.session?.route?.includes('tab=1') && !cred.json?.session?.route?.includes('token'),
			JSON.stringify({ route: cred.json?.session?.route, mdHead: md.split('\n').slice(0, 4) }));
		check('markdown cannot be forged by comment/destination/member text',
			!/^## forged/m.test(md) && !md.includes('\u202E'), '');
		await clearAll();

		// --- 3: inline flush resolves by stable id after a cross-tab delete ---
		await seedRaw({
			annotations: [
				{ id: 'fa', ts: 30, selector: '#c1', tag: 'div', text: 'A', url: 'https://elsewhere.test/p', comment: 'alpha', category: 'general' },
				{ id: 'fb', ts: 31, selector: '#c2', tag: 'div', text: 'B', url: 'https://elsewhere.test/p', comment: 'bravo', category: 'general' },
			],
			deleted: [],
		});
		await delay(250);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(250);
		// Start inline edit on fb's card (second card), change its text.
		await page.evaluate(`(() => { const root = ${PANEL};
			const card = [...root.querySelectorAll('.rf-card')].find(c => c.dataset.id === 'fb');
			card?.querySelector('.rf-btn-icon:not(.rf-btn-del):not(.rf-btn-revert)')?.click();
			const cel = card?.querySelector('.rf-comment[contenteditable="true"]');
			if (cel) cel.textContent = 'bravo-edited'; })()`);
		await delay(150);
		// Cross-tab delete of fa arrives as a storage event: reconcile + flush.
		await seedRaw({
			annotations: [
				{ id: 'fb', ts: 32, selector: '#c2', tag: 'div', text: 'B', url: 'https://elsewhere.test/p', comment: 'bravo', category: 'general' },
			],
			deleted: ['fa'],
		});
		await delay(400);
		const flushed = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations.map(a => ({ id: a.id, comment: a.comment })));
		check('flush-by-id writes the in-flight edit to its own record after a cross-tab delete',
			flushed.length === 1 && flushed[0].id === 'fb' && flushed[0].comment === 'bravo-edited', JSON.stringify(flushed));
		await clearAll();

		// --- 4: Cut All version guard — edited-during-await survives ---
		await seedRaw({
			annotations: [
				{ id: 'ca', ts: 40, selector: '#c1', tag: 'div', text: 'A', url: 'https://elsewhere.test/p', comment: 'keep exported shape', category: 'general' },
				{ id: 'cb', ts: 41, selector: '#c2', tag: 'div', text: 'B', url: 'https://elsewhere.test/p', comment: 'edited during copy', category: 'general' },
			],
			deleted: [],
		});
		await delay(250);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(250);
		await page.evaluate(() => {
			window.__resolveCopy = null;
			navigator.clipboard.writeText = () => new Promise(res => { window.__resolveCopy = res; });
		});
		await page.evaluate(`(() => { const root = ${PANEL};
			const b = [...root.querySelectorAll('.rf-panel-toolbar button')].find(x => x.textContent.includes('Cut All'));
			b?.click(); b?.click(); })()`);
		await delay(200);
		// Edit cb while the copy promise is pending (ts bump = newer version).
		await page.evaluate(() => {
			const row = window.__SCOPE_FEEDBACK_API__.annotations.find(a => a.id === 'cb');
			row.comment = 'edited during copy v2';
			row.ts = 99999;
		});
		await page.evaluate(() => window.__resolveCopy && window.__resolveCopy());
		await delay(400);
		const afterCut = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations.map(a => a.id));
		check('Cut All deletes only the unchanged exported records; edited one survives',
			afterCut.length === 1 && afterCut[0] === 'cb', JSON.stringify(afterCut));
		await page.evaluate(() => { delete navigator.clipboard.writeText; });
		await clearAll();

		// --- 5: popover Cut continuation must not hide a newer popover ---
		await page.evaluate(() => {
			window.__resolveCopy2 = null;
			navigator.clipboard.writeText = () => new Promise(res => { window.__resolveCopy2 = res; });
		});
		await page.keyboard.down('Alt');
		await page.keyboard.down('Meta');
		await chordClick('#c1');
		await page.keyboard.up('Meta');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		await page.evaluate(`(() => { const p = ${POP};
			p.querySelector('.rf-popover-ta').value = 'cut me later';
			[...p.querySelectorAll('.rf-actions .rf-btn')].find(b => b.textContent === 'Cut')?.click(); })()`);
		await delay(200);
		// Close the first popover and open a different one before the copy resolves.
		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);
		await page.keyboard.down('Alt');
		await page.keyboard.down('Meta');
		await chordClick('#c2');
		await page.keyboard.up('Meta');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		await page.evaluate(() => window.__resolveCopy2 && window.__resolveCopy2());
		await delay(350);
		const newStillOpen = await page.evaluate(`!!(${POP})`);
		check('late Cut success does not hide the replacement popover', newStillOpen, '');
		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);
		await page.evaluate(() => { delete navigator.clipboard.writeText; });
		await clearAll();

		return finish();
	});
};
