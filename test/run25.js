// SubQ round A fix (2026-12-11): closing a panel that was opened with no
// focusable predecessor (chord double-tap / API) at narrow width must reveal
// the concealed FAB and land focus on it, not drop focus to <body>.
const { createReporter, withPage } = require('./common');

const KEY = 'scope_feedback_annotations';
const delay = (ms) => new Promise(r => setTimeout(r, ms));
const FABROOT = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-fab'))?.shadowRoot`;
const PANEL = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;

module.exports = async function run25() {
	const { check, finish } = createReporter();
	return withPage(async (page) => {
		const fabState = () => page.evaluate(`(() => { const root = ${FABROOT};
			const b = root?.querySelector('.rf-fab');
			return { on: b?.classList.contains('rf-fab-on'), focused: root?.activeElement === b }; })()`);
		const panelOpen = () => page.evaluate(`(() => { const root = ${PANEL}; return !!root && root.host.style.display !== 'none'; })()`);

		await page.evaluate((key) => {
			localStorage.setItem(key, JSON.stringify({ annotations: [{ id: 'n1', ts: Date.now(), selector: '#c1', tag: 'div', text: 'One', category: 'general', url: 'https://elsewhere.test/p', comment: 'one' }], deleted: [] }));
			window.dispatchEvent(new StorageEvent('storage', { key }));
		}, KEY);

		// Narrow, no-predecessor open (API/double-tap shape): focus is on <body>.
		await page.setViewport({ width: 320, height: 480 });
		await page.mouse.move(310, 470);
		await delay(250);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(250);
		let st = await fabState();
		check('setup: FAB concealed while the narrow panel is open', (await panelOpen()) && !st.on, JSON.stringify(st));
		await page.keyboard.press('Escape');
		await delay(250);
		st = await fabState();
		check('narrow no-predecessor close reveals the FAB and focuses it',
			!(await panelOpen()) && st.on && st.focused, JSON.stringify(st));

		// Wide, same shape: regression guard for the existing fallback.
		await page.setViewport({ width: 1200, height: 800 });
		await delay(200);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(250);
		await page.keyboard.press('Escape');
		await delay(250);
		st = await fabState();
		check('wide no-predecessor close still lands focus on the FAB', st.focused, JSON.stringify(st));
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());

		return finish();
	});
};
