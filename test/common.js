const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'rapid-feedback.user.js'), 'utf8');
const BROWSER = process.env.RAPID_FEEDBACK_BROWSER || 'chrome';
if (BROWSER !== 'chrome' && BROWSER !== 'firefox') {
	throw new Error('RAPID_FEEDBACK_BROWSER must be "chrome" or "firefox", got "' + BROWSER + '"');
}
const EXECUTABLE = process.env.RAPID_FEEDBACK_EXECUTABLE || process.env.RAPID_FEEDBACK_CHROME || (BROWSER === 'firefox'
	? '/Applications/Firefox.app/Contents/MacOS/firefox'
	: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
const POP = `(() => { for (const h of [...document.body.children, ...document.documentElement.children]) { const p = h.shadowRoot?.querySelector('.rf-popover'); if (p) return p; } return null; })()`;
// Selection markers live in a shadow root, so count them across all chrome roots.
const MARKERS = `(() => { let n = 0; for (const h of [...document.body.children, ...document.documentElement.children]) n += h.shadowRoot?.querySelectorAll('.rf-marker').length || 0; return n; })()`;
// Shared evaluate snippets and keys: suites used to re-define these verbatim
// per file. HOSTS is the expression every chrome lookup starts from.
const HOSTS = `[...document.body.children, ...document.documentElement.children]`;
const PANEL = `${HOSTS}.find(h => h.shadowRoot?.querySelector('.rf-panel'))?.shadowRoot`;
const FABROOT = `${HOSTS}.find(h => h.shadowRoot?.querySelector('.rf-fab'))?.shadowRoot`;
const FAB = `(() => { for (const h of ${HOSTS}) { const b = h.shadowRoot?.querySelector('.rf-fab'); if (b) return b; } return null; })()`;
const STORAGE_KEY = 'scope_feedback_annotations'; // mirrors STORAGE_KEY in the userscript

function createReporter() {
	const results = [];
	return {
		check(name, cond, detail) {
			results.push({ name, ok: !!cond, detail });
			console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail && !cond ? '\n      ' + detail : ''));
		},
		finish() {
			const fails = results.filter(r => !r.ok);
			console.log('\n' + (results.length - fails.length) + '/' + results.length + ' checks passed');
			return fails.length === 0;
		}
	};
}

async function withPage(run, opts = {}) {
	if (EXECUTABLE.includes('/') && !fs.existsSync(EXECUTABLE)) {
		throw new Error('browser binary not found: ' + EXECUTABLE + ' — set RAPID_FEEDBACK_EXECUTABLE to a ' + BROWSER + ' binary, or RAPID_FEEDBACK_BROWSER=' + BROWSER + ' with it installed');
	}
	const browser = await puppeteer.launch({ browser: BROWSER, executablePath: EXECUTABLE, headless: true, args: BROWSER === 'firefox' ? ['-no-remote'] : ['--no-sandbox'] });
	try {
		const page = await browser.newPage();
		await page.setViewport({ width: 1200, height: 800 });
		page.on('pageerror', e => console.log('PAGEERROR: ' + e.message));
		page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE ERR: ' + m.text()); });
		// The tool now guards dirty drafts with beforeunload; headless navigations
		// must accept that prompt or a reload hangs forever.
		page.on('dialog', d => { d.accept().catch(() => {}); });
		// The userscript closes its shadow roots so host pages can't reach into the
		// feedback UI. Tests introspect that UI, so force roots open in the harness.
		// Runs in every document (including navigations) before page scripts.
		await page.evaluateOnNewDocument(() => {
			const original = Element.prototype.attachShadow;
			Element.prototype.attachShadow = function (init) {
				return original.call(this, { ...init, mode: 'open' });
			};
		});
		// Optional suite-specific new-document setup, registered before the
		// userscript is injected below (run17 suppresses a page popover's
		// toggle events so the layer-change re-raise cannot mask its fix).
		if (opts.onNewDocument) await page.evaluateOnNewDocument(opts.onNewDocument);
		await page.goto('file://' + path.join(__dirname, 'page.html'));
		// The userscript only installs its page-facing test API in harness mode;
		// production pages get no such global (see C01 in the hostile review).
		await page.evaluate(() => { window.__RF_TEST_MODE__ = true; });
		await page.evaluate(SCRIPT);
		const chordClick = async (sel) => {
			const box = await page.$eval(sel, el => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
			await page.mouse.click(box.x, box.y);
		};
		return await run(page, chordClick);
	} finally {
		await browser.close();
	}
}

// Bounded polling replaces guessed sleeps: evaluate `pageExpr` in the page
// until truthy. A timeout throws with the description and last value so a
// stall diagnoses itself instead of silently passing after a fixed nap.
const delay = (ms) => new Promise(r => setTimeout(r, ms));
async function waitFor(page, pageExpr, { timeoutMs = 2000, intervalMs = 25, description } = {}) {
	const deadline = Date.now() + timeoutMs;
	let last;
	while (Date.now() < deadline) {
		last = await page.evaluate(`(() => ${pageExpr})()`);
		if (last) return last;
		await delay(intervalMs);
	}
	throw new Error('waitFor timeout after ' + timeoutMs + 'ms: ' + (description || pageExpr.slice(0, 80)) + ' (last=' + JSON.stringify(last) + ')');
}
const waitForPopover = (page, opts) => waitFor(page, `!!(${POP})`, { description: 'popover open', ...opts });
const waitForPopoverGone = (page, opts) => waitFor(page, `!(${POP})`, { description: 'popover closed', ...opts });

module.exports = { POP, MARKERS, SCRIPT, STORAGE_KEY, HOSTS, PANEL, FABROOT, FAB, delay, createReporter, withPage, waitFor, waitForPopover, waitForPopoverGone };
