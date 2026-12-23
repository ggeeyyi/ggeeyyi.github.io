(function () {
  'use strict'
  var root = document.getElementById('dsky')
  if (!root || root.getAttribute('data-ready')) return
  root.setAttribute('data-ready', '1')

  var SEG = {
    '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc',
    '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg'
  }
  var SHAPES = {
    a: '3,3 5,1 15,1 17,3 15,5 5,5',
    g: '3,17 5,15 15,15 17,17 15,19 5,19',
    d: '3,31 5,29 15,29 17,31 15,33 5,33',
    f: '2,4 4,6 4,14 2,16 0,14 0,6',
    b: '18,4 20,6 20,14 18,16 16,14 16,6',
    e: '2,18 4,20 4,28 2,30 0,28 0,20',
    c: '18,18 20,20 20,28 18,30 16,28 16,20'
  }
  var BLANK = ['', '', '']

  // Film times in seconds, (one-based frame - 1) / 24
  var SCENES = [
    {
      tab: '1202 in Program 63',
      time: 137.58,
      base: { prog: '63', verb: '16', noun: '68', rows: ['+00457', '+03 12', '-02884'], alarm: false },
      idle: {
        title: 'Braking in Program 63',
        text: 'Five minutes into the descent burn the computer is flying Eagle. Verb 16 Noun 68 keeps three numbers on watch, among them the gap between radar height and computed height. Row values here are reconstructed from flight logs.'
      },
      steps: [
        { chip: 'PROG', t: 138.38, set: { verb: '06', noun: '63', rows: BLANK, alarm: true },
          title: 'Program alarm',
          text: 'The yellow PROG lamp lights at 102:38:22 mission time. In the film, the three registers go dark. The lamp gives no reason. Someone has to ask. Press VERB.' },
        { key: 'VERB', chip: 'VERB', t: 139.33, set: { verb: '' },
          title: 'Verb is the action',
          text: 'The verb digits clear and wait. A verb tells the computer what to do.' },
        { key: '5', chip: '5', t: 140.04, set: { verb: '5 ' },
          title: 'Verb 05',
          text: 'Show data in octal across all three registers. The film shows a single 5 pressed.' },
        { key: 'NOUN', chip: 'NOUN', t: 140.79, set: { noun: '' },
          title: 'Noun is the data',
          text: 'The noun digits clear. A noun names what the verb should act on.' },
        { key: '9', chip: '9', t: 141.54, set: { noun: '9 ' },
          title: 'Noun 09',
          text: 'The alarm store. It holds the codes raised since the last reset.' },
        { key: 'ENTR', chip: 'ENTR', t: 142.25, set: { verb: '05', noun: '09' },
          title: 'Enter',
          text: 'ENTR runs the request. The display settles on 05 and 09 and the answer takes about a second to arrive.' },
        { auto: 1200, chip: '01202', t: 143.46, set: { rows: ['01202', '00000', '00000'] },
          title: 'Alarm 1202',
          text: 'Executive overflow. The computer was handed more jobs than it had core sets to hold, so it dropped the least urgent, restarted and kept guiding. Still in Program 63, engine still burning. Houston answered go.' }
      ],
      foot: 'The complete command is VERB 05 NOUN 09 ENTR. The film skips the zero keys. The two lower rows are reconstructed.'
    },
    {
      tab: '1201 in Program 64',
      time: 160.25,
      base: { prog: '64', verb: '06', noun: '64', rows: ['   54', '-00720', '+03000'], alarm: false },
      idle: {
        title: 'Approach in Program 64',
        text: 'Four minutes later Eagle has pitched over and the crew can see the site. Noun 64 shows the landing sight angle, sink rate and height.'
      },
      steps: [
        { chip: 'PROG', t: 161.71, set: { verb: '06', noun: '64', rows: BLANK, alarm: true },
          title: 'Program alarm again',
          text: 'PROG lights at 102:42:18, ten seconds after go for landing. Same question, same keys. Press VERB.' },
        { key: 'VERB', chip: 'VERB', t: 161.83, set: { verb: '' },
          title: 'Verb is the action',
          text: 'The verb digits clear and wait.' },
        { key: '5', chip: '5', t: 162.08, set: { verb: '05' },
          title: 'Verb 05',
          text: 'Display in octal. In this pass the film display fills in 05 at once.' },
        { key: 'NOUN', chip: 'NOUN', t: 162.33, set: { noun: '' },
          title: 'Noun is the data',
          text: 'The noun digits clear.' },
        { key: '9', chip: '9', t: 162.63, set: { noun: '09' },
          title: 'Noun 09',
          text: 'The alarm store once more.' },
        { key: 'ENTR', chip: 'ENTR', t: 162.92, set: {},
          title: 'Enter',
          text: 'ENTR runs the request.' },
        { auto: 700, chip: '01201', t: 162.96, set: { rows: ['01201', '00000', '00000'] },
          title: 'Alarm 1201',
          text: 'For 1201 the computer ran out of the larger work areas used for vector arithmetic. Same cause, same recovery. Houston cleared it within seconds as the same type.' }
      ],
      foot: 'In the film this whole query passes in a little over a second. The pacing here is slowed so each press can be read.'
    }
  ]

  var KEYINFO = {
    VERB: 'VERB opens the two verb digits. A verb is the action.',
    NOUN: 'NOUN opens the two noun digits. A noun is the data.',
    ENTR: 'ENTR runs whatever has been keyed.',
    RSET: 'RSET puts the lamp out once the cause is understood. The film cuts away before that.',
    CLR: 'CLR wipes a register that is being loaded.',
    PRO: 'PRO tells the computer to proceed.',
    'KEY REL': 'KEY REL hands the display back to the running program.',
    '+': 'Signs lead decimal data. Alarm codes are octal and carry no sign.',
    '-': 'Signs lead decimal data. Alarm codes are octal and carry no sign.'
  }

  var LAMPS_L = ['UPLINK ACTY', 'NO ATT', 'STBY', 'KEY REL', 'OPR ERR', '', '']
  var LAMPS_R = ['TEMP', 'GIMBAL LOCK', 'PROG', 'RESTART', 'TRACKER', 'ALT', 'VEL']
  var MAIN = [['+', '7', '8', '9', 'CLR'], ['-', '4', '5', '6', 'PRO'], ['0', '1', '2', '3', 'KEY REL']]

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;') }

  function digitSvg() {
    var h = '<svg class="dk-digit" viewBox="-1 0 22 34" aria-hidden="true">'
    for (var k in SHAPES) h += '<polygon data-s="' + k + '" points="' + SHAPES[k] + '"/>'
    return h + '</svg>'
  }
  function signSvg() {
    return '<svg class="dk-sign" viewBox="0 0 14 34" aria-hidden="true">' +
      '<rect data-s="h" x="1" y="15.2" width="12" height="3.6" rx="1"/>' +
      '<rect data-s="v" x="5.2" y="11" width="3.6" height="12" rx="1"/></svg>'
  }
  function pair(id, label) {
    return '<div class="dk-pair"><span class="dk-tag">' + label + '</span>' +
      '<div class="dk-digits" data-f="' + id + '">' + digitSvg() + digitSvg() + '</div></div>'
  }
  function lampHtml(list, yellowFrom) {
    return list.map(function (t, i) {
      var cls = 'dk-lamp' + (i >= yellowFrom ? ' dk-warm' : '') + (t === 'PROG' ? ' dk-prog' : '')
      return '<span class="' + cls + '">' + esc(t).replace(' ', '<br>') + '</span>'
    }).join('')
  }
  function keyHtml(label, extra) {
    var word = label.length > 1
    var face = label === '-' ? '\u2212' : esc(label).replace(' ', '<br>')
    var name = label === '+' ? 'plus' : label === '-' ? 'minus' : label
    return '<button type="button" class="dk-key' + (word ? ' dk-word' : '') + (extra ? ' ' + extra : '') +
      '" data-key="' + label + '" aria-label="' + name + '"><span>' + face + '</span></button>'
  }

  var keys = keyHtml('VERB', 'dk-side dk-s1') + keyHtml('NOUN', 'dk-side dk-s2')
  MAIN.forEach(function (row, r) {
    row.forEach(function (k, c) {
      keys += keyHtml(k, 'dk-r' + (r + 1) + ' dk-c' + (c + 2))
    })
  })
  keys += keyHtml('ENTR', 'dk-side dk-s3') + keyHtml('RSET', 'dk-side dk-s4')

  var rowsHtml = ''
  for (var r = 0; r < 3; r++) {
    rowsHtml += '<div class="dk-row" data-f="r' + r + '">' + signSvg() +
      digitSvg() + digitSvg() + digitSvg() + digitSvg() + digitSvg() + '</div>'
  }

  root.innerHTML =
    '<div class="dk-wrap">' +
      '<div class="dk-unit">' +
        '<div class="dk-plate" role="group" aria-label="Display and keyboard, guided reconstruction">' +
          '<i class="dk-screw dk-a"></i><i class="dk-screw dk-b"></i><i class="dk-screw dk-c"></i><i class="dk-screw dk-d"></i>' +
          '<div class="dk-top">' +
            '<div class="dk-lamps" aria-hidden="true">' +
              '<div class="dk-col">' + lampHtml(LAMPS_L, 99) + '</div>' +
              '<div class="dk-col">' + lampHtml(LAMPS_R, 0) + '</div>' +
            '</div>' +
            '<div class="dk-glass"><div class="dk-screen" aria-hidden="true">' +
              '<div class="dk-line2"><span class="dk-acty">COMP<br>ACTY</span>' + pair('prog', 'PROG') + '</div>' +
              '<div class="dk-line2">' + pair('verb', 'VERB') + pair('noun', 'NOUN') + '</div>' +
              rowsHtml +
            '</div></div>' +
          '</div>' +
          '<div class="dk-pad">' + keys + '</div>' +
        '</div>' +
        '<p class="dk-read" aria-live="polite"></p>' +
      '</div>' +
      '<div class="dk-guide">' +
        '<p class="dk-lede">Choose an alarm, press Start, then tap the highlighted keys. You can also play the sequence automatically.</p>' +
        '<div class="dk-tabs" role="group" aria-label="Moment in the film"></div>' +
        '<ol class="dk-steps"></ol>' +
        '<div class="dk-help" aria-live="polite"><h3></h3><p class="dk-text"></p><p class="dk-note"></p></div>' +
        '<div class="dk-ctl">' +
          '<button type="button" class="dk-btn dk-go"></button>' +
          '<button type="button" class="dk-btn dk-reset">Reset</button>' +
          '<button type="button" class="dk-film"><img src="assets/key/dsky.webp" alt="" loading="lazy">' +
            '<span><b>Watch in the film</b><small></small></span></button>' +
        '</div>' +
        '<dl class="dk-codes">' +
          '<div><dt>1202</dt><dd>No free core sets. Too many jobs open at once.</dd></div>' +
          '<div><dt>1201</dt><dd>No free vector areas. The larger work spaces ran out.</dd></div>' +
        '</dl>' +
        '<p class="dk-why">Both had one cause. Out-of-phase reference voltages made the rendezvous radar flood the computer with spurious interrupts, taking more than a tenth of its time. Restart protection kept guidance intact through five alarms.</p>' +
        '<p class="dk-foot"></p>' +
        '<p class="dk-src">Sources ' +
          '<a href="http://www.ibiblio.org/apollo/Documents/CherryApollo11Exegesis.pdf" target="_blank" rel="noopener">MIT alarm analysis and DSKY log, Aug 1969</a>' +
          '<a href="http://www.ibiblio.org/apollo/Documents/AcElectronicsApollo11.pdf" target="_blank" rel="noopener">AC Electronics Apollo 11 manual, alarm codes</a>' +
          '<a href="https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf" target="_blank" rel="noopener">NASA Apollo 11 mission report \u00a716</a>' +
        '</p>' +
        '<p class="dk-fine">This guided panel follows the film. Select any other key to learn its function.</p>' +
      '</div>' +
    '</div>'

  function $(s) { return root.querySelector(s) }
  var el = {
    plate: $('.dk-plate'), screen: $('.dk-screen'), prog: $('.dk-prog'), tabs: $('.dk-tabs'),
    steps: $('.dk-steps'), title: $('.dk-help h3'), text: $('.dk-text'), note: $('.dk-note'),
    go: $('.dk-go'), reset: $('.dk-reset'), film: $('.dk-film'), filmTime: $('.dk-film small'),
    foot: $('.dk-foot'), read: $('.dk-read'), img: $('.dk-film img')
  }
  el.img.addEventListener('error', function () { el.img.remove() })

  var sc = SCENES[0], cur = {}, pos = 0, playing = false, timers = []

  function later(fn, ms) { timers.push(setTimeout(fn, ms)) }
  function stop() { timers.forEach(clearTimeout); timers = []; el.screen.classList.remove('dk-busy') }
  function clock(t) { var s = Math.floor(t); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2) }

  function setDigit(svg, ch) {
    var on = SEG[ch] || ''
    var p = svg.children
    for (var i = 0; i < p.length; i++) p[i].classList.toggle('on', on.indexOf(p[i].getAttribute('data-s')) >= 0)
  }
  function setPair(id, v) {
    var d = root.querySelectorAll('[data-f="' + id + '"] .dk-digit')
    setDigit(d[0], v.charAt(0)); setDigit(d[1], v.charAt(1))
  }
  function setRow(i, v) {
    var row = root.querySelector('[data-f="r' + i + '"]')
    var sign = ''
    if (v.charAt(0) === '+' || v.charAt(0) === '-') { sign = v.charAt(0); v = v.slice(1) }
    var s = row.querySelector('.dk-sign').children
    s[0].classList.toggle('on', sign !== '')
    s[1].classList.toggle('on', sign === '+')
    var d = row.querySelectorAll('.dk-digit')
    for (var k = 0; k < 5; k++) setDigit(d[k], v.charAt(k))
  }
  function spoken(v) { return v.replace(/ /g, '') || 'blank' }

  function render() {
    setPair('prog', cur.prog); setPair('verb', cur.verb); setPair('noun', cur.noun)
    for (var i = 0; i < 3; i++) setRow(i, cur.rows[i] || '')
    el.prog.classList.toggle('lit', !!cur.alarm)
    el.read.textContent = 'PROG ' + cur.prog + ' \u00b7 VERB ' + spoken(cur.verb) + ' \u00b7 NOUN ' + spoken(cur.noun) +
      (cur.rows[0] ? ' \u00b7 ' + cur.rows[0].replace(/ /g, '') : '') + (cur.alarm ? ' \u00b7 PROG lamp lit' : '')

    var chips = el.steps.children
    for (var c = 0; c < chips.length; c++) {
      chips[c].classList.toggle('done', c < pos)
      chips[c].classList.toggle('now', c === pos - 1)
    }
    var h = pos === 0 ? sc.idle : sc.steps[pos - 1]
    el.title.textContent = h.title
    el.text.textContent = h.text
    el.note.textContent = ''

    var next = sc.steps[pos]
    var hint = !playing && pos > 0 && next && next.key
    var all = root.querySelectorAll('.dk-key')
    for (var k = 0; k < all.length; k++) all[k].classList.toggle('dk-hint', all[k].getAttribute('data-key') === hint)

    var done = pos >= sc.steps.length
    el.go.textContent = playing ? 'Playing' : pos === 0 ? 'Start' : done ? 'Replay' : 'Play the rest'
    el.go.disabled = playing || (!done && pos > 0 && !!next.auto)
    el.reset.disabled = pos === 0 && !playing
  }

  function tap(label) {
    var b = root.querySelector('.dk-key[data-key="' + label + '"]')
    if (!b) return
    b.classList.add('dk-down')
    setTimeout(function () { b.classList.remove('dk-down') }, 170)
  }

  function advance() {
    var s = sc.steps[pos]
    if (!s) return
    for (var k in s.set) cur[k] = s.set[k]
    pos++
    el.screen.classList.remove('dk-busy')
    var next = sc.steps[pos]
    if (!next) playing = false
    else if (next.auto) { el.screen.classList.add('dk-busy'); later(advance, next.auto) }
    else if (playing) later(function () { tap(next.key); advance() }, Math.max(650, (next.t - s.t) * 1500))
    render()
  }

  function reset() {
    stop(); playing = false; pos = 0
    cur = { prog: sc.base.prog, verb: sc.base.verb, noun: sc.base.noun, rows: sc.base.rows, alarm: false }
    render()
  }

  function load(i) {
    sc = SCENES[i]
    el.img.src = i ? 'assets/key/3917.webp' : 'assets/key/dsky.webp'
    var t = el.tabs.children
    for (var k = 0; k < t.length; k++) t[k].setAttribute('aria-pressed', k === i ? 'true' : 'false')
    el.steps.innerHTML = sc.steps.map(function (s) {
      return '<li><b>' + s.chip + '</b><span>' + clock(s.t) + '</span></li>'
    }).join('')
    el.filmTime.textContent = 'from ' + clock(sc.time)
    el.foot.textContent = sc.foot
    reset()
  }

  function press(label) {
    tap(label)
    var next = sc.steps[pos]
    if (pos > 0 && next && next.key === label) { stop(); advance(); return }
    var info = KEYINFO[label] || 'Digits fill whichever field is open.'
    if (pos === 0) info += ' Nothing to ask yet. Press Start and wait for the lamp.'
    else if (next && next.key) info += ' The film shows ' + next.key + ' next.'
    else if (next) info += ' The computer is answering.'
    el.note.textContent = info
  }

  el.tabs.innerHTML = SCENES.map(function (s, i) {
    return '<button type="button" data-i="' + i + '">' + s.tab + '</button>'
  }).join('')
  el.tabs.addEventListener('click', function (e) {
    var b = e.target.closest('button')
    if (b) load(+b.getAttribute('data-i'))
  })
  el.plate.addEventListener('click', function (e) {
    var b = e.target.closest('.dk-key')
    if (b) press(b.getAttribute('data-key'))
  })
  el.plate.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    var k = e.key.toLowerCase()
    var map = { v: 'VERB', n: 'NOUN', e: 'ENTR', r: 'RSET', c: 'CLR', p: 'PRO', '+': '+', '-': '-' }
    var label = /^[0-9]$/.test(k) ? k : map[k]
    if (label) { e.preventDefault(); press(label) }
  })
  el.go.addEventListener('click', function () {
    if (pos === 0) {
      advance()
      if (window.innerWidth < 800) el.plate.scrollIntoView({ block: 'start' })
      return
    }
    if (pos >= sc.steps.length) {
      reset(); playing = true; render()
      later(advance, 700)
      return
    }
    var next = sc.steps[pos]
    if (next.auto) return
    stop(); playing = true; render()
    later(function () { tap(next.key); advance() }, 350)
  })
  el.reset.addEventListener('click', reset)
  el.film.addEventListener('click', function () {
    window.dispatchEvent(new CustomEvent('apollo:play', { detail: { time: sc.time } }))
  })

  // Arriving from the paused film: show the panel as it stood at that second.
  window.addEventListener('apollo:dsky', function (e) {
    var d = e.detail || {}, t = +d.time
    load(SCENES[d.scene] ? +d.scene : 0)
    while (pos < sc.steps.length && sc.steps[pos].t <= t + .001) {
      for (var k in sc.steps[pos].set) cur[k] = sc.steps[pos].set[k]
      pos++
    }
    render()
    var next = sc.steps[pos]
    if (pos > 0 && next && next.auto) { el.screen.classList.add('dk-busy'); later(advance, next.auto) }
  })

  load(0)
})()
