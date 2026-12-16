// SubQ round-B fix (2026-12-11): resizing across the narrow breakpoint while
// the panel is open re-syncs the FAB (conceal on shrink, restore on grow-back)
// instead of leaving a revealed, tabbable, off-screen control behind.
const { createReporter, withPage, STORAGE_KEY: KEY, PANEL, FABROOT, delay } = require('./common');

module.exports = async function run28() {
	const { check, finish } = createReporter();
	return withPage(async (page) => {
		const fabState = () => page.evaluate(`(() => { const root = ${FABROOT};
			const b = root?.querySelector('.rf-fab');
			const r = b?.getBoundingClientRect();
			return { on: b?.classList.contains('rf-fab-on'), tab: b?.tabIndex, label: b?.getAttribute('aria-label'), focused: root?.activeElement === b, rect: r ? { left: Math.round(r.left), right: Math.round(r.right) } : null }; })()`);
		const panelOpen = () => page.evaluate(`(() => { const root = ${PANEL}; return !!root && root.host.style.display !== 'none'; })()`);

		await page.evaluate((key) => {
			localStorage.setItem(key, JSON.stringify({ annotations: [{ id: 'rz1', ts: Date.now(), selector: '#c1', tag: 'div', text: 'One', category: 'general', url: 'https://elsewhere.test/p', comment: 'one' }], deleted: [] }));
			window.dispatchEvent(new StorageEvent('storage', { key }));
		}, KEY);
		await page.mouse.move(1190, 790);
		await delay(250);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(250);
		let st = await fabState();
		check('setup: FAB revealed beside the wide panel', st.on === true, JSON.stringify(st));

		await page.setViewport({ width: 320, height: 480 });
		await delay(400);
		st = await fabState();
		check('shrinking below the breakpoint conceals the FAB and untabs it',
			(await panelOpen()) && st.on === false && st.tab === -1 && st.label === 'Close feedback panel', JSON.stringify(st));

		await page.setViewport({ width: 1200, height: 800 });
		await delay(400);
		st = await fabState();
		check('growing back restores the revealed FAB beside the still-open panel',
			(await panelOpen()) && st.on === true && st.tab === 0, JSON.stringify(st));

		await page.keyboard.press('Escape');
		await delay(250);
		st = await fabState();
		check('closing afterwards still lands focus on the FAB', !(await panelOpen()) && st.focused, JSON.stringify(st));
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());

		return finish();
	});
};
