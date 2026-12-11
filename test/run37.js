// Terra-approved theming/RTL slices (item 16, split): forced-colors keeps a
// deliberate focus ring (Highlight) and the armed/active states visible; the
// page direction propagates into shadow hosts so flex rows mirror on RTL
// pages (physical placement/dock deliberately unchanged).
const { POP, createReporter, withPage, waitForPopover, waitForPopoverGone } = require('./common');

const delay = (ms) => new Promise(r => setTimeout(r, ms));
const PANEL = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;

module.exports = async function run37() {
	const { check, finish } = createReporter();
	return withPage(async (page, chordClick) => {
		const cdp = await page.target().createCDPSession();

		// --- Forced colors: focus ring forced to Highlight, chip state visible ---
		await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
		await delay(150);
		const fcMatches = await page.evaluate(() => matchMedia('(forced-colors: active)').matches);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(250);
		await page.evaluate(`(() => { const root = ${PANEL}; root.querySelector('[aria-label="Close feedback panel"]').focus(); })()`);
		await page.keyboard.press('Tab');
		await delay(150);
		const fcRing = await page.evaluate(`(() => { const root = ${PANEL};
			const el = root.activeElement;
			if (!el) return null;
			const cs = getComputedStyle(el);
			return { style: cs.outlineStyle, width: cs.outlineWidth, text: (el.textContent || '').trim() }; })()`);
		check('forced-colors mode matches and the focused toolbar button keeps a solid ring',
			fcMatches && fcRing && fcRing.style === 'solid' && fcRing.width === '2px', JSON.stringify({ fcMatches, fcRing }));
		await page.evaluate(`(() => { const root = ${PANEL}; root?.querySelector('[aria-label="Close feedback panel"]')?.click(); })()`);
		await delay(200);
		await cdp.send('Emulation.setEmulatedMedia', { features: [] });

		// --- RTL: page direction propagates into the popover shadow ---
		await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
		await page.keyboard.down('Alt');
		await page.keyboard.down('Meta');
		await chordClick('#c1');
		await page.keyboard.up('Meta');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		await delay(200);
		const dir = await page.evaluate(`(() => { const p = ${POP}; return p ? getComputedStyle(p).direction : null; })()`);
		check('popover inherits rtl direction from the host page', dir === 'rtl', String(dir));
		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);
		await page.evaluate(() => { document.documentElement.dir = ''; });
		await cdp.detach().catch(() => {});

		return finish();
	});
};
