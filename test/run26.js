// Seaglass round-A fixes (2026-12-11): partial member loss while a group
// popover is open re-syncs (no stale rows saved), storage-unavailable boots
// keep working as an honest in-memory session, and invalid style values are
// never recorded as tweaks.
const fs = require('fs');
const path = require('path');
const { POP, createReporter, withPage, waitForPopover, waitForPopoverGone } = require('./common');

const SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'rapid-feedback.user.js'), 'utf8');
const delay = (ms) => new Promise(r => setTimeout(r, ms));

module.exports = async function run26() {
	const { check, finish } = createReporter();
	return withPage(async (page, chordClick) => {
		const chordMulti = async (sels) => {
			await page.keyboard.down('Alt');
			await page.keyboard.down('Meta');
			for (const sel of sels) await chordClick(sel);
			await page.keyboard.up('Meta');
			await page.keyboard.up('Alt');
			await waitForPopover(page);
			await delay(200);
		};
		const submitWith = async (comment) => {
			await page.evaluate((c) => { const p = (() => { for (const h of [...document.body.children, ...document.documentElement.children]) { const pp = h.shadowRoot?.querySelector('.rf-popover'); if (pp) return pp; } return null; })(); p.querySelector('.rf-popover-ta').value = c; p.querySelector('.rf-btn-primary').click(); }, comment);
			await waitForPopoverGone(page);
		};

		// --- 1: non-primary loss re-syncs; saved targets exclude the dead ---
		await chordMulti(['#c1', '#c2', '#c3']);
		await page.evaluate(() => document.getElementById('c2').remove());
		await delay(400);
		let st = await page.evaluate(`(() => { const p = ${POP};
			return { count: p.querySelector('.rf-sel-head span').textContent, rows: p.querySelectorAll('.rf-sel-row').length }; })()`);
		check('removing a non-primary member updates count and rows live', /2 elements/.test(st.count) && st.rows === 2, JSON.stringify(st));
		await submitWith('after loss');
		let ann = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations.at(-1));
		check('saved targets exclude the removed member', ann && ann.targets?.length === 1 && /#c3/.test(ann.targets[0].selector), JSON.stringify(ann && ann.targets));

		// --- 2: primary loss re-seats on a survivor ---
		await chordMulti(['#c1', '#c3', '#c4']);
		await page.evaluate(() => document.getElementById('c1').remove());
		await delay(400);
		st = await page.evaluate(`(() => { const p = ${POP};
			return { title: p.querySelector('.rf-title').textContent, count: p.querySelector('.rf-sel-head span').textContent }; })()`);
		check('removing the primary re-seats the header on a survivor', /Third/.test(st.title) && /2 elements/.test(st.count), JSON.stringify(st));
		await submitWith('primary lost');
		ann = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations.at(-1));
		check('saved primary is the survivor, not the removed element', ann && /#c3/.test(ann.selector), JSON.stringify(ann && ann.selector));

		// --- 3: invalid style values never recorded; valid ones still save ---
		await page.keyboard.down('Alt');
		await page.keyboard.down('Meta');
		await chordClick('#c3');
		await page.keyboard.up('Meta');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		await page.evaluate(`(() => { const p = ${POP}; p.querySelectorAll('.rf-tab-btn')[1].click(); })()`);
		await delay(200);
		const setPadding = (v) => page.evaluate((v) => { const p = (() => { for (const h of [...document.body.children, ...document.documentElement.children]) { const pp = h.shadowRoot?.querySelector('.rf-popover'); if (pp) return pp; } return null; })(); const t = [...p.querySelectorAll('.rf-styles-grid input')].find(i => i.type === 'text'); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, v);
		await setPadding('not-a-length');
		await delay(150);
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-btn-primary').click(); })()`);
		await delay(250);
		const stillOpen = await page.evaluate(`!!(${POP})`);
		check('invalid-only style tweak does not pass the empty-submit guard', stillOpen, '');
		await setPadding('12px');
		await delay(150);
		await page.evaluate(`(() => { const p = ${POP}; p.querySelector('.rf-btn-primary').click(); })()`);
		await waitForPopoverGone(page);
		ann = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations.at(-1));
		check('valid style tweak after the invalid one saves cleanly',
			ann && ann.adjustedStyles && ann.adjustedStyles.padding === '12px', JSON.stringify(ann && ann.adjustedStyles));

		// --- 4: storage-unavailable boot = working in-memory session ---
		await page.evaluateOnNewDocument(() => {
			window.__origGetItem = Storage.prototype.getItem;
			Storage.prototype.getItem = function (k) {
				if (k === 'scope_feedback_annotations') throw new Error('denied');
				return window.__origGetItem.call(this, k);
			};
		});
		await page.reload();
		await page.evaluate(() => { window.__RF_TEST_MODE__ = true; });
		await page.evaluate(SCRIPT);
		await delay(300);
		await page.keyboard.down('Alt');
		await page.keyboard.down('Meta');
		await chordClick('#c1');
		await page.keyboard.up('Meta');
		await page.keyboard.up('Alt');
		await waitForPopover(page);
		await submitWith('in-memory only');
		const memCount = await page.evaluate(() => window.__SCOPE_FEEDBACK_API__.annotations.length);
		check('with storage unavailable, submit keeps the annotation for the session', memCount === 1, String(memCount));
		await page.evaluate(() => { Storage.prototype.getItem = window.__origGetItem; });

		return finish();
	});
};
