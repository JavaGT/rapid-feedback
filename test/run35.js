// Terra-approved anchor/drag slices (item 9): a throwing rect getter cannot
// wedge the anchor loop forever (bounded retry, key cleared, wake resets);
// a target ResizeObserver wakes the suspended loop on silent size reflow;
// drag ends cleanly on pointercancel with the grabbing state removed.
const { POP, createReporter, withPage, waitForPopover, waitForPopoverGone } = require('./common');

const delay = (ms) => new Promise(r => setTimeout(r, ms));

module.exports = async function run35() {
	const { check, finish } = createReporter();
	return withPage(async (page, chordClick) => {
		const annot = async (sel) => {
			await page.keyboard.down('Alt');
			await page.keyboard.down('Meta');
			await chordClick(sel);
			await page.keyboard.up('Meta');
			await page.keyboard.up('Alt');
			await waitForPopover(page);
		};
		const popTop = () => page.evaluate(`(() => { const p = ${POP}; return p ? Math.round(p.getBoundingClientRect().top) : null; })()`);

		// --- 1: throwing rect wedges nothing permanently ---
		await annot('#c1');
		await delay(200);
		const top0 = await popTop();
		await page.evaluate(() => {
			const el = document.getElementById('c1');
			el.getBoundingClientRect = () => { throw new Error('hostile rect'); };
		});
		await page.evaluate(() => window.dispatchEvent(new Event('resize')));
		await delay(350);
		await page.evaluate(() => {
			const el = document.getElementById('c1');
			delete el.getBoundingClientRect;
			el.style.transform = 'translateY(30px)';
		});
		await page.evaluate(() => window.dispatchEvent(new Event('resize')));
		await delay(350);
		const top1 = await popTop();
		check('anchor loop recovers after throwing rects and follows again', top1 !== null && top1 >= top0 + 20, JSON.stringify({ top0, top1 }));
		await page.evaluate(() => { document.getElementById('c1').style.transform = ''; });
		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);

		// --- 2: target ResizeObserver wakes the suspended loop ---
		await annot('#c1');
		// .card has a fixed height; dropping it makes height content-driven so
		// a pure childList growth (no attribute mutation) can resize the target.
		await page.evaluate(() => { const el = document.getElementById('c1'); el.style.height = 'auto'; el.style.alignSelf = 'flex-start'; });
		await delay(800); // let the anchor suspend (20 idle frames)
		const beforeGrow = await popTop();
		await page.evaluate(() => {
			const grower = document.createElement('div');
			grower.style.height = '40px';
			document.getElementById('c1').appendChild(grower);
		});
		await delay(400);
		const afterGrow = await popTop();
		check('silent target growth re-places the popover via target ResizeObserver',
			afterGrow !== null && afterGrow >= beforeGrow + 30, JSON.stringify({ beforeGrow, afterGrow }));
		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);

		// --- 3: pointercancel ends the drag cleanly ---
		await annot('#c1');
		const handle = await page.evaluate(`(() => { const p = ${POP}; const r = p.querySelector('.rf-drag-handle').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
		const touchAction = await page.evaluate(`(() => { const p = ${POP}; return getComputedStyle(p.querySelector('.rf-drag-handle')).touchAction; })()`);
		check('drag handle has touch-action:none', touchAction === 'none', String(touchAction));
		await page.mouse.move(handle.x, handle.y);
		await page.mouse.down();
		await page.mouse.move(handle.x + 30, handle.y + 20, { steps: 4 });
		await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true })));
		await delay(200);
		const draggingStuck = await page.evaluate(() => document.documentElement.classList.contains('rf-dragging'));
		const posAtCancel = await page.evaluate(`(() => { const p = ${POP}; const r = p.getBoundingClientRect(); return { x: r.x, y: r.y }; })()`);
		await page.mouse.move(handle.x + 120, handle.y + 90, { steps: 4 });
		await page.mouse.up();
		await delay(200);
		const posAfter = await page.evaluate(`(() => { const p = ${POP}; const r = p.getBoundingClientRect(); return { x: r.x, y: r.y }; })()`);
		check('pointercancel cleans drag state and later moves do not drag',
			!draggingStuck && Math.abs(posAfter.x - posAtCancel.x) <= 1 && Math.abs(posAfter.y - posAtCancel.y) <= 1,
			JSON.stringify({ draggingStuck, posAtCancel, posAfter }));
		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());

		return finish();
	});
};
