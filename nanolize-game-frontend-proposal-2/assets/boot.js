/* Which run this page shows. Everything about the game comes from the run's own package under runs/<id>/ : its
   manifest (run.js), its records as events (recording.js), and later the extras of the panels (data/*.js).
   The frontend holds no game. ?run=<id> picks the run (else the first of runs/index.js); ?caps=records|page
   pretends the run gave less. */
document.write('<script src="runs/index.js"><\/script><script src="assets/boot-run.js"><\/script>');
