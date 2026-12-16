// Mobile/touch UX (v5.37): coarse-pointer first-run FAB + one-time hint,
// 44px targets and safe-area panel chrome, 60dvh popover cap, visual-
// viewport placement authority, no textarea autofocus on touch, long-press
// hold preview, two-tap pick confirm + dirty-Cancel arm, annotate aim mode.
const { POP, createReporter, withPage, waitFor, waitForPopover, waitForPopoverGone } = require('./common');
const fs = require('fs');

const SCRIPT = fs.readFileSync(__dirname + '/../rapid-feedback.user.js', 'utf8');
const delay = ms => new Promise(r => setTimeout(r, ms));
const FAB_ON = `(() => { for (const h of document.querySelectorAll('[data-rf-chrome]')) { const b = h.shadowRoot?.querySelector('.rf-fab'); if (b) return b.classList.contains('rf-fab-on'); } return false; })()`;
const TOAST_TEXT = `(() => { for (const h of document.querySelectorAll('[data-rf-chrome]')) { const t = h.shadowRoot?.querySelector('[role="status"]'); if (t && t.textContent.includes('long-press')) return t.textContent; } return null; })()`;
const PANEL_OPEN = `(() => { for (const h of document.querySelectorAll('[data-rf-chrome]')) { const p = h.shadowRoot?.querySelector('.rf-panel'); if (p) return getComputedStyle(h).display !== 'none'; } return false; })()`;

module.exports = async function run38() {
	const { check, finish } = createReporter();
	return withPage(async (page, chordClick) => {
		const cdp = await page.target().createCDPSession();
		const setCoarse = async (on) => {
			await cdp.send('Emulation.setEmulatedMedia', { features: on ? [{ name: 'pointer', value: 'coarse' }] : [] });
			await cdp.send('Emulation.setTouchEmulationEnabled', on ? { enabled: true, maxTouchPoints: 1 } : { enabled: false });
		};
		const boot = async (coarse) => {
			await page.reload();
			if (coarse) await setCoarse(true);
			await page.evaluate(() => { window.__RF_TEST_MODE__ = true; });
			await page.evaluate(SCRIPT);
		};
		const chordOpen = async (sel) => {
			await page.keyboard.down('Alt');
			const useMeta = await page.evaluate(() => navigator.userAgentData?.platform
				? navigator.userAgentData.platform === 'macOS' : /Mac|iPhone|iPod|iPad/i.test(navigator.platform || ''));
			await page.keyboard.down(useMeta ? 'Meta' : 'Control');
			await chordClick(sel);
			await page.keyboard.up(useMeta ? 'Meta' : 'Control');
			await page.keyboard.up('Alt');
			await waitForPopover(page);
		};

		// --- 1: coarse first run — FAB parked visible, hint shown exactly once ---
		await boot(true);
		await delay(300);
		check('coarse boot reveals the FAB with nothing saved', await page.evaluate(FAB_ON), '');
		const hint1 = await page.evaluate(TOAST_TEXT);
		check('coarse boot shows the one-time long-press hint', !!hint1 && hint1.includes('long-press'), String(hint1));
		await boot(true);
		await delay(300);
		const hint2 = await page.evaluate(TOAST_TEXT);
		check('the hint does not repeat on the next load', hint2 === null, String(hint2));
		check('the FAB is still revealed on the second coarse load', await page.evaluate(FAB_ON), '');

		// --- 2: coarse targets and panel viewport var ---
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await waitFor(page, PANEL_OPEN, { description: 'panel open coarse' });
		const sizes = await page.evaluate(() => {
			for (const h of document.querySelectorAll('[data-rf-chrome]')) {
				const root = h.shadowRoot; if (!root) continue;
				const close = root.querySelector('.rf-panel-header .rf-btn-icon');
				const chip = root.querySelector('.rf-cat-btn');
				if (close && chip) return {
					closeH: close.getBoundingClientRect().height,
					chipH: chip.getBoundingClientRect().height,
					vhVar: h.style.getPropertyValue('--rf-vh'),
				};
			}
			return null;
		});
		check('coarse panel Close is at least 44px tall', !!sizes && sizes.closeH >= 44, JSON.stringify(sizes));
		check('coarse category chips are at least 32px tall', !!sizes && sizes.chipH >= 32, JSON.stringify(sizes));
		check('the panel height tracks the visual viewport var', !!sizes && /px$/.test(sizes.vhVar), JSON.stringify(sizes));
		await page.keyboard.press('Escape');

		// --- 3: popover cap + visual-viewport placement + no touch autofocus ---
		await chordOpen('#c1');
		const capInfo = await page.evaluate(`(() => { const p = ${POP};
			const ta = p.querySelector('.rf-popover-ta');
			return {
				maxH: parseFloat(getComputedStyle(p).maxHeight),
				focused: p.getRootNode().activeElement === ta,
				bottom: p.getBoundingClientRect().bottom,
			}; })()`);
		check('coarse popover max-height is capped near 60dvh', capInfo.maxH > 0 && capInfo.maxH <= 510, JSON.stringify(capInfo));
		check('no textarea autofocus on a coarse pointer', capInfo.focused === false, JSON.stringify(capInfo));
		await page.evaluate(() => {
			Object.defineProperty(window.visualViewport, 'height', { value: 700, configurable: true });
			window.visualViewport.dispatchEvent(new Event('resize'));
		});
		await delay(400);
		const vvBottom = await page.evaluate(`(() => { const p = ${POP}; return p ? p.getBoundingClientRect().bottom : null; })()`);
		check('placement honours a shrunken visual viewport (keyboard case)', vvBottom !== null && vvBottom <= 693, String(vvBottom));
		await page.evaluate(() => { delete window.visualViewport.height; });
		await page.keyboard.press('Escape');
		await waitForPopoverGone(page);

		// --- 4: dirty Cancel needs a second tap on coarse ---
		await chordOpen('#c1');
		await page.evaluate(`(() => { ${POP}.querySelector('.rf-popover-ta').value = 'draft words'; })()`);
		await page.evaluate(`(() => { ${POP}.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await delay(200);
		const armedState = await page.evaluate(`(() => { const p = ${POP};
			const b = p?.querySelector('.rf-actions .rf-btn');
			return { open: !!p, armed: !!b?.classList.contains('rf-btn-armed'), label: b?.textContent }; })()`);
		check('first Cancel tap on a dirty coarse draft only arms', armedState.open && armedState.armed, JSON.stringify(armedState));
		await page.evaluate(`(() => { ${POP}.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);
		check('second Cancel tap discards the dirty draft', true, '');

		// --- 5: annotate aim mode from the panel empty state ---
		await page.evaluate(() => { window.__SCOPE_FEEDBACK_API__.clear(); window.__SCOPE_FEEDBACK_API__.openPanel(); });
		await waitFor(page, PANEL_OPEN, { description: 'panel open for aim mode' });
		const aimBtn = await page.evaluate(() => {
			for (const h of document.querySelectorAll('[data-rf-chrome]')) {
				const b = [...(h.shadowRoot?.querySelectorAll('.rf-empty button') || [])].find(x => x.textContent === 'Add feedback');
				if (b) return true;
			}
			return false;
		});
		check('the coarse panel empty state offers Add feedback (aim mode)', aimBtn, '');
		await page.evaluate(() => {
			for (const h of document.querySelectorAll('[data-rf-chrome]')) {
				const b = [...(h.shadowRoot?.querySelectorAll('.rf-empty button') || [])].find(x => x.textContent === 'Add feedback');
				if (b) { b.click(); return; }
			}
		});
		await waitFor(page, `(() => { for (const h of document.querySelectorAll('[data-rf-chrome]')) if (h.shadowRoot?.querySelector('.rf-banner')) return true; return false; })()`, { description: 'aim banner' });
		check('aim mode closes the panel and shows the banner', !(await page.evaluate(PANEL_OPEN)), '');
		await chordClick('#c2');
		await delay(250);
		const afterFirstTap = await page.evaluate(`!!(${POP})`);
		check('first coarse pick tap only previews (no popover yet)', afterFirstTap === false, '');
		await chordClick('#c2');
		await waitForPopover(page);
		check('second coarse pick tap on the same element opens the editor', true, '');
		await page.keyboard.press('Escape');
		await waitForPopoverGone(page);

		// --- 6: long-press hold preview (fine pointer, synthetic touch) ---
		await boot(false);
		const box = await page.$eval('#c1', el => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
		await page.evaluate((pt) => {
			const el = document.getElementById('c1');
			const t = new Touch({ identifier: 11, target: el, clientX: pt.x, clientY: pt.y });
			el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t] }));
		}, box);
		await delay(380);
		const preview = await page.evaluate(() => {
			for (const h of document.querySelectorAll('[data-rf-chrome]')) {
				const o = h.shadowRoot?.querySelector('.rf-outline');
				if (o) return { display: getComputedStyle(o).display, w: o.getBoundingClientRect().width };
			}
			return null;
		});
		check('a pending long-press previews the target outline before committing', !!preview && preview.display !== 'none' && preview.w > 0, JSON.stringify(preview));
		await page.evaluate((pt) => {
			const el = document.getElementById('c1');
			const t = new Touch({ identifier: 11, target: el, clientX: pt.x + 60, clientY: pt.y });
			el.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t] }));
			el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [] }));
		}, box);
		await delay(200);
		const afterCancel = await page.evaluate(() => {
			let outlineDisplay = null;
			for (const h of document.querySelectorAll('[data-rf-chrome]')) {
				const o = h.shadowRoot?.querySelector('.rf-outline');
				if (o) outlineDisplay = getComputedStyle(o).display;
			}
			return { outlineDisplay, popover: [...document.querySelectorAll('[data-rf-chrome]')].some(h => h.shadowRoot?.querySelector('.rf-popover')) };
		});
		check('dragging off during the hold cancels preview and editor', (afterCancel.outlineDisplay === 'none' || afterCancel.outlineDisplay === null) && afterCancel.popover === false, JSON.stringify(afterCancel));

		await setCoarse(false);
		await cdp.detach().catch(() => {});
		return finish();
	});
};
