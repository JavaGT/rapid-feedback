// Terra-approved modal-honesty + keyboard paths (items 12+5): neither surface
// claims aria-modal (pointer-non-modal by design); pick modes complete from
// the keyboard (focusin preview + Enter confirm through the same
// reject/convert path as a click, without activating the host control);
// member-row focus previews the outline; the drag handle moves with arrows.
const { POP, createReporter, withPage, waitForPopover, waitForPopoverGone } = require('./common');

const delay = (ms) => new Promise(r => setTimeout(r, ms));
const OUTLINE = `(() => { for (const h of [...document.body.children, ...document.documentElement.children]) { const o = h.shadowRoot?.querySelector('[data-rf-outline]'); if (o) return o; } return null; })()`;

module.exports = async function run33() {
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
		await page.evaluate(() => {
			for (const id of ['kbA', 'kbB']) {
				const b = document.createElement('button');
				b.id = id;
				b.textContent = 'Button ' + id;
				document.body.appendChild(b);
			}
			window.__kbClicks = 0;
			document.getElementById('kbA').addEventListener('click', () => { window.__kbClicks++; });
		});

		// --- 1: keyboard pick destination completion (focusable target) ---
		await annot('#c1');
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-dest-btn').click(); })()`);
		await delay(250);
		await page.evaluate(() => document.getElementById('kbA').focus());
		await delay(200);
		const preview = await page.evaluate(`(() => { const o = ${OUTLINE}; return o ? o.dataset.rfVariant : null; })()`);
		check('focusin during pick previews the destination outline', preview === 'dest', String(preview));
		await page.keyboard.press('Enter');
		await delay(300);
		const destState = await page.evaluate(`(() => { const p = ${POP};
			return p ? { destBtn: p.querySelector('.rf-dest-btn').textContent, clicks: window.__kbClicks } : null; })()`);
		check('Enter confirms the focused element as destination without activating it',
			destState && destState.destBtn === 'Change destination' && destState.clicks === 0, JSON.stringify(destState));
		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);

		// --- 2: keyboard member pick: rejection stays, acceptance adds ---
		await page.keyboard.down('Alt');
		await page.keyboard.down('Meta');
		await chordClick('#kbA');
		await page.keyboard.up('Meta');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		await page.evaluate(`(() => { const p = ${POP}; [...p.querySelectorAll('.rf-btn-sm')].find(b => b.textContent.includes('Add element'))?.click(); })()`);
		await delay(250);
		await page.evaluate(() => document.getElementById('kbA').focus());
		await page.keyboard.press('Enter');
		await delay(250);
		const rejected = await page.evaluate(`(() => {
			const banner = [...document.body.children, ...document.documentElement.children].some(h => h.shadowRoot?.querySelector('.rf-banner'));
			return banner; })()`);
		check('Enter on the already-selected member is rejected and pick continues', rejected, '');
		await page.evaluate(() => document.getElementById('kbB').focus());
		await page.keyboard.press('Enter');
		await delay(300);
		const memberState = await page.evaluate(`(() => { const p = ${POP};
			return p ? { rows: p.querySelectorAll('.rf-sel-row').length, count: p.querySelector('.rf-sel-head span').textContent } : null; })()`);
		check('Enter on a new focusable element adds it to the selection', memberState && memberState.rows === 2, JSON.stringify(memberState));

		// --- 3: row focus preview (keyboard equivalent of hover) ---
		await page.evaluate(`(() => { const p = ${POP};
			const rows = [...p.querySelectorAll('.rf-sel-row')];
			rows[1].querySelector('.rf-sel-act').focus(); })()`);
		await delay(200);
		const rowPreview = await page.evaluate(`(() => { const o = ${OUTLINE}; return o ? o.dataset.rfVariant : null; })()`);
		check('focusing a member row button previews that member', rowPreview === 'member', String(rowPreview));
		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);

		// --- 4: banner keyboard cancel ---
		await annot('#c1');
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-dest-btn').click(); })()`);
		await delay(250);
		await page.evaluate(() => {
			for (const h of [...document.body.children, ...document.documentElement.children]) {
				const b = h.shadowRoot?.querySelector('.rf-banner');
				if (b) { b.focus(); return; }
			}
		});
		await page.keyboard.press('Enter');
		await delay(300);
		const afterBannerKey = await page.evaluate(`!!(${POP})`);
		check('Enter on the focused banner cancels the pick and restores the popover', afterBannerKey, '');

		// --- 5: drag handle arrow-key movement persists ---
		const before = await page.evaluate(`(() => { const p = ${POP}; const r = p.getBoundingClientRect(); return { left: r.left, top: r.top }; })()`);
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-drag-handle').focus(); })()`);
		await page.keyboard.press('ArrowRight');
		await page.keyboard.press('ArrowRight');
		await page.keyboard.press('ArrowDown');
		await delay(200);
		const moved = await page.evaluate(`(() => { const p = ${POP}; const r = p.getBoundingClientRect(); return { left: r.left, top: r.top }; })()`);
		check('arrow keys move the popover by the step amounts',
			Math.abs(moved.left - before.left - 16) <= 1 && Math.abs(moved.top - before.top - 8) <= 1, JSON.stringify({ before, moved }));
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-popover-ta').value = 'parked'; p.querySelector('.rf-btn-primary').click(); })()`);
		await waitForPopoverGone(page);
		await annot('#c2');
		const parked = await page.evaluate(`(() => { const p = ${POP}; const r = p.getBoundingClientRect(); return Math.round(r.left); })()`);
		check('dragged offset persists across reopen (not auto-placed at target)', parked < 100, String(parked));
		await page.keyboard.down('Alt');
		await page.keyboard.down('Shift');
		await page.keyboard.press('KeyR');
		await page.keyboard.up('Shift');
		await page.keyboard.up('Alt');
		await delay(250);
		await page.evaluate(`(() => { const p = ${POP}; p?.querySelector('.rf-actions .rf-btn')?.click(); })()`);
		await waitForPopoverGone(page);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());

		return finish();
	});
};
