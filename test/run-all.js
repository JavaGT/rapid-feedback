const SUITE_NAMES = ['run', 'run2', 'run3', 'run4', 'run5', 'run6', 'run7', 'run8', 'run9', 'run10', 'run11', 'run12', 'run13', 'run14', 'run15', 'run16', 'run17', 'run18', 'run19', 'run20', 'run21', 'run22', 'run23', 'run24', 'run25', 'run26', 'run27', 'run28', 'run29', 'run30', 'run31', 'run32', 'run33', 'run34', 'run35', 'run36', 'run37', 'run38', 'run39', 'run40', 'run41', 'run42'];
// One suite failing to LOAD must not hide every later suite (#14, from
// wave-2026-09-10): require lazily per name, keep name/suite alignment.
const SUITES = SUITE_NAMES.map(name => {
	try { return [name, require('./' + name)]; }
	catch (e) { console.error('SUITE FAILED TO LOAD: ' + name + ' \u2014 ' + (e && e.message || e)); return [name, null]; }
});

// Fast smoke tier (A152): the smallest set that catches catastrophic
// breakage — core flow, Firefox click-through regression, modal/keyboard
// contracts, storage/data integrity. The full run remains the gate.
const SMOKE = new Set(['run', 'run9', 'run12', 'run13', 'run27']);

(async () => {
	const smoke = process.argv.includes('--smoke');
	const selected = smoke ? SUITES.filter(([name]) => SMOKE.has(name)) : SUITES;
	const failed = [];
	const times = [];
	let passed = 0;
	for (const [name, suite] of selected) {
		if (!suite) { failed.push(name); console.log('FAIL ' + name + ' — failed to load'); continue; }
		const t0 = Date.now();
		try {
			const ok = await suite();
			const dur = ((Date.now() - t0) / 1000).toFixed(1);
			times.push([name, Number(dur)]);
			if (ok) passed++;
			else failed.push(name);
			console.log((ok ? 'PASS ' : 'FAIL ') + name + ' (' + dur + 's)');
		} catch (e) {
			// Per-suite isolation: one suite's harness error must not abort
			// every later suite (A152 F1). Record and continue.
			const dur = ((Date.now() - t0) / 1000).toFixed(1);
			times.push([name, Number(dur)]);
			failed.push(name);
			console.log('FAIL ' + name + ' (' + dur + 's) — ' + (e && e.message));
		}
	}
	times.sort((a, b) => b[1] - a[1]);
	console.log('\nSlowest: ' + times.slice(0, 5).map(([n, d]) => n + ' ' + d.toFixed(1) + 's').join(', '));
	console.log('\n' + passed + '/' + selected.length + ' suites passed' + (failed.length ? ' — failed: ' + failed.join(', ') : ''));
	process.exit(failed.length === 0 ? 0 : 1);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });
