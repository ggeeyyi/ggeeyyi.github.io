(() => {
  'use strict';
  const $ = (s) => document.getElementById(s),
    all = (s) => Array.from(document.querySelectorAll(s));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
    snap = (x, a, b) => clamp(Math.round(x), a, b);
  const on = (id, fn) => $(id).addEventListener('click', fn);
  const iconPaths = {
    undo: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 6 6v2',
    redo: 'M15 5l5 5-5 5M20 10H10a6 6 0 0 0-6 6v2',
    check: 'M3 12l6 6L21 6',
    import: 'M12 16V3m-5 8 5 5 5-5M4 15v5h16v-5',
    export: 'M12 16V3M7 8l5-5 5 5M4 15v5h16v-5',
    home: 'M5 5v14M19 5 8 12l11 7Z',
    prev: 'M5 6v12M18 5l-8 7 8 7',
    next: 'M19 6v12M6 5l8 7-8 7',
    play: 'M6 4V20L20 12Z',
    pause: 'M6.5 4h3v16h-3ZM14.5 4h3v16h-3Z',
    loop: 'M4 11V9a3 3 0 0 1 3-3h13m-3-3 3 3-3 3M20 13v2a3 3 0 0 1-3 3H4m3 3-3-3 3-3',
    volume: 'M3 9h4l5-4v14l-5-4H3ZM16 9a5 5 0 0 1 0 6M19 5a10 10 0 0 1 0 14',
    mute: 'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
    expand: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
    graph: 'M3 18c10 0 8-12 18-12M3 15v6m18-18v6',
    diamondPlus: 'M13 3l-1-1L2 12l10 10 10-10-1-1M13 7h9m-4.5-4.5v9',
    reset: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
    left: 'M15 6l-6 6 6 6',
    right: 'M9 6l6 6-6 6',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
    plus: 'M12 5v14M5 12h14',
    close: 'M6 6l12 12M18 6 6 18',
    trash: 'M4 6h16M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7',
    image: 'M3 4h18v16H3ZM3 17l6-6 5 5 3-3 4 4M17 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
    movie: 'M3 4h18v16H3ZM3 9h18M10 4 7 9m10-5-3 5',
    file: 'M6 3h8l5 5v13H6ZM14 3v6h5M9 13h7m-7 4h5',
  };
  function icon(name) {
    return (
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
      iconPaths[name] +
      '" fill="' +
      (['play', 'pause'].includes(name) ? 'currentColor' : 'none') +
      '"/></svg>'
    );
  }
  all('[data-i]').forEach((el) => {
    el.innerHTML = icon(el.dataset.i);
    if (el.title) el.setAttribute('aria-label', el.title);
  });
  function mark(attr, value) {
    for (const b of all('[data-' + attr + ']'))
      b.setAttribute('aria-pressed', String(b.dataset[attr] === String(value)));
  }
  const timecode = (f) =>
    [Math.floor(f / 1440), Math.floor(f / 24) % 60, f % 24].map((n) => ('0' + n).slice(-2)).join(':');
  const seconds = (f) => (f / 24).toFixed(2),
    fps = 24,
    last = 2511,
    OPEN = 384;
  const film = $('film'),
    atlas = $('atlas'),
    preview = $('preview'),
    ctx = preview.getContext('2d');
  const storageKey = 'nanolize.rally.cut.v1',
    defaultsKey = storageKey + '.defaults',
    defaultsVersion = 'B-soft-1',
    names = ['拉开', '展开', '回拉', '收起'];
  const defaults = {
    opacity: 100,
    light: 100,
    contrast: 100,
    gap: 16,
    line: 2,
    radius: 19,
    handle: true,
    labels: true,
  };
  const ranges = {
    opacity: [0, 100],
    light: [50, 150],
    contrast: [50, 150],
    gap: [0, 64],
    line: [0, 10],
    radius: [8, 42],
  };
  function preset(s) {
    return {
      keys: [s, s * 2, s * 2 + 1, s * 3 + 1].map((t, i) => ({
        id: 'p' + i,
        frame: t * 24,
        value: [0, 100, 100, 0][i],
      })),
      look: { ...defaults },
      ease: s === 5 ? 'soft' : 'hand',
    };
  }
  const blank = () => ({
    version: 1,
    active: 'B',
    A: preset(3),
    B: preset(5),
    titles: [],
    left: [],
    right: [],
  });
  let doc = blank(),
    frame,
    selected = 'p0',
    titleId = '',
    tab = 'motion',
    scope = 'intro',
    playing = false,
    loop = false,
    render = null;
  let past = [],
    future = [],
    startState = null,
    noticeTimer,
    channel = 'mesh',
    side = 'left',
    lightId = '';
  const cur = () => doc[doc.active],
    keys = () => cur().keys,
    title = () => doc.titles.find((x) => x.id === titleId);
  const nameOf = (k) => names[['p0', 'p1', 'p2', 'p3'].indexOf(k.id)] || '自定义';
  const uid = () => Math.random().toString(36).slice(2, 11);
  function readProject(payload) {
    const v = JSON.parse(payload),
      result = blank();
    function ok(x) {
      if (!x) throw Error('无效的拉力赛工程');
    }
    function num(n, lo, hi) {
      ok(Number.isFinite(n) && n >= lo && n <= hi);
      return n;
    }
    function int(n, lo, hi) {
      ok(Number.isInteger(n));
      return num(n, lo, hi);
    }
    ok(v.version === 1 && ['A', 'B'].includes(v.active));
    result.active = v.active;
    for (const key of ['A', 'B']) {
      const p = v[key];
      ok(['hand', 'linear', 'soft'].includes(p.ease));
      ok(Array.isArray(p.keys) && p.keys.length >= 4 && p.keys.length <= 24);
      let prior = 71,
        core = 0;
      const nodes = p.keys.map((k, i) => {
        const id = ['p0', 'p1', 'p2', 'p3'].includes(k.id) ? k.id : 'k' + i;
        if (id.startsWith('p')) ok(id === 'p' + core++);
        prior = int(k.frame, prior + 1, 384);
        return { id, frame: prior, value: num(k.value, 0, 100) };
      });
      ok(
        core === 4 &&
          nodes[0].id === 'p0' &&
          nodes.at(-1).id === 'p3' &&
          nodes[0].value === 0 &&
          nodes.at(-1).value === 0,
      );
      const look = {};
      for (const [prop, b] of Object.entries(ranges)) look[prop] = num(p.look[prop], ...b);
      for (const prop of ['handle', 'labels']) {
        ok(typeof p.look[prop] === 'boolean');
        look[prop] = p.look[prop];
      }
      result[key] = { keys: nodes, look, ease: p.ease };
    }
    ok(Array.isArray(v.titles) && v.titles.length <= 36);
    result.titles = v.titles.map((t, i) => {
      ok(
        typeof t.copy === 'string' &&
          t.copy.length <= 100 &&
          t.copy.split('\n').length <= 4 &&
          /^#[\da-f]{6}$/i.test(t.color) &&
          typeof t.fade === 'boolean',
      );
      return {
        id: 's' + i,
        copy: t.copy,
        x: num(t.x, 0, 100),
        y: num(t.y, 0, 100),
        size: num(t.size, 18, 90),
        color: t.color,
        fade: t.fade,
        tin: int(t.tin, 0, last),
        tout: int(t.tout, t.tin + 1, last + 1),
      };
    });
    for (const side of ['left', 'right']) {
      let prev = -1;
      const track = v[side] ?? [];
      ok(Array.isArray(track) && track.length <= 120);
      result[side] = track.map((k, i) => {
        prev = int(k.frame, prev + 1, 2439);
        return { id: side + i, frame: prev, value: num(k.value, 0, 100) };
      });
    }
    return result;
  }
  try {
    const old = localStorage.getItem(storageKey);
    if (old) {
      const saved = readProject(old);
      // Both old presets used the hand curve. Switching tabs used to autosave
      // even an otherwise untouched project. Migrate only that exact state.
      const original = blank();
      original.active = saved.active;
      original.B.ease = 'hand';
      if (localStorage.getItem(defaultsKey) === defaultsVersion ||
          JSON.stringify(saved) !== JSON.stringify(original)) {
        doc = saved;
      } else {
        save();
      }
    }
  } catch {}
  frame = doc.active === 'A' ? 108 : 180;
  function notify(msg) {
    clearTimeout(noticeTimer);
    $('notice').textContent = msg;
    $('notice').hidden = false;
    noticeTimer = setTimeout(() => ($('notice').hidden = true), 2900);
  }
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(doc));
      // Explicitly importing the previous defaults is also a valid edit.
      localStorage.setItem(defaultsKey, defaultsVersion);
      $('save').innerHTML = icon('check') + '本地已保存';
    } catch {
      $('save').textContent = '请导出工程保存';
    }
  }
  function begin() {
    if (!startState) startState = JSON.stringify(doc);
  }
  function commit() {
    if (startState && startState !== JSON.stringify(doc)) {
      past.push(startState);
      if (past.length > 100) past.shift();
      future = [];
      save();
    }
    startState = null;
    historyButtons();
  }
  function change(fn) {
    begin();
    fn();
    commit();
    sync();
  }
  function historyButtons() {
    $('undo').disabled = !past.length;
    $('redo').disabled = !future.length;
  }
  function undo(stack, other) {
    commit();
    if (!stack.length) return;
    pause();
    other.push(JSON.stringify(doc));
    doc = JSON.parse(stack.pop());
    if (!keys().some((k) => k.id === selected)) selected = 'p0';
    if (!title()) titleId = doc.titles[0]?.id || '';
    save();
    sync();
  }
  on('undo', () => undo(past, future));
  on('redo', () => undo(future, past));
  function hand(p) {
    return p * (0.4 + p * p * (7.6 + p * (-11.8 + 4.8 * p)));
  }
  function sample(f, mid = false) {
    const p = cur(),
      K = p.keys;
    if (f < K[0].frame || f >= K.at(-1).frame) return 0;
    let k = 1;
    while (K[k].frame <= f) k++;
    const a = K[k - 1],
      b = K[k];
    let u = (f + (mid ? 0.5 : 0) - a.frame) / (b.frame - a.frame);
    if (p.ease === 'hand') u = b.value >= a.value ? hand(u) : 1 - hand(1 - u);
    if (p.ease === 'soft') u = u * u * (3 - 2 * u);
    return clamp(a.value + u * (b.value - a.value), 0, 100);
  }
  function boundary(id) {
    return id === 'p0' || id === 'p3';
  }
  function setKey(id, f, value) {
    const K = keys(),
      i = K.findIndex((k) => k.id === id);
    if (i < 0) return;
    K[i].frame = snap(f, i === 0 ? 72 : K[i - 1].frame + 1, i === K.length - 1 ? 384 : K[i + 1].frame - 1);
    K[i].value = boundary(id) ? 0 : Math.round(clamp(value, 0, 100) * 10) / 10;
    selected = id;
    seek(K[i].frame);
    sync();
  }
  function addKey(value) {
    const K = keys(),
      k = K.find((k) => k.frame === frame);
    if (k) {
      selected = k.id;
      if (value !== undefined && !boundary(k.id)) k.value = value;
      return k;
    }
    if (frame <= K[0].frame || frame >= K.at(-1).frame || K.length >= 24) return;
    const n = { id: 'k' + uid(), frame, value: value ?? Math.round(sample(frame) * 10) / 10 };
    selected = n.id;
    K.push(n);
    K.sort((a, b) => a.frame - b.frame);
    return n;
  }
  function canKey() {
    return frame > keys()[0].frame && frame < keys().at(-1).frame;
  }
  function hitKey() {
    return keys().find((k) => k.frame === frame);
  }
  function selectKey(id) {
    const k = keys().find((x) => x.id === id);
    if (!k) return;
    selected = id;
    switchTab('motion');
    seek(k.frame);
    sync();
  }
  function removeKey(id) {
    if (id.startsWith('p')) return;
    change(() => {
      cur().keys = keys().filter((k) => k.id !== id);
      selected = keys().reduce((a, b) => (Math.abs(a.frame - frame) < Math.abs(b.frame - frame) ? a : b)).id;
    });
  }
  function insert() {
    if (!canKey()) return notify('请将播放头移到拉开与收起之间');
    if (hitKey()) return selectKey(hitKey().id);
    if (keys().length >= 24) return notify('最多添加 24 个关键帧');
    pause();
    switchTab('motion');
    change(() => addKey());
  }
  function lightAt(f, s = side) {
    const K = doc[s];
    if (!K.length || f >= 2440) return 50;
    if (f <= K[0].frame) return K[0].value;
    if (f >= K.at(-1).frame) return K.at(-1).value;
    const i = K.findIndex((k) => k.frame >= f),
      a = K[i - 1],
      b = K[i],
      u = (f - a.frame) / (b.frame - a.frame);
    return a.value + (b.value - a.value) * u * u * (3 - 2 * u);
  }
  function whichTrack(ch) {
    channel = ch;
    $('channel').value = ch;
    if (ch !== 'mesh') side = ch;
    mark('light', side);
    drawTrack();
  }
  function chooseChannel(ch) {
    whichTrack(ch);
    switchTab(ch === 'mesh' ? 'motion' : 'look');
    sync();
  }
  $('channel').onchange = () => chooseChannel($('channel').value);
  for (const b of all('[data-light]')) b.onclick = () => chooseChannel(b.dataset.light);
  function onLight() {
    return doc[side].find((k) => k.frame === frame);
  }
  function lightKey(value) {
    if (frame >= 2440) return;
    const K = doc[side];
    let k = onLight();
    if (!k) {
      if (K.length >= 120) return notify('这条轨道已有 120 个关键帧');
      k = { id: 'b' + uid(), frame, value: lightAt(frame) };
      K.push(k);
      K.sort((a, b) => a.frame - b.frame);
    }
    if (value !== undefined) k.value = clamp(value - 50, 0, 100);
    lightId = k.id;
  }
  function addLight() {
    pause();
    chooseChannel(side);
    change(() => lightKey());
  }
  function delLight() {
    if (!onLight()) return;
    change(() => {
      doc[side] = doc[side].filter((k) => k.frame !== frame);
      lightId = '';
    });
  }
  function jumpLight(dir) {
    const K = doc[side];
    if (!K.length) return;
    const k =
      dir > 0
        ? (K.find((x) => x.frame > frame) ?? K[0])
        : (K.slice()
            .reverse()
            .find((x) => x.frame < frame) ?? K.at(-1));
    lightId = k.id;
    seek(k.frame);
  }
  on('lightPrev', () => jumpLight(-1));
  on('lightNext', () => jumpLight(1));
  on('lightAdd', addLight);
  on('lightDel', delLight);
  on('clearLight', () =>
    change(() => {
      doc[side] = [];
      lightId = '';
    }),
  );
  function moveLight(id, f, v) {
    const K = doc[side],
      i = K.findIndex((k) => k.id === id);
    if (i < 0) return;
    K[i].frame = snap(f, i === 0 ? 0 : K[i - 1].frame + 1, i === K.length - 1 ? 2439 : K[i + 1].frame - 1);
    K[i].value = clamp(v, 0, 100);
    lightId = id;
    seek(K[i].frame);
    sync();
  }
  function keyAction() {
    if (channel === 'mesh') insert();
    else addLight();
  }
  on('add', keyAction);
  const timeline = window.createRallyTimeline($('track'), {
    seek: (f) => seek(f),
    select: (id) => {
      if (channel === 'mesh') selectKey(id);
      else {
        lightId = id;
        switchTab('look');
        seek(doc[side].find((k) => k.id === id).frame);
      }
    },
    move: (...args) => (channel === 'mesh' ? setKey(...args) : moveLight(...args)),
    begin,
    commit,
    sample: (f) => (channel === 'mesh' ? sample(f) : lightAt(f)),
  });
  function drawTrack() {
    timeline.update({
      frame,
      start: 0,
      end: scope === 'intro' ? 384 : last,
      keys: channel === 'mesh' ? keys() : doc[side],
      selected: channel === 'mesh' ? selected : onLight()?.id || lightId,
      light: channel !== 'mesh',
      thumb: scope === 'intro' ? 'media/rain-fine-timeline.jpg?v=rain-fine2' : 'media/rain-fine-fullstrip.jpg?v=rain-fine2',
      titles: doc.titles,
    });
  }
  function tabScope(which) {
    scope = which;
    mark('scope', scope);
    $('duration').textContent = timecode(scope === 'intro' ? 384 : 2512);
    drawTrack();
  }
  for (const btn of all('[data-scope]'))
    btn.onclick = () => {
      pause();
      tabScope(btn.dataset.scope);
      if (scope === 'intro' && frame >= 384) seek(doc.active === 'A' ? 108 : 180);
      sync();
    };
  function switchTab(next) {
    tab = next;
    if (tab === 'motion') whichTrack('mesh');
    else if (tab === 'look') whichTrack(side);
    mark('tab', tab);
    all('.panel').forEach((el) => (el.hidden = el.id !== tab));
    if (tab === 'text' && !title() && doc.titles.length) titleId = doc.titles[0].id;
    syncTitles();
    syncFrame();
  }
  for (const b of all('[data-tab]'))
    b.onclick = () => {
      switchTab(b.dataset.tab);
      document.querySelector('.inspector').scrollTop = 0;
    };
  for (const b of all('[data-preset]'))
    b.onclick = () => {
      const which = b.dataset.preset;
      if (which === doc.active) return;
      pause();
      change(() => {
        doc.active = which;
        selected = 'p0';
        tabScope('intro');
        seek(Math.floor((keys()[0].frame + keys().find((k) => k.id === 'p1').frame) / 2));
      });
    };
  on('reset', () =>
    change(() => {
      doc[doc.active] = preset(doc.active === 'A' ? 3 : 5);
      selected = 'p0';
      seek(doc.active === 'A' ? 108 : 180);
    }),
  );
  on('resetLook', () => change(() => (cur().look = { ...defaults })));
  for (const b of all('[data-ease]')) b.onclick = () => change(() => (cur().ease = b.dataset.ease));
  function stepKey(dir) {
    const K = keys(),
      i = K.findIndex((k) => k.id === selected);
    selectKey(K[(i + dir + K.length) % K.length].id);
  }
  on('keyprev', () => stepKey(-1));
  on('keynext', () => stepKey(1));
  function update(el, value) {
    if (document.activeElement !== el || el.type === 'range') el.value = value;
  }
  let keySig = '';
  function syncRows() {
    const K = keys(),
      sig = K.map((k) => k.id).join('/');
    if (keySig !== sig) {
      keySig = sig;
      $('keyrows').replaceChildren();
      for (const k of K) {
        const row = document.createElement('div');
        row.className = 'keyrow';
        row.dataset.id = k.id;
        row.innerHTML =
          '<button class="keyname">' +
          nameOf(k) +
          '</button><input type="number" aria-label="' +
          nameOf(k) +
          '时间" min="3" max="16" step="0.01"><input type="number" aria-label="' +
          nameOf(k) +
          '进度" min="0" max="100" step="0.1"><button class="icon"></button>';
        const [name, t, v, go] = row.children;
        const id = k.id;
        name.onclick = () => selectKey(id);
        go.title = id.startsWith('p') ? '定位关键帧' : '删除关键帧';
        go.setAttribute('aria-label', go.title);
        go.innerHTML = icon(id.startsWith('p') ? 'right' : 'close');
        go.onclick = () => (id.startsWith('p') ? selectKey(id) : removeKey(id));
        v.disabled = boundary(id);
        if (v.disabled) v.title = '首尾关键帧固定为原画面';
        function inputEdit() {
          const n = keys().find((x) => x.id === id);
          if (n && t.value !== '' && v.value !== '')
            change(() => setKey(id, Number(t.value) * 24, Number(v.value)));
          if (n) {
            t.value = seconds(n.frame);
            v.value = n.value;
          }
        }
        t.onchange = v.onchange = inputEdit;
        $('keyrows').append(row);
      }
    }
    K.forEach((k, i) => {
      const row = $('keyrows').children[i];
      row.classList.toggle('selected', k.id === selected);
      update(row.children[1], seconds(k.frame));
      update(row.children[2], k.value);
    });
    const p = K.filter((k) => k.id.startsWith('p')).map((k) => k.frame);
    const dur = (i) => Number(seconds(p[i + 1] - p[i]));
    $('timing').textContent = '拉开 ' + dur(0) + 's　停留 ' + dur(1) + 's　回拉 ' + dur(2) + 's';
  }
  // All inputs share the undo transaction of a single pointer gesture.
  const controls = {};
  function slider(parent, id, label, lo, hi, fn) {
    const h = document.createElement('label');
    h.className = 'field';
    h.innerHTML =
      '<span>' +
      label +
      '</span><input type="range" min="' +
      lo +
      '" max="' +
      hi +
      '" step="1" aria-label="' +
      label +
      '"><input type="number" min="' +
      lo +
      '" max="' +
      hi +
      '" aria-label="' +
      label +
      '数值">';
    const [, r, n] = h.children;
    r.onpointerdown = () => {
      pause();
      begin();
    };
    r.oninput = () => {
      begin();
      fn(+r.value);
      sync();
    };
    r.onchange = r.onpointerup = r.onpointercancel = r.onblur = commit;
    n.onchange = () => {
      pause();
      if (n.value !== '') change(() => fn(snap(+n.value, lo, hi)));
      n.blur();
      sync();
    };
    controls[id] = (v, enabled = true) => {
      update(r, Math.round(v));
      update(n, Math.round(v));
      r.disabled = n.disabled = !enabled;
      r.style.setProperty('--fill', ((v - lo) / (hi - lo)) * 100 + '%');
    };
    $(parent).append(h);
  }
  for (const [id, label] of Object.entries({
    opacity: '不透明度',
    light: '亮度',
    contrast: '对比度',
    gap: '中间间距',
    line: '分割线宽',
    radius: '滑块大小',
  })) {
    slider(
      ['opacity', 'light', 'contrast'].includes(id) ? 'grade' : 'dividers',
      id,
      label,
      ...ranges[id],
      (v) => {
        cur().look[id] = v;
      },
    );
  }
  slider('lightSlider', 'exposure', '亮度 (%)', 50, 150, (v) => {
    pause();
    whichTrack(side);
    lightKey(v);
  });
  slider('instantSlide', 'current', '线稿占比', 0, 100, (v) => {
    pause();
    addKey(v);
  });
  for (const id of ['handle', 'labels'])
    $(id).onchange = () => change(() => (cur().look[id] = $(id).checked));
  for (const [id, label, a, b] of [
    ['size', '字号', 18, 90],
    ['x', '横向位置', 0, 100],
    ['y', '纵向位置', 0, 100],
  ])
    slider('textSliders', id, label, a, b, (v) => {
      if (title()) title()[id] = v;
    });
  function syncTitles() {
    if (tab !== 'text') return;
    const t = title();
    $('textEdit').hidden = !t;
    $('textHint').hidden = !!doc.titles.length;
    $('titleList').replaceChildren();
    for (const item of doc.titles) {
      const b = document.createElement('button');
      b.setAttribute('aria-pressed', String(t === item));
      b.innerHTML = '<small>' + timecode(item.tin) + '</small><span></span>';
      b.lastChild.textContent = item.copy || '空字幕';
      b.onclick = () => {
        titleId = item.id;
        seek(Math.min(item.tout - 1, item.tin + 8));
        syncTitles();
      };
      $('titleList').append(b);
    }
    if (!t) return;
    update($('copy'), t.copy);
    update($('tin'), seconds(t.tin));
    update($('tout'), seconds(t.tout));
    update($('color'), t.color);
    $('fade').checked = t.fade;
    for (const id of ['x', 'y', 'size']) controls[id](t[id]);
  }
  on('addTitle', () => {
    if (doc.titles.length >= 36) return notify('最多添加 36 条字幕');
    pause();
    change(() => {
      titleId = 's' + uid();
      doc.titles.push({
        id: titleId,
        copy: '输入字幕',
        tin: frame,
        tout: Math.min(last + 1, frame + 72),
        x: 50,
        y: 79,
        size: 40,
        color: '#ffffff',
        fade: true,
      });
    });
    $('copy').focus();
    $('copy').select();
  });
  on('removeTitle', () =>
    change(() => {
      doc.titles = doc.titles.filter((t) => t.id !== titleId);
      titleId = doc.titles[0]?.id || '';
    }),
  );
  for (const id of ['copy', 'color']) {
    $(id).oninput = () => {
      if (title()) {
        begin();
        if (id === 'copy' && $(id).value.split('\n').length > 4) {
          $(id).value = $(id).value.split('\n').slice(0, 4).join('\n');
          notify('每条字幕最多四行');
        }
        title()[id] = $(id).value;
        sync();
      }
    };
    $(id).onchange = $(id).onblur = commit;
  }
  $('fade').onchange = () =>
    change(() => {
      if (title()) title().fade = $('fade').checked;
    });
  for (const id of ['tin', 'tout'])
    $(id).onchange = () => {
      const t = title();
      if (!t) return;
      if ($(id).value)
        change(() => {
          t[id] = snap(+$(id).value * 24, id === 'tin' ? 0 : t.tin + 1, id === 'tin' ? t.tout - 1 : last + 1);
          seek(id === 'tin' ? t.tin : t.tout - 1);
        });
      $(id).value = seconds(t[id]);
    };

  // The exact same compositor is used for playback, snapshots, and frame-accurate encoding.
  let boxes = [];
  function compose(c, f, base, planes) {
    const look = cur().look,
      K = keys(),
      p = sample(f, true) / 100;
    const opening = f < OPEN;
    if (!planes) throw new Error('Missing Rainy source frame ' + f);
    c.save();
    c.imageSmoothingEnabled = true;
    if (opening) {
      const w = 960 - look.gap / 2,
        h = Math.min(540, Math.round((w * 9) / 16 / 2) * 2),
        y = (720 - h) / 2;
      c.fillStyle = '#fff';
      c.fillRect(0, 90, 1920, 540);
      if (look.gap > 1) {
        c.fillStyle = '#ced2d0';
        c.fillRect(959, y, 2, h);
      }
      for (let side = 0; side < 2; side++) {
        const x0 = side ? 1920 - w : 0;
        c.save();
        c.translate(x0, y);
        c.beginPath();
        c.rect(0, 0, w, h);
        c.clip();
        c.drawImage(planes, 960 * side, 0, 960, 540, 0, 0, w, h);
        if (f >= K[0].frame && f < K.at(-1).frame) {
          const x = Math.round(p * w);
          if (x > 0) {
            c.save();
            c.beginPath();
            c.rect(0, 0, x, h);
            c.clip();
            c.globalAlpha = look.opacity / 100;
            if (look.light !== 100 || look.contrast !== 100)
              c.filter = 'brightness(' + look.light + '%) contrast(' + look.contrast + '%)';
            c.drawImage(planes, 960 * side, 540, 960, 540, 0, 0, w, h);
            c.restore();
          }
          if (look.labels) {
            c.save();
            c.fillStyle = '#fff';
            c.font = '500 11px Arial,sans-serif';
            c.shadowColor = '#000';
            c.shadowBlur = 3;
            c.save();
            c.beginPath();
            c.rect(0, 0, x, h);
            c.clip();
            c.fillText('Mesh', 14, 27);
            c.restore();
            c.beginPath();
            c.rect(x, 0, w - x, h);
            c.clip();
            c.textAlign = 'right';
            c.globalAlpha = clamp(Math.min(f + 0.5 - K[0].frame, K.at(-1).frame - f - 0.5) / 8, 0, 1);
            c.fillText('Final render', w - 14, 27);
            c.restore();
          }
          c.globalAlpha = clamp(Math.min(f + 0.5 - K[0].frame, K.at(-1).frame - f - 0.5) / 3, 0, 1);
          c.fillStyle = '#fff';
          c.fillRect(x - look.line / 2, 0, look.line, h);
          if (look.handle) {
            c.translate(x, h / 2);
            const r = look.radius;
            c.beginPath();
            c.arc(0, 0, r, 0, Math.PI * 2);
            c.fill();
            c.lineWidth = 1.5;
            c.lineCap = 'round';
            c.lineJoin = 'round';
            c.strokeStyle = '#151718';
            for (const d of [-1, 1]) {
              c.beginPath();
              c.moveTo(d * 0.1 * r, 0);
              c.lineTo(d * 0.56 * r, 0);
              c.moveTo(d * 0.34 * r, -0.22 * r);
              c.lineTo(d * 0.56 * r, 0);
              c.lineTo(d * 0.34 * r, 0.22 * r);
              c.stroke();
            }
          }
        }
        c.restore();
      }
    } else if (f < 2440) {
      // The top half of the atlas carries the corrected, retimed Rainy view.
      // Where the two views interact, the atlas also has a synchronized
      // replacement for the other side. The 16-frame wipe spans both sides.
      if (f >= 1408 && f < 1424) {
        c.drawImage(planes, 0, 0, 1920, 540, 0, 90, 1920, 540);
      } else {
        c.drawImage(planes, 0, 0, 960, 540, 0, 92, 952, 536);
        const paired = (f >= 510 && f < 567) || (f >= 1278 && f < 1480);
        if (paired) c.drawImage(planes, 960, 0, 960, 540, 968, 92, 952, 536);
        else {
          // The main proxy is 1536 × 576. Normalize the video element or
          // decoded canvas to the original panel coordinates before cropping.
          const half = (base.videoWidth || base.width) / 2;
          c.drawImage(base, half, 0, half, base.videoHeight || base.height, 960, 0, 960, 720);
        }
      }
    }
    if (f < 2440) {
      for (const s of ['left', 'right']) {
        if (!doc[s].length) continue;
        const delta = (lightAt(f, s) - 50) / 100;
        if (Math.abs(delta) < 0.0001) continue;
        const x = s === 'left' ? 0 : 960;
        c.save();
        c.beginPath();
        c.rect(x, 90, 960, 540);
        c.clip();
        c.globalAlpha = Math.abs(delta);
        if (delta < 0) {
          c.fillStyle = '#000';
          c.fillRect(x, 90, 960, 540);
        } else {
          c.globalCompositeOperation = 'lighter';
          c.drawImage(c.canvas, x, 90, 960, 540, x, 90, 960, 540);
        }
        c.restore();
      }
    }
    window.rallyBrand.paint(c, f, base, opening, planes);
    if (c === ctx) boxes = [];
    for (const t of doc.titles) {
      if (f < t.tin || f >= t.tout || !t.copy) continue;
      c.save();
      c.font = '600 ' + t.size + 'px Arial,"PingFang SC","Microsoft YaHei",sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = t.color;
      c.shadowBlur = 8;
      c.shadowColor = '#000d';
      c.shadowOffsetY = 2;
      const lines = t.copy.split('\n').slice(0, 4),
        tw = Math.min(1840, Math.max(...lines.map((s) => c.measureText(s).width))),
        hh = lines.length * t.size * 1.25;
      const cx = clamp(t.x * 19.2, tw / 2 + 16, 1904 - tw / 2),
        cy = clamp(t.y * 7.2, hh / 2 + 12, 708 - hh / 2);
      const speed = Math.min(5, (t.tout - t.tin) / 3);
      if (t.fade) c.globalAlpha = clamp(Math.min(f - t.tin + 1, t.tout - f) / speed, 0, 1);
      lines.forEach((s, i) => c.fillText(s, cx, cy + (i - (lines.length - 1) / 2) * t.size * 1.25, 1840));
      c.restore();
      if (c === ctx) boxes.push({ id: t.id, x: cx, y: cy, w: tw / 2 + 15, h: hh / 2 + 15 });
    }
    c.restore();
  }
  let pendingDraw = 0,
    clock = 0,
    attempt = 0,
    queuedSeek = 0,
    failed = false;
  const stills = {};
  for (const n of [108, 180]) {
    const img = new Image();
    img.onload = draw;
    img.src = 'media/rain-fine-' + n + '.jpg';
    stills[n] = img;
  }
  window.rallyBrand.ready.then(draw).catch(() => {
    failed = true;
    $('loading').hidden=false;
    $('loading').textContent='品牌素材载入失败，请刷新页面。';
  });
  function ready(v) {
    return v.readyState >= 2 && !v.seeking;
  }
  function current(v) {
    return ready(v) && (playing || Math.floor(v.currentTime * fps + 0.00001) === frame);
  }
  function draw() {
    if (pendingDraw) return;
    pendingDraw = requestAnimationFrame(() => {
      pendingDraw = 0;
      const a = current(atlas) ? atlas : stills[frame]?.naturalWidth ? stills[frame] : null;
      if (!window.rallyLoaded || !a || (frame >= OPEN && !current(film))) return;
      if (playing && Math.abs(atlas.currentTime - film.currentTime) > 1.5 / fps) return;
      compose(ctx, frame, film, a);
      if (!failed && current(film) && current(atlas)) $('loading').hidden = true;
    });
  }
  function syncFrame() {
    $('tc').textContent = timecode(frame);
    $('frameNum').textContent = 'F ' + String(frame).padStart(4, '0');
    const v = sample(frame);
    $('pct').textContent = Math.round(channel === 'mesh' ? v : lightAt(frame) + 50) + '%';
    controls.current(v, canKey() && (!!hitKey() || keys().length < 24));
    $('lightAdd').disabled = frame >= 2440 || !!onLight() || doc[side].length >= 120;
    $('lightDel').disabled = !onLight();
    $('lightPrev').disabled = $('lightNext').disabled = $('clearLight').disabled = !doc[side].length;
    controls.exposure(lightAt(frame) + 50, frame < 2440);
    mark('light', side);
    $('add').disabled =
      channel === 'mesh' ? !canKey() || !!hitKey() || keys().length >= 24 : $('lightAdd').disabled;
    $('caption').textContent = canKey()
      ? '拖动画面里的白色滑块，左右画面同步调整。'
      : '在拉开和收起之间调整线稿占比。';
    drawTrack();
    draw();
  }
  function sync() {
    mark('preset', doc.active);
    mark('ease', cur().ease);
    historyButtons();
    syncRows();
    syncTitles();
    for (const opt of Object.keys(ranges)) controls[opt](cur().look[opt]);
    for (const id of ['handle', 'labels']) $(id).checked = cur().look[id];
    syncFrame();
  }
  function align() {
    queuedSeek = 0;
    for (const v of [film, atlas]) {
      if (v.readyState > 0 && Math.abs(v.currentTime * 24 - frame - 0.25) > 0.15)
        v.currentTime = (frame + 0.25) / 24;
    }
    draw();
  }
  function seek(f) {
    pause();
    frame = snap(f, 0, last);
    if (frame > 384 && scope === 'intro') tabScope('full');
    if (!queuedSeek) queuedSeek = requestAnimationFrame(align);
    syncFrame();
  }
  function pause() {
    attempt++;
    playing = false;
    cancelAnimationFrame(clock);
    film.pause();
    atlas.pause();
    atlas.playbackRate = film.playbackRate;
    $('play').innerHTML = icon('play');
  }
  function tick() {
    if (!playing) return;
    const f = Math.floor(film.currentTime * 24 + 0.00001);
    if (f >= (scope === 'intro' ? 384 : 2512) || film.ended) {
      pause();
      if (loop) {
        seek(0);
        play();
      } else seek(scope === 'intro' ? 384 : last);
      return;
    }
    // The film is the clock. A small decode delay on the muted layer must
    // not start a loop of seeks, each one taking longer than a frame.
    if (ready(atlas) && ready(film)) {
      const lag = film.currentTime - atlas.currentTime;
      const clockRate = film.playbackRate;
      const correction = Math.abs(lag) < 0.25 / fps ? 0 : Math.max(-0.09, Math.min(0.09, lag * 2.5));
      const target = Math.max(0.25, clockRate + Math.round(correction * 100) / 100);
      if (Math.abs(lag) > 2.5 / fps) {
        atlas.playbackRate = clockRate;
        atlas.currentTime = film.currentTime;
      } else if (Math.abs(atlas.playbackRate - target) > 0.005) {
        atlas.playbackRate = target;
      }
    }
    if (f !== frame) {
      frame = f;
      syncFrame();
    } else draw();
    clock = requestAnimationFrame(tick);
  }
  async function play() {
    if (playing) {
      pause();
      seek(frame);
      return;
    }
    if (frame >= (scope === 'intro' ? 384 : last)) frame = 0;
    if (queuedSeek) cancelAnimationFrame(queuedSeek);
    align();
    const id = ++attempt;
    $('play').innerHTML = icon('pause');
    playing = true;
    try {
      await Promise.all([film.play(), atlas.play()]);
      if (id !== attempt) return;
      tick();
    } catch (e) {
      if (id === attempt) {
        pause();
        notify('预览未就绪，请稍后重试');
      }
    }
  }
  for (const v of [film, atlas]) {
    v.addEventListener('loadedmetadata', () => {
      if (!playing) align();
    });
    for (const key of ['seeked', 'loadeddata', 'canplay', 'playing']) v.addEventListener(key, draw);
    v.addEventListener('error', () => {
      failed = true;
      $('loading').hidden = false;
      $('loading').textContent = '视频载入失败，请刷新页面或使用支持 H.264 的浏览器';
    });
  }
  on('play', play);
  on('home', () => seek(0));
  on('prev', () => seek(frame - 1));
  on('next', () => seek(frame + 1));
  on('loop', () => {
    loop = !loop;
    $('loop').setAttribute('aria-pressed', String(loop));
  });
  on('sound', () => {
    film.muted = !film.muted;
    $('sound').innerHTML = icon(film.muted ? 'mute' : 'volume');
  });
  $('speed').onchange = () => (film.playbackRate = atlas.playbackRate = +$('speed').value);
  on('tc', () => {
    pause();
    $('seconds').value = seconds(frame);
    $('jump').showModal();
    $('seconds').select();
  });
  $('jump').querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    seek(+$('seconds').value * 24);
    $('jump').close();
  };
  on('full', async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if ($('viewer').requestFullscreen) {
      try {
        await $('viewer').requestFullscreen();
      } catch {
        $('viewer').classList.toggle('large');
      }
    } else $('viewer').classList.toggle('large');
  });
  const point = (e) => {
    const r = preview.getBoundingClientRect();
    return { x: (1920 * (e.clientX - r.left)) / r.width, y: (720 * (e.clientY - r.top)) / r.height };
  };
  function pick(p) {
    const t = boxes
      .slice()
      .reverse()
      .find((b) => Math.abs(p.x - b.x) < b.w && Math.abs(p.y - b.y) < b.h);
    if (t) return { text: t.id, dx: p.x - t.x, dy: p.y - t.y };
    if (!canKey() || (!hitKey() && keys().length >= 24)) return null;
    const w = 960 - cur().look.gap / 2,
      x0 = p.x >= 960 ? 1920 - w : 0;
    if (
      p.y > 90 &&
      p.y < 630 &&
      Math.abs(p.x - x0 - (w * sample(frame, true)) / 100) < Math.max(30, cur().look.radius * 1.35)
    )
      return { x0, w };
    return null;
  }
  let drag = null;
  preview.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const p = point(e),
      h = pick(p);
    if (!h) return;
    e.preventDefault();
    pause();
    drag = { ...h, pointer: e.pointerId };
    preview.setPointerCapture(e.pointerId);
    begin();
    if (h.text) {
      titleId = h.text;
      switchTab('text');
    } else switchTab('motion');
  };
  preview.onpointermove = (e) => {
    const p = point(e);
    if (!drag) {
      const h = pick(p);
      preview.style.cursor = h?.text ? 'move' : h ? 'ew-resize' : 'default';
      return;
    }
    if (e.pointerId !== drag.pointer) return;
    if (drag.text) {
      title().x = snap((p.x - drag.dx) / 19.2, 0, 100);
      title().y = snap((p.y - drag.dy) / 7.2, 0, 100);
    } else addKey(snap(((p.x - drag.x0) / drag.w) * 100, 0, 100));
    sync();
  };
  preview.onlostpointercapture =
    preview.onpointerup =
    preview.onpointercancel =
      (e) => {
        if (drag && e.pointerId === drag.pointer) {
          drag = null;
          commit();
        }
      };
  preview.ondblclick = (e) => {
    if (!pick(point(e))) $('full').click();
  };
  document.addEventListener('keydown', (e) => {
    if ($('out').open || $('jump').open || e.target.matches('input,textarea,select,[contenteditable=true]'))
      return;
    const ctrl = e.metaKey || e.ctrlKey,
      k = e.key.toLowerCase();
    if (ctrl) {
      if (k === 'z' || k === 'y') {
        e.preventDefault();
        $(k === 'y' || e.shiftKey ? 'redo' : 'undo').click();
      }
      return;
    }
    if (k === 'escape') $('viewer').classList.remove('large');
    if (k === ' ' || k === 'arrowright' || k === 'arrowleft' || k === 'home' || k === 'end')
      e.preventDefault();
    if (k === ' ') play();
    if (k === 'arrowleft' || k === 'arrowright')
      seek(frame + (k === 'arrowleft' ? -1 : 1) * (e.shiftKey ? 24 : 1));
    if (k === 'home') seek(0);
    if (k === 'end') seek(scope === 'intro' ? 384 : last);
    if (k === 'k') keyAction();
    if (k === 'm') $('sound').click();
    if (k === 'f') $('full').click();
    if ((k === 'delete' || k === 'backspace') && tab !== 'text') {
      if (channel === 'mesh') removeKey(selected);
      else delLight();
    }
  });
  function download(blob, filename) {
    const el = document.createElement('a');
    el.href = URL.createObjectURL(blob);
    el.download = filename;
    document.body.append(el);
    el.click();
    el.remove();
    setTimeout(() => URL.revokeObjectURL(el.href), 60000);
  }
  on('import', () => $('file').click());
  $('file').onchange = async () => {
    const f = $('file').files[0];
    if (!f) return;
    try {
      if (f.size > 256000) throw Error();
      const d = readProject(await f.text());
      pause();
      change(() => {
        doc = d;
        selected = 'p0';
        titleId = doc.titles[0]?.id || '';
        seek(doc.active === 'A' ? 108 : 180);
      });
      notify('工程已导入');
    } catch {
      notify('导入失败，请选择由本编辑器导出的 JSON 工程');
    }
    $('file').value = '';
  };
  let outputFrames = 384;
  function selectOutput(n) {
    outputFrames = n;
    mark('frames', n);
  }
  for (const b of all('[data-frames]')) b.onclick = () => selectOutput(+b.dataset.frames);
  const info = $('exportInfo').textContent,
    progress = document.querySelector('progress');
  on('export', () => {
    pause();
    selectOutput(scope === 'intro' ? 384 : 2512);
    $('exportInfo').textContent = info;
    $('out').showModal();
  });
  all('.close').forEach((b) => (b.onclick = () => b.closest('dialog').close()));
  $('out').onclose = () => render?.abort();
  on('cancel', () => render?.abort());
  async function exportAction(action) {
    const file = 'nano-code2video_' + doc.active;
    if (action === 'project') {
      download(new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }), file + '.json');
      $('out').close();
      return;
    }
    if(!window.rallyLoaded){$('exportInfo').textContent='正在读取品牌素材，请稍后重试。';return;}
    if (action === 'still') {
      if (!current(film) || !current(atlas)) {
        $('exportInfo').textContent = '正在定位画面，请稍后重试。';
        return;
      }
      compose(ctx, frame, film, atlas);
      preview.toBlob((b) => {
        if (b) download(b, file + '_F' + frame + '.png');
      });
      $('out').close();
      return;
    }
    if (render) return;
    render = new AbortController();
    const signal = render.signal;
    $('choices').hidden = true;
    $('rendering').hidden = false;
    $('exportMsg').textContent = '准备视频…';
    progress.value = 0;
    try {
      const { exportMovie } = await import('./rainy-movie.js');
      const result = await exportMovie({
        filmURL: film.src,
        atlasURL: atlas.src,
        frames: outputFrames,
        draw: compose,
        signal,
        onProgress: (v) => {
          progress.value = v;
          $('exportMsg').textContent =
            v < 0.06
              ? '正在读取素材…'
              : '正在导出 ' +
                Math.floor(v * 100) +
                '%　' +
                Math.max(0, Math.min(outputFrames, Math.round(((outputFrames + 1) * (v - 0.06)) / 0.94))) +
                ' / ' +
                outputFrames +
                ' 帧';
        },
      });
      if (!signal.aborted) {
        download(result, file + (outputFrames === 384 ? '_intro' : '_full') + '.mp4');
        $('out').close();
        notify('视频已导出');
      }
    } catch (e) {
      if (signal.aborted) $('exportInfo').textContent = '已取消导出。';
      else {
        console.warn(e);
        $('exportInfo').textContent = /H\.264|decode|codec/i.test(e.message)
          ? '此浏览器无法编解码视频。请使用新版桌面 Chrome 或 Edge。'
          : '无法完成视频导出。请检查网络连接后重试。';
      }
    } finally {
      render = null;
      $('choices').hidden = false;
      $('rendering').hidden = true;
    }
  }
  for (const b of all('[data-out]')) b.onclick = () => exportAction(b.dataset.out);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) pause();
  });
  window.addEventListener('pagehide', () => {
    if (startState) save();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.type === 'number' && !$('jump').open) e.target.blur();
  });
  sync();
  align();
})();
