// Seaglass run fixes (2026-12-11): Escape layering between the inline editor,
// the popover, and the panel quick draft; inline Ctrl+Enter focus restore;
// fresh-load first chord must not count as a double-tap.
const { POP, createReporter, withPage, waitForPopover, waitForPopoverGone } = require('./common');

const KEY = 'scope_feedback_annotations';
const delay = (ms) => new Promise(r => setTimeout(r, ms));
const PANEL = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;

module.exports = async function run22() {
	const { check, finish } = createReporter();
	return withPage(async (page, chordClick) => {
		const seed = (rows) => page.evaluate((rows, key) => {
			localStorage.setItem(key, JSON.stringify({ annotations: rows, deleted: [] }));
			window.dispatchEvent(new StorageEvent('storage', { key }));
		}, rows, KEY);
		const panelState = () => page.evaluate(`(() => { const root = ${PANEL};
			const a = root?.activeElement;
			return {
				open: !!root && root.host.style.display !== 'none',
				quick: root?.querySelector('.rf-panel-footer textarea')?.value ?? null,
				editable: !!root?.querySelector('.rf-comment[contenteditable="true"]'),
				activeText: (a?.textContent || '').trim(),
				activeCls: a?.className || '',
			}; })()`);
		const startInline = async (id) => {
			await page.evaluate(`(() => { const root = ${PANEL};
				const card = [...root.querySelectorAll('.rf-card')].find(c => c.querySelector('.rf-comment')?.textContent === ${JSON.stringify(id)});
				card?.querySelector('.rf-btn-icon:not(.rf-btn-del):not(.rf-btn-revert)')?.click(); })()`);
			await delay(200);
		};

		// --- 1: inline Escape wins over unsent quick text (cancel, not save) ---
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await seed([{ id: 'sg1', ts: Date.now(), selector: '#c1', tag: 'div', text: 'First', category: 'general', url: 'https://elsewhere.test/p', comment: 'inline test' }]);
		await delay(250);
		await page.evaluate(`(() => { const root = ${PANEL}; root.querySelector('.rf-panel-footer textarea').focus(); })()`);
		await page.keyboard.type('unsent quick');
		await startInline('inline test');
		await page.keyboard.type(' JUNK');
		await page.keyboard.press('Escape');
		await delay(250);
		let st = await panelState();
		const saved1 = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations.find(a => a.id === 'sg1')?.comment);
		check('Escape cancels the inline edit even with unsent quick text (text restored, quick kept, panel open)',
			st.open && !st.editable && st.quick === 'unsent quick' && saved1 === 'inline test', JSON.stringify({ st, saved1 }));

		// --- 2: clean popover owns Escape over the panel quick draft ---
		await page.keyboard.down('Alt');
		await page.keyboard.down('Meta');
		await chordClick('#c1');
		await page.keyboard.up('Meta');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		await delay(150);
		await page.keyboard.press('Escape');
		await waitForPopoverGone(page);
		await delay(200);
		st = await panelState();
		check('Escape closes the clean popover first; panel and quick draft survive',
			st.open && st.quick === 'unsent quick', JSON.stringify(st));

		// --- 3: inline Ctrl+Enter save restores focus to the card Edit button ---
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());
		await seed([{ id: 'sg2', ts: Date.now(), selector: '#c2', tag: 'div', text: 'Second', category: 'general', url: 'https://elsewhere.test/p', comment: 'orig' }]);
		await delay(250);
		await startInline('orig');
		await page.keyboard.type('edited ');
		await page.keyboard.down('Control');
		await page.keyboard.press('Enter');
		await page.keyboard.up('Control');
		await delay(300);
		st = await panelState();
		const saved3 = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations.find(a => a.id === 'sg2')?.comment);
		check('inline Ctrl+Enter saves and lands focus on the Edit button',
			/incl|edited/.test(saved3 || '') && st.activeText === '✎' && !st.editable, JSON.stringify({ st, saved3 }));

		// --- 4: first chord on a fresh page is not a double-tap ---
		await page.evaluate(() => {
			window.__origNow = performance.now;
			window.__mockNow = 100;
			performance.now = () => window.__mockNow;
			window.__tapChord = () => {
				const kd = (init) => document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
				const ku = (init) => document.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, cancelable: true, ...init }));
				kd({ key: 'Alt', code: 'AltLeft', altKey: true });
				kd({ key: 'Meta', code: 'MetaLeft', altKey: true, metaKey: true });
				ku({ key: 'Meta', code: 'MetaLeft', altKey: true, metaKey: false });
				ku({ key: 'Alt', code: 'AltLeft', altKey: false });
			};
		});
		await page.evaluate(`(() => { const root = ${PANEL}; root?.querySelector('[aria-label="Close feedback panel"]')?.click(); })()`);
		await delay(150);
		await page.evaluate(() => window.__tapChord());
		await delay(200);
		st = await panelState();
		check('first chord tap at t=100ms does not toggle the panel', !st.open, JSON.stringify(st));
		await page.evaluate(() => { window.__mockNow = 200; window.__tapChord(); });
		await delay(250);
		st = await panelState();
		check('second chord tap within the window does toggle the panel', st.open, JSON.stringify(st));
		await page.evaluate(`(() => {
			performance.now = window.__origNow;
			const root = ${PANEL};
			root?.querySelector('[aria-label="Close feedback panel"]')?.click();
		})()`);
		await delay(150);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());

		return finish();
	});
};
