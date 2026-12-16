const fs = require('fs');
const path = require('path');
const { POP, createReporter, withPage, waitFor, waitForPopoverGone } = require('./common');

const SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'rapid-feedback.user.js'), 'utf8');

module.exports = async function run() {
	const { check, finish } = createReporter();
	return withPage(async (page) => {
		const pause = (ms) => new Promise(r => setTimeout(r, ms));
		const statusTexts = () => page.evaluate(() => {
			const texts = [];
			for (const h of [...document.body.children, ...document.documentElement.children]) {
				for (const el of h.shadowRoot?.querySelectorAll('[role="status"]') || []) texts.push(el.textContent);
			}
			return texts;
		});

		// Loading a page stays silent: v5.28 removed the first-run toast, so a
		// fresh session must not raise any status surface by itself. An empty
		// store must still not be reported as corrupt.
		const statuses = await statusTexts();
		check('a fresh load raises no status surface', statuses.length === 0, JSON.stringify(statuses));
		check('empty storage is not reported as corrupt', !statuses.some(t => /unreadable/i.test(t)), JSON.stringify(statuses));

		// The FAB is built lazily on first reveal (#62): a fresh load that never
		// reveals it has no chrome host at all. Reveal via the corner hover,
		// then assert host structure against the FAB host as before.
		const bootHosts = await page.evaluate(() => document.querySelectorAll('[data-rf-chrome]').length);
		check('a fresh load builds no FAB host until first reveal', bootHosts === 0, String(bootHosts));
		await page.mouse.move(1190, 790);
		await pause(200);

		// Structural host styles are pinned against page CSS.
		const priorities = await page.evaluate(() => {
			const host = [...document.documentElement.children].find(h => h.hasAttribute?.('data-rf-chrome'));
			if (!host) return null;
			return {
				position: host.style.getPropertyPriority('position'),
				visibility: host.style.getPropertyPriority('visibility'),
				token: typeof window.__RF_BOOT_TOKEN__,
				stamped: host.__rfBootToken === window.__RF_BOOT_TOKEN__,
			};
		});
		check('chrome hosts pinned with !important', priorities?.position === 'important' && priorities?.visibility === 'important', JSON.stringify(priorities));
		check('boot token stamps owned hosts', priorities?.token === 'string' && priorities?.stamped === true, JSON.stringify(priorities));

		// Keyboard-only entry annotates the focused element.
		await page.evaluate(() => {
			const el = document.getElementById('c1');
			el.setAttribute('tabindex', '0');
			el.focus();
		});
		await page.keyboard.down('Alt');
		await page.keyboard.down('Shift');
		await page.keyboard.press('KeyE');
		await page.keyboard.up('Shift');
		await page.keyboard.up('Alt');
		await waitFor(page, `!!(${POP})`, { description: 'keyboard-opened popover' });
		const keyboardState = await page.evaluate(`(() => { const p = ${POP}; return {
			comment: !!p?.querySelector('.rf-popover-ta'),
			role: p?.getAttribute('role'),
			label: p?.getAttribute('aria-label')
		}; })()`);
		check('Alt+Shift+E opens the editor on focus', keyboardState.comment, JSON.stringify(keyboardState));
		check('popover is a labelled dialog', keyboardState.role === 'dialog' && !!keyboardState.label, JSON.stringify(keyboardState));

		// Interactive chrome stays in its own top layer over a page dialog; moving
		// it into the dialog broke viewport-anchored positioning (see run11).
		await page.evaluate(() => {
			if (window.__dialogForRf) return;
			const d = document.createElement('dialog');
			d.id = 'rf-modal-test';
			const inner = document.createElement('button');
			inner.id = 'rf-modal-target';
			inner.textContent = 'Inside modal';
			d.appendChild(inner);
			document.body.appendChild(d);
			window.__dialogForRf = d;
			d.showModal();
			inner.focus();
		});
		await page.keyboard.down('Alt');
		await page.keyboard.down('Shift');
		await page.keyboard.press('KeyE');
		await page.keyboard.up('Shift');
		await page.keyboard.up('Alt');
		await pause(150);
		const inModal = await page.evaluate(() => {
			const hosts = [...document.querySelectorAll('[data-rf-chrome]')];
			const p = hosts.find(h => h.shadowRoot?.querySelector('.rf-popover'));
			return { parent: p?.parentElement?.tagName || null, raised: !!p?.matches(':popover-open') };
		});
		check('popover stays in its own top layer over the dialog', inModal.parent === 'HTML' && inModal.raised, JSON.stringify(inModal));
		await page.keyboard.press('Escape');
		await waitForPopoverGone(page);
		await page.evaluate(() => window.__dialogForRf.close());
		await pause(100);
		const after = await page.evaluate(() => {
			const hosts = [...document.querySelectorAll('[data-rf-chrome]')];
			const fab = hosts.find(h => h.shadowRoot?.querySelector('.rf-fab'));
			return { parent: fab?.parentElement?.tagName || null, raised: !!fab?.matches(':popover-open') };
		});
		check('chrome stays in its own top layer after dialog closes', after.parent === 'HTML' && after.raised, JSON.stringify(after));

		// Last: a page-set flag plus a decoy host cannot suppress installation,
		// because ownership is proven by the per-boot token stamped on real hosts.
		await page.evaluate(() => {
			window.__SCOPE_FEEDBACK_LOADED__ = true;
			const decoy = document.createElement('div');
			decoy.setAttribute('data-rf-chrome', '');
			document.body.appendChild(decoy);
			window.__RF_TEST_MODE__ = true;
		});
		await page.evaluate(SCRIPT);
		check('decoy chrome cannot brick re-injection', await page.evaluate(() => !!window.__SCOPE_FEEDBACK_API__));

		return finish();
	});
};
