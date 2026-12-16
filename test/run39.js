// #81 Crux-review quick wins: export-only free-text secret scan with counts,
// unknown envelope/record field preservation, and the schemaVersion guard
// (newer-major data loads read-only/export-only and is never overwritten).
// Numbered run39: run38 is the mobile-touch lane's suite in the shared tree.
const fs = require('fs');
const path = require('path');
const { POP, createReporter, withPage, waitFor, waitForPopover, waitForPopoverGone } = require('./common');
const SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'rapid-feedback.user.js'), 'utf8');
const KEY = 'scope_feedback_annotations';
const HOSTS = `[...document.body.children, ...document.documentElement.children]`;
const TOASTS = `(() => ${HOSTS}.filter(h => h.hasAttribute?.('data-rf-toast') && h.shadowRoot)
  .map(h => h.shadowRoot.textContent.trim()))()`;

module.exports = async function run39() {
	const { check, finish } = createReporter();
	return withPage(async (page) => {
		const seed = (payload) => page.evaluate((p) => {
			localStorage.setItem('scope_feedback_annotations', JSON.stringify(p));
			window.dispatchEvent(new StorageEvent('storage', { key: 'scope_feedback_annotations' }));
		}, payload);
		const row = (id, ts, comment, extra = {}) => ({ id, ts, selector: '#c1', tag: 'div',
			text: 'First card', url: 'https://x.test/p', comment, ...extra });
		const JWT = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
		const GHP = 'ghp_A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6';
		const PEM = '-----BEGIN PRIVATE KEY-----\nMIIFAKEKEYBODY000000000000000000000000000\n-----END PRIVATE KEY-----';
		const clearAll = () => page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());

		// --- Export secret scan: MD and JSON redact, stored rows untouched ---
		await seed({ schemaVersion: 1, deleted: [], annotations: [
			row('s1', 100, 'leaked jwt ' + JWT + ' and token ' + GHP),
			row('s2', 200, 'key below\n' + PEM),
		] });
		const secrets = await page.evaluate((vals) => {
			const api = window.__SCOPE_FEEDBACK_API__;
			const raw = localStorage.getItem('scope_feedback_annotations');
			return {
				md: api.markdown(), json: api.json(),
				storedStillHasJwt: raw.includes(vals.jwt),
			};
		}, { jwt: JWT });
		check('markdown redacts jwt/github/pem token shapes',
			!secrets.md.includes(JWT) && !secrets.md.includes(GHP) && !secrets.md.includes('MIIFAKEKEYBODY')
			&& secrets.md.includes('[redacted:jwt]') && secrets.md.includes('[redacted:github-token]')
			&& secrets.md.includes('[redacted:private-key]'), '');
		check('markdown reports the redaction count',
			new RegExp('Redactions: [1-9]\\d* secret-like').test(secrets.md), '');
		const j0 = secrets.json.items[0] || {};
		const red = secrets.json.redactions || {};
		check('json redacts values and reports counts by type',
			!(j0.comment || '').includes(JWT) && !(j0.comment || '').includes(GHP)
			&& red.byType?.jwt >= 1 && red.byType?.['github-token'] >= 1 && red.byType?.['private-key'] >= 1
			&& red.secrets === Object.values(red.byType).reduce((n, c) => n + c, 0), JSON.stringify(red));
		check('secret scan is export-only: stored rows keep their originals', secrets.storedStillHasJwt, '');

		// --- Clean exports are byte-for-byte the old shape (no redaction noise) ---
		await clearAll();
		await seed({ schemaVersion: 1, deleted: [], annotations: [row('c1x', 100, 'perfectly clean note')] });
		const clean = await page.evaluate(() => {
			const api = window.__SCOPE_FEEDBACK_API__;
			return { md: api.markdown(), json: api.json() };
		});
		check('clean markdown has no Redactions line', !clean.md.includes('Redactions:'), '');
		check('clean json has no redactions field', !('redactions' in clean.json), JSON.stringify(Object.keys(clean.json)));

		// --- Unknown fields survive hydrate + save; schemaVersion is written ---
		await clearAll();
		await seed({ schemaVersion: 1, futureEnvelopeFlag: 'keep-me', deleted: [],
			annotations: [row('u1', 100, 'keep fields', { futureRowFlag: { nested: [1, 2] } })] });
		const inMemoryFlag = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations
			.find(a => a.id === 'u1')?.futureRowFlag);
		check('unknown record field survives hydrate', JSON.stringify(inMemoryFlag) === '{"nested":[1,2]}', JSON.stringify(inMemoryFlag));
		const box = await page.evaluate(() => { const r = document.querySelector('#c1').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
		await page.keyboard.down('Alt'); await page.keyboard.down('Meta');
		await page.mouse.click(box.x, box.y);
		await page.keyboard.up('Meta'); await page.keyboard.up('Alt');
		await waitForPopover(page);
		await page.evaluate(`(() => { const p = ${POP};
			p.querySelector('.rf-popover-ta').value = 'preservation probe';
			p.querySelector('.rf-btn-primary').click(); })()`);
		await waitForPopoverGone(page);
		const storedEnv = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
		check('save writes schemaVersion 1', storedEnv.schemaVersion === 1, JSON.stringify(storedEnv.schemaVersion));
		check('unknown envelope field survives save', storedEnv.futureEnvelopeFlag === 'keep-me', JSON.stringify(Object.keys(storedEnv)));
		check('unknown record field survives save',
			JSON.stringify(storedEnv.annotations.find(a => a.id === 'u1')?.futureRowFlag) === '{"nested":[1,2]}', '');

		// --- Newer-major data: boot reads it export-only; writes are refused ---
		await page.evaluate((p) => localStorage.setItem('scope_feedback_annotations', JSON.stringify(p)),
			{ schemaVersion: 2, futureEnvelopeFlag: 'x', deleted: [], annotations: [row('n1', 100, 'newer data')] });
		await page.reload();
		await page.evaluate(() => { window.__RF_TEST_MODE__ = true; });
		await page.evaluate(SCRIPT);
		const boot = await page.evaluate(() => ({
			n: window.__SCOPE_FEEDBACK_API__.annotations.length,
			comment: window.__SCOPE_FEEDBACK_API__.annotations[0]?.comment,
			md: window.__SCOPE_FEEDBACK_API__.markdown(),
		}));
		check('newer-major data still loads for export', boot.n === 1 && boot.comment === 'newer data' && boot.md.includes('newer data'), JSON.stringify(boot.n));
		check('newer-major boot warns read-only', (await page.evaluate(TOASTS)).some(t => /newer format/i.test(t)), JSON.stringify(await page.evaluate(TOASTS)));
		const rawBefore = await page.evaluate((k) => localStorage.getItem(k), KEY);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());
		const rawAfter = await page.evaluate((k) => localStorage.getItem(k), KEY);
		const afterClear = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations.length);
		check('read-only refuses clear() and never overwrites newer data',
			afterClear === 1 && rawAfter === rawBefore, '');
		// Submit path: blocked save keeps the draft open with the format message,
		// not the storage-full one.
		const box4 = await page.evaluate(() => { const r = document.querySelector('#c4').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
		await page.keyboard.down('Alt'); await page.keyboard.down('Meta');
		await page.mouse.click(box4.x, box4.y);
		await page.keyboard.up('Meta'); await page.keyboard.up('Alt');
		await waitForPopover(page);
		await page.evaluate(`(() => { const p = ${POP};
			p.querySelector('.rf-popover-ta').value = 'should not save';
			p.querySelector('.rf-btn-primary').click(); })()`);
		await waitFor(page, TOASTS + ".some(t => /newer format/i.test(t) && /Not saved/.test(t))", { description: 'read-only submit toast' });
		check('read-only submit keeps the popover open', await page.evaluate(`!!(${POP})`), '');
		check('read-only submit does not claim storage full',
			!(await page.evaluate(TOASTS)).some(t => /storage full/i.test(t)), '');
		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-btn')?.click(); })()`);

		return finish();
	});
};

if (require.main === module) module.exports().then(ok => process.exit(ok ? 0 : 1)).catch(e => { console.error(e); process.exit(2); });
