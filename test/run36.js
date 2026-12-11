// Terra-approved toast classification (item 7): clipboard failures announce
// as assertive errors that outlive the default 2s, while successes remain
// polite status messages. Pause-on-hover is deliberately not offered (toasts
// stay click-through; a hover pause would need keyboard reachability too).
const { createReporter, withPage } = require('./common');

const KEY = 'scope_feedback_annotations';
const delay = (ms) => new Promise(r => setTimeout(r, ms));
const PANEL = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;
const TOAST_BY_ROLE = (role) => `[...document.querySelectorAll('[data-rf-toast]')].map(h => h.shadowRoot?.querySelector('[role="${role}"]')?.textContent?.trim()).filter(Boolean)`;

module.exports = async function run36() {
	const { check, finish } = createReporter();
	return withPage(async (page) => {
		await page.evaluate((key) => {
			localStorage.setItem(key, JSON.stringify({ annotations: [{ id: 't36', ts: Date.now(), selector: '#c1', tag: 'div', text: 'One', category: 'general', url: 'https://elsewhere.test/p', comment: 'copy me' }], deleted: [] }));
			window.dispatchEvent(new StorageEvent('storage', { key }));
		}, KEY);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(250);
		const clickBtn = async (label) => {
			const box = await page.evaluate((label) => {
				const root = [...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot;
				const b = [...root.querySelectorAll('.rf-panel-toolbar button')].find(x => x.textContent === label);
				const r = b.getBoundingClientRect();
				return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
			}, label);
			await page.mouse.click(box.x, box.y);
		};

		// Denied clipboard: one assertive error, still present past 2s.
		await page.evaluate(() => {
			window.__origWrite36 = navigator.clipboard.writeText;
			window.__origExec36 = document.execCommand;
			navigator.clipboard.writeText = () => Promise.reject(new Error('denied'));
			document.execCommand = () => false;
		});
		await clickBtn('Copy');
		await delay(400);
		let alerts = await page.evaluate(TOAST_BY_ROLE('alert'));
		check('clipboard failure announces as an alert', alerts.some(t => /Copy failed/.test(t || '')), JSON.stringify(alerts));
		await delay(2200);
		alerts = await page.evaluate(TOAST_BY_ROLE('alert'));
		check('error toast outlives the default 2s lifetime', alerts.some(t => /Copy failed/.test(t || '')), JSON.stringify(alerts));

		// Working clipboard: polite Copied status.
		await page.evaluate(() => {
			navigator.clipboard.writeText = () => Promise.resolve();
			document.execCommand = window.__origExec36;
		});
		await clickBtn('Copy');
		await delay(400);
		const statuses = await page.evaluate(TOAST_BY_ROLE('status'));
		check('clipboard success announces as polite Copied status', statuses.some(t => t === 'Copied'), JSON.stringify(statuses));

		await page.evaluate(() => {
			navigator.clipboard.writeText = window.__origWrite36;
			document.execCommand = window.__origExec36;
		});
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());

		return finish();
	});
};
