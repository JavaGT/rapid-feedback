// UX stability regressions: the popover must stay on screen and keep its side
// when its own height changes, and focus must never fall to <body> after
// keyboard-driven edits in the selection list, the panel, or Escape handling.
const { POP, createReporter, withPage, waitFor, waitForPopover, waitForPopoverGone } = require('./common');

const KEY = 'scope_feedback_annotations';
const delay = (ms) => new Promise(r => setTimeout(r, ms));
const GEO = `(() => { const p = ${POP}; if (!p) return null;
	const r = p.getBoundingClientRect();
	const t = document.getElementById('c1').getBoundingClientRect();
	const host = p.getRootNode().host;
	const a = host.shadowRoot?.activeElement;
	return { top: r.top, bottom: r.bottom, ih: innerHeight, targetTop: t.top, targetBottom: t.bottom,
		activeCls: a?.className || null, activeText: (a?.textContent || '').trim() }; })()`;
const PANEL_ACTIVE = `(() => { for (const h of [...document.body.children, ...document.documentElement.children]) {
		const l = h.shadowRoot?.querySelector('.rf-panel-list');
		if (l) { const a = h.shadowRoot.activeElement;
			return { tag: a?.tagName || null, cls: a?.className || null, text: (a?.textContent || '').trim(), cards: l.querySelectorAll('.rf-card').length }; }
	} return null; })()`;
const PANEL = `[...document.body.children, ...document.documentElement.children].find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;

module.exports = async function run19() {
	const { check, finish } = createReporter();
	return withPage(async (page, chordClick) => {
		await page.setViewport({ width: 1200, height: 700 });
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
		const geo = () => page.evaluate(GEO);
		const clickTab = (i) => page.evaluate((i) => { const p = (() => { for (const h of [...document.body.children, ...document.documentElement.children]) { const pp = h.shadowRoot?.querySelector('.rf-popover'); if (pp) return pp; } return null; })(); p.querySelectorAll('.rf-tab-btn')[i].click(); }, i);

		// --- A: height growth re-places on the same side, fully on screen ---
		await page.evaluate(() => {
			const spacer = document.createElement('div');
			spacer.style.height = '1600px';
			document.body.prepend(spacer);
			document.getElementById('c1').scrollIntoView({ block: 'end' });
		});
		await delay(150);
		await annot('#c1');
		await delay(200);
		let g = await geo();
		check('opens above a bottom-edge target with room to spare', g && g.bottom <= g.targetTop + 1 && g.bottom <= g.ih + 1, JSON.stringify(g));

		await clickTab(1); // Styles: much taller than Comment
		await delay(300);
		g = await geo();
		check('Styles tab growth keeps the whole popover on screen', g && g.top >= -1 && g.bottom <= g.ih + 1, JSON.stringify(g));

		await page.evaluate(`(() => { const p = ${POP}; [...p.querySelectorAll('.rf-btn-sm')].find(b => b.textContent.includes('Select similar'))?.click(); })()`);
		await delay(300);
		g = await geo();
		check('Select similar growth keeps the whole popover on screen', g && g.top >= -1 && g.bottom <= g.ih + 1, JSON.stringify(g));

		await clickTab(0);
		await delay(300);
		g = await geo();
		check('shrinking back returns to the same (above) side, clear of the target', g && g.bottom <= g.targetTop + 1, JSON.stringify(g));

		// Keyboard delete of a member: focus stays in the selection list.
		await page.evaluate(`(() => { const p = ${POP};
			const rows = [...p.querySelectorAll('.rf-sel-row')];
			[...rows[1].querySelectorAll('.rf-sel-act')].find(b => b.textContent === '×').focus(); })()`);
		await page.keyboard.press('Enter');
		await delay(200);
		g = await geo();
		check('deleting a member by keyboard keeps focus on a row control', g && (g.activeCls || '').includes('rf-sel-act'), JSON.stringify(g));

		// Live style growth must not teleport a below-side popover to above.
		await cancel();
		await page.evaluate(() => {
			const el = document.createElement('div');
			el.id = 'flop';
			el.style.cssText = 'position:fixed;left:100px;top:60px;width:200px;height:50px;background:#ddd;z-index:2147483646';
			document.body.appendChild(el);
		});
		const flopGeo = () => page.evaluate(`(() => { const p = ${POP}; if (!p) return null;
			const r = p.getBoundingClientRect(); const t = document.getElementById('flop').getBoundingClientRect();
			return { top: r.top, bottom: r.bottom, ih: innerHeight, targetTop: t.top, targetBottom: t.bottom }; })()`);
		await annot('#flop');
		await delay(200);
		g = await flopGeo();
		check('opens below a top-edge target', g && g.top >= g.targetBottom - 1, JSON.stringify(g));
		await clickTab(1);
		await page.evaluate(`(() => { const p = ${POP};
			const t = [...p.querySelectorAll('.rf-styles-grid input')].find(i => i.type === 'text');
			t.value = '260px'; t.dispatchEvent(new Event('input', { bubbles: true })); })()`);
		await delay(300);
		g = await flopGeo();
		check('growing the target via a style tweak does not flip the popover above it',
			g && g.top > 8 && g.bottom <= g.ih + 1, JSON.stringify(g));
		await cancel();

		// --- B: first Escape on a dirty draft parks focus on Cancel ---
		await page.evaluate(() => document.getElementById('c2').scrollIntoView({ block: 'center' }));
		await delay(150);
		await annot('#c2');
		await page.keyboard.type('draft text');
		await page.keyboard.press('Escape');
		await delay(200);
		g = await page.evaluate(`(() => { const p = ${POP}; if (!p) return null;
			const a = p.getRootNode().host.shadowRoot?.activeElement;
			return { open: !!p, activeText: (a?.textContent || '').trim() }; })()`);
		check('first Escape keeps the draft and parks focus on Cancel, not <body>',
			g && g.open && g.activeText === 'Cancel', JSON.stringify(g));
		await page.keyboard.press('Escape');
		await waitForPopoverGone(page);
		check('second Escape cancels the dirty draft', true, '');

		// --- C: deleting a panel card by keyboard moves focus to the next card ---
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());
		const now = Date.now();
		await page.evaluate((rows, key) => {
			localStorage.setItem(key, JSON.stringify({ annotations: rows, deleted: [] }));
			window.dispatchEvent(new StorageEvent('storage', { key }));
		}, [
			{ id: 'ux1', ts: now, selector: '#c1', tag: 'div', text: 'First card', url: 'https://elsewhere.test/p', comment: 'one' },
			{ id: 'ux2', ts: now + 1, selector: '#c2', tag: 'div', text: 'Second card', url: 'https://elsewhere.test/p', comment: 'two' },
		], KEY);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await waitFor(page, `(() => { const p = ${PANEL_ACTIVE}; return p && p.cards === 2; })()`, { description: 'two cards seeded' });
		await page.evaluate(`(() => { const panel = ${PANEL};
			panel.querySelector('.rf-card .rf-btn-del').focus(); })()`);
		await page.keyboard.press('Enter'); // first press arms the delete
		await delay(150);
		await page.keyboard.press('Enter'); // second press confirms
		await delay(300);
		let pa = await page.evaluate(PANEL_ACTIVE);
		check('deleting a card by keyboard focuses the next card\'s delete button',
			pa && pa.cards === 1 && pa.tag === 'BUTTON' && (pa.cls || '').includes('rf-btn-del'), JSON.stringify(pa));

		// --- D: submitting a panel-opened popover returns focus to its card ---
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());
		const href = await page.evaluate(() => location.href);
		await page.evaluate((rows, key) => {
			localStorage.setItem(key, JSON.stringify({ annotations: rows, deleted: [] }));
			window.dispatchEvent(new StorageEvent('storage', { key }));
		}, [
			{ id: 'ux3', ts: Date.now(), selector: '#c3', tag: 'div', text: 'Third card', url: href, comment: 'old comment' },
		], KEY);
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.openPanel());
		await waitFor(page, `(() => { const p = ${PANEL_ACTIVE}; return p && p.cards === 1; })()`, { description: 'edit card seeded' });
		await page.evaluate(`(() => { const panel = ${PANEL};
			panel.querySelector('.rf-card .rf-btn-icon:not(.rf-btn-del):not(.rf-btn-revert)').focus(); })()`);
		await page.keyboard.press('Enter');
		await waitForPopover(page);
		await page.keyboard.type('edited comment');
		await page.keyboard.down('Control');
		await page.keyboard.press('Enter');
		await page.keyboard.up('Control');
		await waitForPopoverGone(page);
		await delay(300);
		pa = await page.evaluate(PANEL_ACTIVE);
		check('submitting a panel edit returns focus to the card\'s Edit button',
			pa && pa.tag === 'BUTTON' && pa.text === '✎', JSON.stringify(pa));

		// --- E: keyboard-opened popover restores focus to the page element ---
		await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());
		await page.evaluate(() => {
			window.__SCOPE_FEEDBACK_API__.openPanel();
			const panel = [...document.body.children, ...document.documentElement.children]
				.find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot;
			panel?.querySelector('[aria-label="Close feedback panel"]')?.click();
			const b = document.createElement('button');
			b.id = 'kb1'; b.textContent = 'Keyboard target';
			document.body.appendChild(b);
			b.focus();
		});
		await page.keyboard.down('Alt');
		await page.keyboard.down('Shift');
		await page.keyboard.press('KeyE');
		await page.keyboard.up('Shift');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		await page.keyboard.press('Escape');
		await waitForPopoverGone(page);
		const restored = await page.evaluate(() => document.activeElement?.id || null);
		check('closing a keyboard-opened popover restores focus to the page element', restored === 'kb1', String(restored));

		return finish();
	});
};
