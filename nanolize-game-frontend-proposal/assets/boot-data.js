/* the extras of the eight panels, from the run's package (in a real run: the service reads them from the run's files) */
document.write(['s01', 'r0', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6'].map(m => '<script src="' + window.NG_BASE + 'data/' + m + '.js"><\/script>').join(''));
