// Crux run fixes (2026-12-11): transactional commit rollback under storage
// failure, narrow-viewport FAB return on panel close, and single correctly
// worded clipboard-failure toasts owned by each caller.
const { POP, createReporter, withPage, waitForPopoverGone } = require('./common');

const KEY = 'scope_feedback_annotations';
const delay = (ms) => new Promise(r => setTimeout(r, ms));
const PANEL = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;
const FABROOT = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-fab'))?.shadowRoot`;
const TOASTS = `[...document.querySelectorAll('[data-rf-toast]')].map(h => h.shadowRoot?.textContent?.trim())`;

module.exports = async function run23() {
	const { check, finish } = createReporter();
	return withPage(async (page) => {
		const seed = (rows) => page.evaluate((rows, key) => {
			localStorage.setItem(key, JSON.stringify({ annotations: rows, deleted: [] }));
			window.dispatchEvent(new StorageEvent('storage', { key }));
		}, rows, KEY);
		const stubQuota = (on) => page.evaluate((on) => {
			if (on) {
				window.__origSetItem = Storage.prototype.setItem;
				Storage.prototype.setItem = function (k, v) {
					if (k === 'scope_feedback_annotations') throw new DOMException('quota', 'QuotaExceededError');
					return window.__origSetItem.call(this, k, v);
				};
			} else if (window.__origSetItem) {
				Storage.prototype.setItem = window.__origSetItem;
			}
		}, on);
		const panelCount = () => page.evaluate(`(() => { const root = ${PANEL}; return root?.querySelectorAll('.rf-card').length; })()`);
		const annCount = () => page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations.length);
		const clickPanelBtn = async (matcher) => {
			const box = await page.evaluate((m) => {
				const root = [...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot;
				const b = [...root.querySelectorAll('button')].find(x => x.textContent.includes(m));
				const r = b.getBoundingClientRect();
				return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
			}, matcher);
			await page.mouse.click(box.x, box.y);
		};

		// --- 1: failed writes roll back (no phantom, no resurrecting delete) ---
		await seed([
			{ id: 'q1', ts: Date.now(), selector: '#c1', tag: 'div', text: 'One', category: 'general', url: 'https://elsewhere.test/p', comment: 'happy one' },
			{ id: 'q2', ts: Date.now() + 1, selector: '#c2', tag: 'div', text: 'Two', category: 'general', url: 'https://elsewhere.test/p', comment: 'happy two' },
		]);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(300);
		await stubQuota(true);
		const delBox = await page.evaluate(`(() => { const root = ${PANEL};
			const b = root.querySelector('.rf-card .rf-btn-del');
			const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
		await page.mouse.click(delBox.x, delBox.y); // arm
		await delay(150);
		await page.mouse.click(delBox.x, delBox.y); // confirm delete
		await delay(300);
		let st = { anns: await annCount(), cards: await panelCount(), toasts: await page.evaluate(TOASTS) };
		check('failed delete rolls back: card and record both survive, honest error toast',
			st.anns === 2 && st.cards === 2 && st.toasts.some(t => /Could not save/.test(t || '')), JSON.stringify(st));

		await page.evaluate(`(() => { const root = ${PANEL}; root.querySelector('.rf-panel-footer textarea').value = 'phantom?'; })()`);
		await clickPanelBtn('Send');
		await delay(300);
		st = { anns: await annCount(), cards: await panelCount(), quick: await page.evaluate(`(() => { const root = ${PANEL}; return root.querySelector('.rf-panel-footer textarea').value; })()`) };
		check('failed quick-send keeps the text and leaves no phantom card',
			st.anns === 2 && st.cards === 2 && st.quick === 'phantom?', JSON.stringify(st));
		await stubQuota(false);
		await clickPanelBtn('Send');
		await delay(300);
		st = { anns: await annCount(), quick: await page.evaluate(`(() => { const root = ${PANEL}; return root.querySelector('.rf-panel-footer textarea').value; })()`) };
		check('same send succeeds once storage works again', st.anns === 3 && st.quick === '', JSON.stringify(st));

		// --- 2: narrow panel close reveals and refocuses the FAB ---
		await page.evaluate(`(() => { const root = ${PANEL}; root?.querySelector('[aria-label="Close feedback panel"]')?.click(); })()`);
		await delay(200);
		await page.setViewport({ width: 390, height: 780 });
		await delay(200);
		await page.mouse.move(380, 770);
		await delay(250);
		await page.evaluate(`(() => { const root = ${FABROOT}; root.querySelector('.rf-fab').focus(); })()`);
		await page.keyboard.press('Enter');
		await delay(300);
		const fabConcealed = await page.evaluate(`(() => { const root = ${FABROOT}; return !root.querySelector('.rf-fab').classList.contains('rf-fab-on'); })()`);
		check('FAB is concealed while the narrow panel is open', fabConcealed, '');
		const closeBox = await page.evaluate(`(() => { const root = ${PANEL};
			const b = root.querySelector('[aria-label="Close feedback panel"]');
			const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
		await page.mouse.click(closeBox.x, closeBox.y);
		await delay(300);
		const fabBack = await page.evaluate(`(() => { const root = ${FABROOT};
			const b = root.querySelector('.rf-fab');
			return { on: b.classList.contains('rf-fab-on'), focused: root.activeElement === b }; })()`);
		check('closing the narrow panel reveals the FAB and returns focus to it', fabBack.on && fabBack.focused, JSON.stringify(fabBack));
		await page.setViewport({ width: 1200, height: 800 });
		await delay(200);

		// --- 3: clipboard denial = one correctly worded toast per action ---
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());
		await seed([{ id: 'c1x', ts: Date.now(), selector: '#c1', tag: 'div', text: 'One', category: 'general', url: 'https://elsewhere.test/p', comment: 'copy me' }]);
		await delay(250);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(250);
		await page.evaluate(() => {
			window.__origWriteText = navigator.clipboard.writeText;
			window.__origExec = document.execCommand;
			navigator.clipboard.writeText = () => Promise.reject(new Error('denied'));
			document.execCommand = () => false;
		});
		const failedToasts = async () => (await page.evaluate(TOASTS)).filter(t => /Copy failed/.test(t || ''));
		await clickPanelBtn('Copy');
		await delay(500);
		let ft = await failedToasts();
		check('panel Copy denial shows one toast and never says "cut"',
			ft.length === 1 && /nothing was copied/.test(ft[0]), JSON.stringify(ft));
		const failedBefore = (await failedToasts()).length;
		await clickPanelBtn('Cut All');
		await delay(200);
		await clickPanelBtn('Really cut all?');
		await delay(600);
		ft = await failedToasts();
		st = { anns: await annCount() };
		check('Cut All denial shows one toast and wipes nothing',
			ft.length === failedBefore + 1 && /nothing cut/.test(ft[ft.length - 1]) && st.anns === 1, JSON.stringify({ ft, st }));
		await page.evaluate(() => {
			navigator.clipboard.writeText = window.__origWriteText;
			document.execCommand = window.__origExec;
		});
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());

		return finish();
	});
};
