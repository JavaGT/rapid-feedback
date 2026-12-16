// #81 item 1: bounded locator candidates — generated at capture, evaluated at
// export (ok/ambiguous/missing/frame-isolated), sanitized on hydrate, and
// repaired only by explicit clicks (panel primary / popover missing member).
const { POP, createReporter, withPage, waitFor, waitForPopover, waitForPopoverGone } = require('./common');
const KEY = 'scope_feedback_annotations';
const HOSTS = `[...document.body.children, ...document.documentElement.children]`;
const PANEL = `${HOSTS}.find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;
const TOASTS = `(() => ${HOSTS}.filter(h => h.hasAttribute?.('data-rf-toast') && h.shadowRoot)
  .map(h => h.shadowRoot.textContent.trim()))()`;

module.exports = async function run40() {
	const { check, finish } = createReporter();
	return withPage(async (page) => {
		const seed = (payload) => page.evaluate((p) => {
			localStorage.setItem('scope_feedback_annotations', JSON.stringify(p));
			window.dispatchEvent(new StorageEvent('storage', { key: 'scope_feedback_annotations' }));
		}, payload);
		// Seed built in-page so url can be the real location.href (panel repair
		// requires same-page, exactly like reopen).
		const seedHere = (buildSrc) => page.evaluate((src) => {
			localStorage.setItem('scope_feedback_annotations', JSON.stringify((new Function('return ' + src))()));
			window.dispatchEvent(new StorageEvent('storage', { key: 'scope_feedback_annotations' }));
		}, buildSrc);
		const row = (id, ts, comment, extra = {}) => ({ id, ts, selector: '#c1', tag: 'div',
			text: 'First card', url: 'https://x.test/p', comment, ...extra });
		const clearAll = () => page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());
		const annot = async (sel, comment) => {
			const b = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect();
				return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel);
			await page.keyboard.down('Alt'); await page.keyboard.down('Meta');
			await page.mouse.click(b.x, b.y);
			await page.keyboard.up('Meta'); await page.keyboard.up('Alt');
			await waitForPopover(page);
			await page.evaluate(`(() => { const p = ${POP};
				p.querySelector('.rf-popover-ta').value = ${JSON.stringify(comment)};
				p.querySelector('.rf-btn-primary').click(); })()`);
			await waitForPopoverGone(page);
		};

		// --- Capture: candidates stored alongside (never duplicating) the primary ---
		await annot('#c1', 'candidate probe');
		const captured = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations.at(-1));
		check('capture stores an id candidate for #c1',
			Array.isArray(captured?.selectorCandidates)
			&& captured.selectorCandidates.some(c => c.kind === 'id' && c.value === '#c1' && c.matches === 1),
			JSON.stringify(captured?.selectorCandidates));
		check('no candidate duplicates the primary selector',
			(captured?.selectorCandidates || []).every(c => c.value !== captured.selector), captured?.selector);

		// --- Export evaluation: ok / missing / frame-isolated ---
		await clearAll();
		await seed({ schemaVersion: 1, deleted: [], annotations: [
			row('ok1', 100, 'resolves', { selectorCandidates: [{ kind: 'testid', value: '#c2', matches: 1 }] }),
		] });
		let view = await page.evaluate(() => { const j = window.__SCOPE_FEEDBACK_API__.json();
			return { item: j.items[0], md: window.__SCOPE_FEEDBACK_API__.markdown() }; });
		check('ok primary: status ok, candidate evaluated, no MD candidate lines',
			view.item.selectorStatus === 'ok' && view.item.selectorCandidates?.[0]?.matchesNow === 1
			&& !view.md.includes('Candidate ['), JSON.stringify(view.item.selectorStatus));

		await clearAll();
		await seed({ schemaVersion: 1, deleted: [], annotations: [
			row('miss1', 100, 'broken', { selector: '.gone-xyz', selectorCandidates: [{ kind: 'id', value: '#c1', matches: 1 }] }),
		] });
		view = await page.evaluate(() => { const j = window.__SCOPE_FEEDBACK_API__.json();
			return { item: j.items[0], md: window.__SCOPE_FEEDBACK_API__.markdown() }; });
		check('missing primary: status missing, MD lists candidate with current count',
			view.item.selectorStatus === 'missing' && view.item.selectorCandidates?.[0]?.matchesNow === 1
			&& view.md.includes('Candidate [id]: #c1 (matches now: 1)'), view.md.split('\n').filter(l => l.includes('Candidate')).join('/'));

		await clearAll();
		await seed({ schemaVersion: 1, deleted: [], annotations: [
			row('iso1', 100, 'in frame', { framePath: [{ selector: '#no-such-frame' }], selectorCandidates: [{ kind: 'id', value: '#c1', matches: 1 }] }),
		] });
		view = await page.evaluate(() => { const j = window.__SCOPE_FEEDBACK_API__.json();
			return { item: j.items[0], md: window.__SCOPE_FEEDBACK_API__.markdown() }; });
		check('unresolvable frame path: frame-isolated, candidate not evaluated, no MD lines',
			view.item.selectorStatus === 'frame-isolated' && view.item.selectorCandidates?.[0]?.matchesNow === null
			&& !view.md.includes('Candidate ['), JSON.stringify(view.item.selectorStatus));

		// --- Sanitizer: bad entries dropped, row kept, matches coerced ---
		await clearAll();
		await seed({ schemaVersion: 1, deleted: [], annotations: [
			row('san1', 100, 'sanitize me', { selectorCandidates: [
				{ kind: 'bogus', value: '#c2', matches: 1 },
				{ kind: 'id', value: 42, matches: 1 },
				{ kind: 'id', value: '#c2', matches: 1 },
				{ kind: 'id', value: 'x'.repeat(400), matches: 1 },
				{ kind: 'attr', value: 'div', matches: 'x' },
			] }),
		] });
		const sanitized = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations
			.find(a => a.id === 'san1')?.selectorCandidates);
		check('sanitizer keeps only well-formed candidates (matches coerced to int)',
			JSON.stringify(sanitized) === JSON.stringify([
				{ kind: 'id', value: '#c2', matches: 1 },
				{ kind: 'attr', value: 'div', matches: 0 },
			]), JSON.stringify(sanitized));

		// --- Panel primary repair: explicit click rebinds and persists ---
		await clearAll();
		await seedHere(`({ schemaVersion: 1, deleted: [], annotations: [{
			id: 'p1', ts: 100, selector: '.gone-xyz', tag: 'div', text: 'First card',
			url: location.href, comment: 'broken primary',
			selectorCandidates: [{ kind: 'id', value: '#c1', matches: 1 }],
		}] })`);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await waitFor(page, `!!(${PANEL}?.querySelector('[aria-label="Repair selector with id candidate"]'))`, { description: 'panel repair button' });
		await page.evaluate(`(() => { const p = ${PANEL};
			p.querySelector('[aria-label="Repair selector with id candidate"]').click(); })()`);
		await waitFor(page, `window.__SCOPE_FEEDBACK_API__.annotations[0]?.selector === '#c1'`, { description: 'primary repaired' });
		const storedPrimary = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).annotations[0]?.selector, KEY);
		check('panel repair rebinds the primary selector and persists it', storedPrimary === '#c1', storedPrimary);
		check('panel repair announces success', (await page.evaluate(TOASTS)).some(t => /Selector repaired/.test(t)), '');

		// --- Panel: ambiguous candidate offers no repair ---
		await clearAll();
		await seedHere(`({ schemaVersion: 1, deleted: [], annotations: [{
			id: 'p2', ts: 100, selector: '.gone-xyz', tag: 'div', text: '',
			url: location.href, comment: 'ambiguous candidate',
			selectorCandidates: [{ kind: 'id', value: 'div', matches: 1 }],
		}] })`);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		const noRepair = await page.evaluate(`(() => { const p = ${PANEL};
			return !p?.querySelector('[aria-label^="Repair selector"]'); })()`);
		check('no panel repair when the only candidate matches many elements', noRepair === true, '');

		// --- Popover missing-member repair: joins draft, persists on Submit ---
		await clearAll();
		await page.evaluate(`(() => { const p = ${PANEL}; p?.querySelector('[aria-label="Close feedback panel"]')?.click(); })()`);
		await seedHere(`({ schemaVersion: 1, deleted: [], annotations: [{
			id: 'm1', ts: 100, selector: '#c1', tag: 'div', text: 'First card',
			url: location.href, comment: 'member repair probe',
			targets: [{ selector: '.gone-row', tag: 'div', text: 'Second card',
				selectorCandidates: [{ kind: 'id', value: '#c2', matches: 1 }] }],
		}] })`);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await page.evaluate(`(() => { const p = ${PANEL};
			p.querySelector('[aria-label="Edit annotation"]').click(); })()`);
		await waitForPopover(page);
		await waitFor(page, `!!(${POP}.querySelector('[aria-label="Repair member selector with id candidate"]'))`, { description: 'member repair button' });
		await page.evaluate(`(() => { const p = ${POP};
			p.querySelector('[aria-label="Repair member selector with id candidate"]').click(); })()`);
		const afterRepair = await page.evaluate(`(() => { const p = ${POP};
			return { text: p?.textContent || '', toasts: [] }; })()`);
		check('member repair clears the not-found row', !afterRepair.text.includes('(not found)'), '');
		check('member repair is announced as draft state', (await page.evaluate(TOASTS)).some(t => /repaired in draft/.test(t)), '');
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-btn-primary').click(); })()`);
		await waitForPopoverGone(page);
		const storedMember = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).annotations[0]?.targets?.[0]?.selector, KEY);
		check('repaired member persists on Submit (recaptured from live element)',
			typeof storedMember === 'string' && storedMember.includes('#c2'), storedMember);

		// --- Cancel after repair: stored row untouched ---
		await clearAll();
		await seedHere(`({ schemaVersion: 1, deleted: [], annotations: [{
			id: 'm2', ts: 100, selector: '#c1', tag: 'div', text: 'First card',
			url: location.href, comment: 'cancel repair probe',
			targets: [{ selector: '.gone-row', tag: 'div', text: 'Second card',
				selectorCandidates: [{ kind: 'id', value: '#c2', matches: 1 }] }],
		}] })`);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await page.evaluate(`(() => { const p = ${PANEL};
			p.querySelector('[aria-label="Edit annotation"]').click(); })()`);
		await waitForPopover(page);
		await waitFor(page, `!!(${POP}.querySelector('[aria-label="Repair member selector with id candidate"]'))`, { description: 'member repair button (cancel case)' });
		await page.evaluate(`(() => { const p = ${POP};
			p.querySelector('[aria-label="Repair member selector with id candidate"]').click();
			[...p.querySelectorAll('.rf-btn')].find(b => b.textContent === 'Cancel')?.click(); })()`);
		await waitForPopoverGone(page);
		const storedAfterCancel = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).annotations[0]?.targets?.[0]?.selector, KEY);
		check('cancel after member repair leaves storage untouched', storedAfterCancel === '.gone-row', storedAfterCancel);

		return finish();
	});
};

if (require.main === module) module.exports().then(ok => process.exit(ok ? 0 : 1)).catch(e => { console.error(e); process.exit(2); });
