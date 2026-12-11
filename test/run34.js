// Terra-approved FAB lifecycle + mobile entry (items 6+10): the FAB guard
// actually guards the host (rebuild after hostile removal), every reveal
// arms the conceal grace, long-press reveals the FAB for touch users, the
// FAB/banner/toast offsets respect safe-area insets, and coarse pointers
// get 16px fields (no iOS focus zoom).
const { POP, createReporter, withPage, waitForPopover, waitForPopoverGone } = require('./common');

const delay = (ms) => new Promise(r => setTimeout(r, ms));
const FAB = `(() => { for (const h of [...document.body.children, ...document.documentElement.children]) { const b = h.shadowRoot?.querySelector('.rf-fab'); if (b) return { btn: b, host: h, root: h.shadowRoot }; } return null; })()`;

module.exports = async function run34() {
	const { check, finish } = createReporter();
	return withPage(async (page, chordClick) => {
		const fabOn = () => page.evaluate(`(() => { const f = ${FAB}; return !!f && f.btn.classList.contains('rf-fab-on'); })()`);

		// --- 1: a removed FAB host is rebuilt on the next reveal ---
		await page.mouse.move(1190, 790);
		await delay(250);
		check('setup: FAB revealed by corner hover', await fabOn(), '');
		await page.evaluate(() => {
			for (const h of [...document.body.children, ...document.documentElement.children]) {
				if (h.shadowRoot?.querySelector('.rf-fab')) { h.remove(); return; }
			}
		});
		await delay(150);
		await page.keyboard.down('Alt');
		await page.keyboard.down('Meta');
		await delay(200);
		await page.keyboard.up('Meta');
		await page.keyboard.up('Alt');
		await delay(200);
		const rebuilt = await page.evaluate(`(() => { const f = ${FAB};
			return !!f && f.host.isConnected && f.btn.classList.contains('rf-fab-on'); })()`);
		check('removed FAB host is rebuilt (connected + revealed) on next chord reveal', rebuilt, '');

		// --- 2: close-fallback reveal arms the grace timer ---
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await delay(250);
		await page.keyboard.press('Escape'); // no predecessor (body focus after chord release)
		await delay(250);
		const focusedAfterClose = await page.evaluate(`(() => { const f = ${FAB}; return !!f && f.root.activeElement === f.btn; })()`);
		await page.mouse.move(400, 300);
		await page.evaluate(() => { const f = (() => { for (const h of [...document.body.children, ...document.documentElement.children]) { const b = h.shadowRoot?.querySelector('.rf-fab'); if (b) return b; } return null; })(); f && f.blur(); });
		await delay(1700);
		const concealedLater = !(await fabOn());
		check('panel-close FAB reveal arms conceal (conceals after blur + grace)',
			focusedAfterClose && concealedLater, JSON.stringify({ focusedAfterClose, concealedLater }));

		// --- 3: safe-area offsets are in the FAB host style ---
		const insetOk = await page.evaluate(() => {
			for (const h of [...document.body.children, ...document.documentElement.children]) {
				if (h.shadowRoot?.querySelector('.rf-fab')) return h.style.bottom.includes('safe-area-inset-bottom') && h.style.right.includes('safe-area-inset-right');
			}
			return false;
		});
		check('FAB host offsets include safe-area insets', insetOk, '');

		// --- 4: long-press reveals the FAB for touch users ---
		const box = await page.$eval('#c1', el => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
		await page.evaluate((pt) => {
			const el = document.getElementById('c1');
			const t = new Touch({ identifier: 7, target: el, clientX: pt.x, clientY: pt.y });
			el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t] }));
		}, box);
		await delay(700);
		await page.evaluate(() => {
			const el = document.getElementById('c1');
			el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [] }));
		});
		await waitForPopover(page);
		check('touch long-press reveals the FAB behind the editor', await fabOn(), '');
		await page.keyboard.press('Escape');
		await waitForPopoverGone(page);

		// --- 5: coarse pointers get 16px fields ---
		const cdp = await page.target().createCDPSession();
		await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'pointer', value: 'coarse' }] });
		await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
		await page.keyboard.down('Alt');
		await page.keyboard.down('Meta');
		await chordClick('#c2');
		await page.keyboard.up('Meta');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		const taSize = await page.evaluate(`(() => { const p = ${POP}; return p ? getComputedStyle(p.querySelector('.rf-popover-ta')).fontSize : null; })()`);
		check('coarse-pointer textarea computes to 16px (no iOS focus zoom)', taSize === '16px', String(taSize));
		await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });
		await cdp.send('Emulation.setEmulatedMedia', { features: [] });
		await cdp.detach().catch(() => {});
		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());

		return finish();
	});
};
