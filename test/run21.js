// SubQ run fixes (2026-12-11): panel close must restore focus through shadow
// roots (FAB-opened and page-shadow cases), dialog modality is declared, and
// the comment boxes carry real accessible names.
const { POP, createReporter, withPage, waitFor, waitForPopover, waitForPopoverGone } = require('./common');

const delay = (ms) => new Promise(r => setTimeout(r, ms));
const PANEL = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;
const FABROOT = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-fab'))?.shadowRoot`;

module.exports = async function run21() {
	const { check, finish } = createReporter();
	return withPage(async (page) => {
		const fabFocused = () => page.evaluate(`(() => { const root = ${FABROOT}; return !!root && root.activeElement === root.querySelector('.rf-fab'); })()`);
		const panelOpen = () => page.evaluate(`(() => { const root = ${PANEL}; return !!root && root.host.style.display !== 'none'; })()`);

		// --- Panel opened from the FAB returns focus to the FAB on close ---
		await page.mouse.move(1190, 790);
		await delay(250);
		await page.evaluate(`(() => { const root = ${FABROOT}; root.querySelector('.rf-fab').focus(); })()`);
		await page.keyboard.press('Enter');
		await delay(300);
		check('panel opens from the focused FAB', await panelOpen(), '');
		await page.keyboard.press('Escape');
		await delay(250);
		check('closing the panel returns focus to the FAB button', !(await panelOpen()) && (await fabFocused()), '');

		// --- Panel opened with no focusable predecessor lands on the revealed FAB ---
		await page.keyboard.down('Alt');
		await page.keyboard.down('Meta');
		await delay(120);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await page.keyboard.up('Meta');
		await page.keyboard.up('Alt');
		await delay(250);
		check('panel opens via API while FAB revealed', await panelOpen(), '');
		await page.keyboard.press('Escape');
		await delay(250);
		check('closing it lands focus on the revealed FAB, not <body>', !(await panelOpen()) && (await fabFocused()), '');

		// --- Page shadow-root element is the restore target, deeply ---
		await page.evaluate(() => {
			const host = document.createElement('div');
			host.id = 'shadowHost';
			document.body.appendChild(host);
			const root = host.attachShadow({ mode: 'open' });
			const b = document.createElement('button');
			b.id = 'innerBtn';
			b.textContent = 'inside shadow';
			root.appendChild(b);
			b.focus();
		});
		await page.keyboard.down('Alt');
		await page.keyboard.down('Shift');
		await page.keyboard.press('KeyE');
		await page.keyboard.up('Shift');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		// Declared modality + accessible names while open.
		const sem = await page.evaluate(`(() => { const p = ${POP};
			return {
				modal: p.getAttribute('aria-modal'),
				taLabel: p.querySelector('.rf-popover-ta').getAttribute('aria-label'),
			}; })()`);
		check('popover does not claim aria-modal (pointer-non-modal by design) and names its comment box', sem.modal === null && !!sem.taLabel, JSON.stringify(sem));
		await page.keyboard.press('Escape');
		await waitForPopoverGone(page);
		await delay(200);
		const restored = await page.evaluate(() => {
			const host = document.getElementById('shadowHost');
			return host?.shadowRoot?.activeElement?.id || null;
		});
		check('closing returns focus to the button inside the page shadow root', restored === 'innerBtn', String(restored));

		// --- Panel dialog semantics ---
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(250);
		const panelSem = await page.evaluate(`(() => { const root = ${PANEL};
			return {
				modal: root.querySelector('.rf-panel').getAttribute('aria-modal'),
				 genLabel: root.querySelector('.rf-panel-footer textarea').getAttribute('aria-label'),
			}; })()`);
		check('panel does not claim aria-modal and names its quick box', panelSem.modal === null && !!panelSem.genLabel, JSON.stringify(panelSem));
		await page.keyboard.press('Escape');
		await delay(200);
		check('panel closed at suite end', !(await panelOpen()), '');

		return finish();
	});
};
