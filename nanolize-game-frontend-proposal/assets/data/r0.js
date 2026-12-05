/* r0: which commit of the dry run brings each thing gate r0 asks for (by the beginning of the commit's subject),
   and what R0 builds that no gate reads. Illustrative; a real page reads the files and .nanogame/config.json. */
window.NG.data.r0 = {
  from: { 'DEV_SPEC.md': 'task card:', 'ENV.md': 'nanogame: initialize', docs: 'nanogame: initialize',
    'commands.test': 'skeleton:', 'commands.build': 'skeleton:', 'commands.verify': 'declare commands.verify' },
  built: [{ commit: 'skeleton:', name: 'skeleton', says: 'kernel, page, tests, headless runner' },
    { commit: 'experiment runner:', name: 'experiment runner', says: 'parallel, resumable, frozen copies' }]
};
