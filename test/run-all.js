const SUITES = [
	['run', require('./run')],
	['run2', require('./run2')],
	['run3', require('./run3')],
	['run4', require('./run4')],
	['run5', require('./run5')],
	['run6', require('./run6')],
	['run7', require('./run7')],
	['run8', require('./run8')],
	['run9', require('./run9')],
	['run10', require('./run10')],
	['run11', require('./run11')],
	['run12', require('./run12')],
	['run13', require('./run13')],
	['run14', require('./run14')],
	['run15', require('./run15')],
	['run16', require('./run16')],
	['run17', require('./run17')],
	['run18', require('./run18')],
	['run19', require('./run19')],
	['run20', require('./run20')],
	['run21', require('./run21')],
	['run22', require('./run22')],
	['run23', require('./run23')],
	['run24', require('./run24')],
	['run25', require('./run25')],
	['run26', require('./run26')],
	['run27', require('./run27')],
	['run28', require('./run28')],
	['run29', require('./run29')],
	['run30', require('./run30')],
	['run31', require('./run31')],
	['run32', require('./run32')],
	['run33', require('./run33')],
	['run34', require('./run34')],
	['run35', require('./run35')],
	['run36', require('./run36')],
	['run37', require('./run37')],
	['run38', require('./run38')],
	['run39', require('./run39')],
	['run40', require('./run40')],
	['run41', require('./run41')],
	['run42', require('./run42')],
];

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
