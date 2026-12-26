/* The last twelve seconds. How much of the picture is showing, and how loud it is, on one line of time. */
(() => {
  'use strict';
  const root = document.querySelector('#ending .en');
  if (!root || !window.frameClip) return;

  const $ = s => root.querySelector(s);
  const FPS = 24;

  /* ending.mp4 opens on film frame 4414, three seconds before the black. LAST is its final frame. */
  const START = 4414, BLACK = 72, LAST = 363;

  /* The level of the effects track in those three seconds, four readings a frame, 0 to z. After that it is empty. */
  const SOUND = 'kzjqnnrrkqylnqxluzpoprmrwvnjnittvnsppvonwwpumwropvpknkntqtuupsuuiiohrpmqorommqpqskrpmnwoiprjmmvqpmsqiqmgipnlfkllklmclkqfghjigmiojkhemhnbicknnfqfkjgkpkmejjihjnhkmlsjmjlnlkghnlopjoqkvjhiiniejfjpfgcghfjfkioflgfiggjmikjmlfleifflcfkhhecfhjagebedccabbdaa9988977656444433322222111111110000000000';

  /* The fades as they are printed. n counts frames of black and cards from 1. */
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  function shown(f) {
    const n = f - BLACK + 1;
    if (n < 1) return Math.min(1, (BLACK - f) / 14);
    if (n < 17 || n > 285 || (n > 85 && n < 93)) return 0;
    if (n < 24) return ease((n - 16) / 7);
    if (n < 80) return 1;
    if (n < 86) return ease((86 - n) / 7);
    if (n < 100) return ease((n - 92) / 7);
    return Math.min(1, (286 - n) / 14);
  }

  const STEPS = [
    [0, 'Last shot', 'The last shot, on the apron at Fort-Lamy.'],
    [59, 'Last shot', 'Picture and sound fade together over 14 frames.'],
    [72, 'Black', 'Black, and silence.'],
    [88, 'Title card', 'The title takes seven frames to appear.'],
    [95, 'Title card', 'The title holds for a little over two seconds.'],
    [151, 'Title card', 'Seven more frames and it is gone.'],
    [158, 'Black', 'Black again.'],
    [164, 'Credits card', 'The credits arrive the same way.'],
    [171, 'Credits card', 'Six lines of credits, held for seven seconds.'],
    [344, 'Credits card', 'It leaves as the picture did, over 14 frames.'],
    [358, 'Black', 'Black. The film ends at 03:19.']
  ];

  /* Picture above the line, sound below it. One unit across is a frame. */
  const LINE = 54, UP = 44, DOWN = 27;
  const area = (from, to) => {
    let d = `M${from} ${LINE}`;
    for (let f = from; f <= to; f++) d += `L${f} ${(LINE - UP * shown(f)).toFixed(2)}`;
    return `${d}L${to} ${LINE}`;
  };
  $('[data-shape="shot"]').setAttribute('d', area(0, BLACK));
  $('[data-shape="title"]').setAttribute('d', area(87, 158));
  $('[data-shape="credits"]').setAttribute('d', area(163, 358));
  $('[data-shape="sound"]').setAttribute('d', `M0 ${LINE}${[...SOUND].map((c, i) => `L${i / 4} ${(LINE + DOWN * parseInt(c, 36) / 35).toFixed(2)}`).join('')}L${BLACK} ${LINE}Z`);

  const screen = $('.en-screen'), line = $('.en-line'), what = $('.en-what'), clock = $('.cl-clock'), near = $('.en-near');
  const range = $('.cl-range'), marks = [...root.querySelectorAll('.en-marks button')];
  const say = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  let said = -1;

  function tell(f) {
    if (f === said) return;
    said = f;
    const step = STEPS.findLast(s => f >= s[0]), tenths = Math.floor((START + f) / FPS * 10);
    const time = `03:${String(Math.floor(tenths / 10) - 180).padStart(2, '0')}`, card = /card/.test(step[1]);
    say(line, step[2]);
    say(what, step[1]);
    say(clock, `${time}.${tenths % 10}`);
    screen.classList.toggle('is-card', f >= BLACK);
    near.classList.toggle('is-off', !card);
    near.disabled = !card;
    range.setAttribute('aria-valuetext', `${time}, ${step[1].toLowerCase()}. ${step[2]}`);
    marks.forEach(b => { if (step[1].startsWith(b.dataset.name)) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }

  const clip = window.frameClip(root, { last: LAST, rest: 230, stops: STEPS.map(s => s[0]), draw: (at, f) => tell(f) });

  /* The link lands on a closed list, so open it on the way. */
  $('.en-note a').addEventListener('click', () => { document.getElementById('acknowledgments').open = true; });

  /* A phone already shows the cards half as large again, so there the 4K frame opens closer still. */
  near.addEventListener('click', () => {
    const title = clip.at < 160, zoom = matchMedia('(max-width:699px)').matches ? 2.5 : 1;
    window.openStill?.(`assets/ending/${title ? 'title.webp?v=5745cf3d11' : 'credits.webp?v=786e757f5d'}`, title ? 'Title card, 4K frame' : 'Credits card, 4K frame', zoom);
  });
})();
