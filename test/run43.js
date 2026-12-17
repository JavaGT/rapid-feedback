// Page build/version metadata: <meta name="..."> build stamps (e.g. Scope's
// scope-build-sha) are captured per annotation and exported as Version/Meta
// in Markdown and version/metadata in JSON.
const { POP, createReporter, withPage, waitForPopover, waitForPopoverGone, STORAGE_KEY: KEY } = require('./common');

module.exports = async function run43() {
	const { check, finish } = createReporter();
	return withPage(async (page) => {
		const setMeta = (name, content) => page.evaluate((n, c) => {
			let el = [...document.head.querySelectorAll('meta[name]')].find(m => m.getAttribute('name') === n);
			if (!el) { el = document.createElement('meta'); el.setAttribute('name', n); document.head.appendChild(el); }
			el.setAttribute('content', c);
		}, name, content);
		const removeMeta = (name) => page.evaluate((n) => {
			for (const el of [...document.head.querySelectorAll('meta[name]')]) {
				if (el.getAttribute('name') === n) el.remove();
			}
		}, name);
		const annotate = async (sel, comment) => {
			const b = await page.evaluate((s) => {
				const r = document.querySelector(s).getBoundingClientRect();
				return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
			}, sel);
			await page.keyboard.down('Alt'); await page.keyboard.down('Meta');
			await page.mouse.click(b.x, b.y);
			await page.keyboard.up('Meta'); await page.keyboard.up('Alt');
			await waitForPopover(page);
			await page.evaluate(`(() => { const p = ${POP};
				p.querySelector('.rf-popover-ta').value = ${JSON.stringify(comment)};
				p.querySelector('.rf-btn-primary').click(); })()`);
			await waitForPopoverGone(page);
		};
		const clearAll = () => page.evaluate(() => window.__SCOPE_FEEDBACK_API__.clear());
		const exported = () => page.evaluate(() => {
			const api = window.__SCOPE_FEEDBACK_API__;
			return { md: api.markdown(), json: api.json() };
		});

		const SHA_A = '0123456789abcdef0123456789abcdef01234567';
		const SHA_B = 'abcdef0123456789abcdef0123456789abcdef01';
		await clearAll();
		await setMeta('scope-build-sha', SHA_A);
		await setMeta('generator', 'Scope Test');
		await setMeta('csrf-token', 'SECRET_CSRF_VALUE');
		await setMeta('api-key', 'sk-SECRET_API_KEY_VALUE');
		await annotate('#c1', 'first build note');
		const a = await exported();
		const versionLine = 'Version: commit-' + SHA_A;
		check('markdown carries the build commit as commit-<sha>',
			a.md.includes(versionLine) && a.md.indexOf('Page:') < a.md.indexOf(versionLine) && a.md.indexOf(versionLine) < a.md.indexOf('Legend:'),
			a.md.split('\n').slice(0, 7).join(' | '));
		check('markdown lists non-version page metadata without sensitive metas',
			a.md.includes('Meta: generator=Scope Test') && !a.md.includes('SECRET_CSRF') && !a.md.includes('SECRET_API_KEY'),
			a.md.split('\n').slice(0, 7).join(' | '));
		check('json session carries version and sanitized metadata',
			a.json.session.version === 'commit-' + SHA_A
			&& a.json.session.metadata?.['scope-build-sha'] === SHA_A
			&& a.json.session.metadata?.generator === 'Scope Test'
			&& !('csrf-token' in (a.json.session.metadata || {}))
			&& !('api-key' in (a.json.session.metadata || {})),
			JSON.stringify(a.json.session));
		check('json items carry the captured version and metadata',
			a.json.items[0]?.version === 'commit-' + SHA_A && a.json.items[0]?.metadata?.['scope-build-sha'] === SHA_A,
			JSON.stringify(a.json.items[0]?.version));

		// A row captured on another build keeps its own version; the export
		// lists both instead of stamping every item with the current build.
		await setMeta('scope-build-sha', SHA_B);
		await setMeta('generator', 'Scope Next');
		await annotate('#c2', 'second build note');
		const b = await exported();
		check('markdown states each build when a batch spans builds',
			b.md.includes('Version: commit-' + SHA_A) && b.md.includes('Version: commit-' + SHA_B)
			&& b.md.includes('Meta: generator=Scope Next') && (b.md.match(/Version:/g) || []).length === 2,
			b.md.split('\n').filter(l => l.startsWith('Version:') || l.startsWith('Meta:')).join(' | '));
		check('json session follows the current page while items keep their builds',
			b.json.session.version === 'commit-' + SHA_B
			&& b.json.session.metadata?.['scope-build-sha'] === SHA_B
			&& b.json.items[0]?.version === 'commit-' + SHA_A
			&& b.json.items[1]?.version === 'commit-' + SHA_B
			&& b.json.items[1]?.metadata?.generator === 'Scope Next',
			JSON.stringify({ session: b.json.session.version, items: b.json.items.map(i => i.version) }));

		// Plain version metadata works the same way; secret-shaped names stay out.
		await clearAll();
		await removeMeta('scope-build-sha');
		await removeMeta('generator');
		await setMeta('version', '2.5.0');
		await setMeta('auth-version', 'SECRET_AUTH_VERSION');
		await annotate('#c3', 'version only note');
		const c = await exported();
		check('plain version metadata exports as Version without sensitive names',
			c.md.includes('Version: 2.5.0') && !c.md.includes('SECRET_AUTH_VERSION')
			&& c.json.session.version === '2.5.0' && c.json.session.metadata?.version === '2.5.0'
			&& !('auth-version' in (c.json.session.metadata || {})),
			JSON.stringify(c.json.session));

		// Legacy rows saved before page metadata existed fall back to the live page.
		await page.evaluate((k) => {
			localStorage.setItem(k, JSON.stringify({ schemaVersion: 1, deleted: [], annotations: [{
				id: 'legacy-meta', ts: 100, selector: '#c1', tag: 'div', text: 'First card',
				url: location.href, comment: 'legacy row', category: 'general'
			}] }));
			window.dispatchEvent(new StorageEvent('storage', { key: k }));
		}, KEY);
		const legacy = await exported();
		check('legacy rows without capture-time metadata use the live page version',
			legacy.json.items[0]?.version === '2.5.0' && legacy.md.includes('Version: 2.5.0'),
			legacy.md.split('\n').slice(0, 5).join(' | '));

		// A page with no relevant metadata keeps the old export shape.
		await clearAll();
		await removeMeta('version');
		await removeMeta('auth-version');
		await annotate('#c4', 'no metadata note');
		const d = await exported();
		check('pages without build metadata add no Version line or JSON fields',
			!/^Version:/m.test(d.md) && !('version' in d.json.session) && !('metadata' in d.json.session)
			&& !('version' in d.json.items[0]) && !('metadata' in d.json.items[0]),
			JSON.stringify({ session: Object.keys(d.json.session), item: Object.keys(d.json.items[0]) }));

		return finish();
	});
};

if (require.main === module) module.exports().then(ok => process.exit(ok ? 0 : 1)).catch(e => { console.error(e); process.exit(2); });
