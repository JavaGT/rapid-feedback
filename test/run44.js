// #92: the editor keeps a persistent outline on the primary target so touch,
// keyboard, and mouse-leave still show what is being annotated.
const { POP, STORAGE_KEY, createReporter, withPage, waitFor, waitForPopover, waitForPopoverGone, SCRIPT, delay } = require('./common');

const OUTLINE = `(() => { for (const h of [...document.body.children, ...document.documentElement.children]) { const o = h.shadowRoot?.querySelector('[data-rf-outline]'); if (o) return o; } return null; })()`;
module.exports = async function run44() {
	const { check, finish } = createReporter();
	return withPage(async (page, chordClick) => {
		const outlineOn = (sel) => page.evaluate((s) => {
			const o = (() => { for (const h of [...document.body.children, ...document.documentElement.children]) { const n = h.shadowRoot?.querySelector('[data-rf-outline]'); if (n) return n; } return null; })();
			const t = document.querySelector(s)?.getBoundingClientRect();
			const r = o?.getBoundingClientRect();
			return {
				present: !!o,
				variant: o?.dataset.rfVariant || null,
				// 2px outside each edge, held inside the viewport where the target is flush with it.
				aligned: !!(t && r
					&& Math.abs(r.top - Math.max(0, t.top - 2)) <= 2
					&& Math.abs(r.left - Math.max(0, t.left - 2)) <= 2
					&& Math.abs(r.right - Math.min(document.documentElement.clientWidth, t.right + 2)) <= 2
					&& Math.abs(r.bottom - Math.min(document.documentElement.clientHeight, t.bottom + 2)) <= 2),
				outline: r ? { top: r.top, left: r.left, width: r.width, height: r.height } : null,
				target: t ? { top: t.top, left: t.left, width: t.width, height: t.height } : null,
			};
		}, sel);
		const annot = async (sel) => {
			await page.keyboard.down('Alt');
			await page.keyboard.down('Meta');
			await chordClick(sel);
			await page.keyboard.up('Meta');
			await page.keyboard.up('Alt');
			await waitForPopover(page);
		};
		const cancel = async () => {
			await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
			await waitForPopoverGone(page);
		};

		// --- 1: chord open keeps the ring after the mouse leaves ---
		await annot('#c1');
		await page.mouse.move(20, 760);
		await delay(120);
		const afterLeave = await outlineOn('#c1');
		check('chord-opened editor keeps the primary outline after the mouse leaves',
			afterLeave.present && afterLeave.variant === 'editing' && afterLeave.aligned, JSON.stringify(afterLeave));
		await cancel();
		const afterClose = await page.evaluate(`!!(${OUTLINE})`);
		check('closing the editor removes the outline', afterClose === false, String(afterClose));

		// --- 2: keyboard entry draws the ring with no hover ---
		await page.evaluate(() => {
			const b = document.createElement('button');
			b.id = 'kbOutline';
			b.textContent = 'Keyboard target';
			document.body.appendChild(b);
			b.focus();
		});
		await page.keyboard.down('Alt');
		await page.keyboard.down('Shift');
		await page.keyboard.press('KeyE');
		await page.keyboard.up('Shift');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		const kb = await outlineOn('#kbOutline');
		check('Alt+Shift+E opens the editor with the focused element outlined',
			kb.present && kb.aligned, JSON.stringify(kb));
		await cancel();

		// --- 3: zoom retarget moves the persistent ring ---
		await annot('#c1');
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-zoom-row button[aria-label="Parent"]').click(); })()`);
		await delay(120);
		const zoomed = await outlineOn('#row');
		check('zooming to the parent moves the persistent outline',
			zoomed.present && zoomed.aligned, JSON.stringify(zoomed));
		await cancel();

		// --- 4: coarse long-press commit keeps the ring ---
		const cdp = await page.target().createCDPSession();
		await page.reload();
		await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'pointer', value: 'coarse' }] });
		await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
		await page.evaluate(() => { window.__RF_TEST_MODE__ = true; });
		await page.evaluate(SCRIPT);
		const box = await page.$eval('#c2', (el) => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
		await page.evaluate((pt) => {
			const el = document.getElementById('c2');
			const t = new Touch({ identifier: 21, target: el, clientX: pt.x, clientY: pt.y });
			el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t] }));
		}, box);
		await delay(620);
		await page.evaluate((pt) => {
			const el = document.getElementById('c2');
			const t = new Touch({ identifier: 21, target: el, clientX: pt.x, clientY: pt.y });
			el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [t] }));
		}, box);
		await waitForPopover(page);
		const held = await outlineOn('#c2');
		check('long-press commit leaves the primary outline on the target',
			held.present && held.aligned, JSON.stringify(held));
		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);

		// --- 5: coarse aim-mode confirm keeps the ring ---
		await page.evaluate(() => { window.__SCOPE_FEEDBACK_API__.clear(); window.__SCOPE_FEEDBACK_API__.openPanel(); });
		await waitFor(page, `(() => { for (const h of document.querySelectorAll('[data-rf-chrome]')) if (h.shadowRoot?.querySelector('.rf-panel')) return true; return false; })()`, { description: 'panel for aim outline' });
		await page.evaluate(() => {
			for (const h of document.querySelectorAll('[data-rf-chrome]')) {
				const b = [...(h.shadowRoot?.querySelectorAll('.rf-empty button') || [])].find((x) => x.textContent === 'Add feedback');
				if (b) { b.click(); return; }
			}
		});
		await waitFor(page, `(() => { for (const h of document.querySelectorAll('[data-rf-chrome]')) if (h.shadowRoot?.querySelector('.rf-banner')) return true; return false; })()`, { description: 'aim banner' });
		await chordClick('#c3');
		await delay(200);
		const preview = await outlineOn('#c3');
		check('first coarse aim tap still previews the outline', preview.present && preview.aligned, JSON.stringify(preview));
		await chordClick('#c3');
		await waitForPopover(page);
		const confirmed = await outlineOn('#c3');
		check('second coarse aim tap keeps the outline while the editor is open',
			confirmed.present && confirmed.aligned, JSON.stringify(confirmed));

		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);

		// --- 6: phone width — toasts stack clear of each other, banner fits (#94, #95) ---
		await page.setViewport({ width: 390, height: 844 });
		await page.reload();
		await page.evaluate(() => { localStorage.clear(); window.__RF_TEST_MODE__ = true; });
		await page.evaluate(SCRIPT); // first coarse load: the wrapped hint toast
		await page.evaluate((k) => window.dispatchEvent(new StorageEvent('storage', { key: k })), STORAGE_KEY);
		const toasts = await page.evaluate(`[...document.querySelectorAll('[data-rf-toast]')].map(h => { const r = h.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, width: r.width }; })`);
		check('a wrapped hint toast uses the phone width and is not overlapped by the next toast',
			toasts.length === 2 && toasts[0].width > 260 && toasts[1].bottom <= toasts[0].top, JSON.stringify(toasts));
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await page.evaluate(`(() => { for (const h of document.querySelectorAll('[data-rf-chrome]')) { const b = [...(h.shadowRoot?.querySelectorAll('.rf-empty button') || [])].find((x) => x.textContent === 'Add feedback'); if (b) b.click(); } })()`);
		const banner = await waitFor(page, `(() => { for (const h of document.querySelectorAll('[data-rf-chrome]')) { const b = h.shadowRoot?.querySelector('.rf-banner'); if (b) { const r = b.getBoundingClientRect(); return { width: r.width, height: r.height, left: r.left }; } } return null; })()`, { description: 'phone banner' });
		check('the coarse aim banner uses the phone width instead of half of it',
			banner.width > 300 && banner.height <= 64 && banner.left >= 8, JSON.stringify(banner));

		await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });
		await cdp.send('Emulation.setEmulatedMedia', { features: [] });
		await cdp.detach().catch(() => {});

		// --- 7: full-bleed target keeps all four sides on screen (#93) ---
		await page.setViewport({ width: 1200, height: 800 });
		await page.reload();
		await page.evaluate(() => { localStorage.clear(); window.__RF_TEST_MODE__ = true; });
		await page.evaluate(SCRIPT);
		await page.evaluate(() => {
			const b = document.createElement('button');
			b.id = 'bleed';
			b.textContent = 'Full bleed';
			b.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;margin:0';
			document.body.appendChild(b);
			b.focus();
		});
		// First surface of the session, so the overlay has no earlier creation to lean on.
		await page.keyboard.down('Alt');
		await page.keyboard.down('Shift');
		await page.keyboard.press('KeyE');
		await page.keyboard.up('Shift');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		await delay(120);
		const bleed = await page.evaluate(`(() => { const r = (${OUTLINE}).getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, vw: document.documentElement.clientWidth, vh: document.documentElement.clientHeight }; })()`);
		check('the ring around a full-bleed target stays on screen',
			bleed.left === 0 && bleed.top === 0 && bleed.right === bleed.vw && bleed.bottom === bleed.vh, JSON.stringify(bleed));
		// Make the ring hit-testable: the topmost box at the editor's centre shows paint order.
		const editorOnTop = await page.evaluate(`(() => { const o = ${OUTLINE}; o.style.pointerEvents = 'auto'; const p = ${POP}; const r = p.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === p.getRootNode().host; })()`);
		check('the editor paints above its own target ring', editorOnTop);
		return finish();
	});
};
if (require.main === module) module.exports().then(ok => process.exit(ok ? 0 : 1)).catch(e => { console.error(e); process.exit(2); });
