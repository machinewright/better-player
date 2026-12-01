// The opening: one stream of points, eight scoreboards, each counting in its own sport's way.
import { quick } from './scoring.js';
import { WALL } from './wall-formats.js';
import { Board, read } from './live.js';
const WORD = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'], NS = 'http://www.w3.org/2000/svg';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export function mount(el) {
  const $ = s => el.querySelector(s), wall = $('.boards'), say = $('.say'), sub = $('.sub'), slider = $('input'), svg = $('svg'), one = $('[data-a=one]'), many = $('[data-a=many]');
  let ended = -1e9, boards, walk, state = 'idle', raf = 0, tally, t0, shown;
  const p = () => +slider.value / 100;
  wall.innerHTML = WALL.map((w, i) => `<li class="board"><h2><span class="no">${i + 1}</span>${w.name}</h2><p class="sets"></p><p class="now"></p><p class="end"></p><p class="tally"></p><span class="bar"><i></i></span></li>`).join('');
  const li = [...wall.children], q = (i, s) => li[i].querySelector(s), put = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function fresh() { boards = WALL.map(w => new Board(w.f)); walk = [0]; shown = 0; }
  function clear() { tally = WALL.map(() => ({ n: 0, won: 0, few: 0, pts: 0 })); }
  function count(bs) { bs.forEach((b, i) => { const t = tally[i]; t.n++; t.won += b.over.w; t.few += b.upset; t.pts += b.played; }); }
  function point(w) { for (const b of boards) b.point(w); walk.push(walk.at(-1) + (w ? 1 : -1)); }
  const live = () => boards.some(b => !b.over);
  function draw() {
    boards.forEach((b, i) => {
      const r = read(b); put(q(i, '.sets'), r.sets.map(s => s.replace('–', '\u2060–\u2060')).join('  ') || ' '); put(q(i, '.now'), b.over ? (b.over.w ? 'ANA' : 'BEA') : r.now + (r.pts ? `  ${r.pts}` : ''));
      put(q(i, '.end'), b.over ? `after ${b.played} points, ${b.n[0]}\u2060–\u2060${b.n[1]}${b.upset ? '. Fewer points!' : ''}` : ' ');
      li[i].classList.toggle('ana', !!b.over && b.over.w); li[i].classList.toggle('bea', !!b.over && !b.over.w); li[i].classList.toggle('upset', b.upset);
      const t = tally[i]; put(q(i, '.tally'), t.n > 1 ? `${p() === 0.5 ? 'Ana won' : 'Right'} ${t.won} of ${t.n} (in theory ${(100 * quick(WALL[i].f, p()).win).toFixed(1)}%), ${Math.round(t.pts / t.n)} points a match. Fewer points won it ${t.few} times.` : ' ');
    });
    el.classList.toggle('counted', tally[0].n > 1); boards.forEach((_, i) => { const t = tally[i]; q(i, '.bar i').style.width = t.n ? 100 * t.won / t.n + '%' : 0; });
    path();
    one.textContent = state === 'playing' ? 'Skip to the end' : 'Play a match'; many.disabled = state !== 'idle';
  }
  function path() {
    const W = svg.clientWidth || 900, H = svg.clientHeight || 150, n = walk.length - 1, X = Math.max(250, n), M = Math.max(18, ...walk.map(Math.abs)), x = i => 14 + i / X * (W - 28), y = v => H / 2 - v / M * (H / 2 - 12);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); let s = `<line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" class="net"/><text x="6" y="15">Ana ahead</text><text x="6" y="${H - 6}">Bea ahead</text>`;
    s += `<polyline points="${walk.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"/>`;
    const taken = [];
    boards.forEach((b, i) => { if (!b.over) return; const X0 = x(b.played); let k = 0; while (taken.some(([a, c]) => Math.abs(a - X0) < 19 && c === k)) k++; taken.push([X0, k]);
      const v = y(walk[b.played]), Y = v > H / 2 ? v - 16 - 19 * k : v + 16 + 19 * k; taken.at(-1).push(`<g class="flag ${b.over.w ? 'ana' : 'bea'}"><line x1="${X0}" x2="${X0}" y1="${v}" y2="${Y}"/><circle cx="${X0}" cy="${Y}" r="9"/><text x="${X0}" y="${Y + 4}">${i + 1}</text></g>`); });
    s += taken.sort((a, b) => b[1] - a[1]).map(t => t[2]).join('');
    svg.innerHTML = s;
    svg.setAttribute('aria-label', n ? `Ana's lead in points after each of ${n} points; it ends at ${walk.at(-1)}.` : 'The lead in points will be drawn here.');
  }
  function verdict() {
    const a = boards.filter(b => b.over.w).length, few = boards.filter(b => b.upset).length;
    say.textContent = a === 8 ? 'Eight boards, one winner: Ana.' : a === 0 ? 'Eight boards, one winner: Bea.' : `${WORD[a]} say${a === 1 ? 's' : ''} Ana, ${WORD[8 - a].toLowerCase()} say${8 - a === 1 ? 's' : ''} Bea.`;
    const ends = boards.map(b => b.played), lo = Math.min(...ends), hi = Math.max(...ends);
    sub.textContent = `The same points on every board. The quickest to decide took ${lo}, the slowest ${hi}.` + (few ? ` On ${few === 1 ? 'one board' : `${WORD[few].toLowerCase()} boards`} the winner had won fewer points than the loser.` : '');
  }
  function finish() { cancelAnimationFrame(raf); while (live()) point(Math.random() < p()); if (state === 'playing') { state = 'idle'; count(boards); verdict(); if (innerWidth < 620) el.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); } draw(); }
  function frame(t) {
    const s = (t - t0) / 1000, want = 12 * s + 5 * s * s; // starts readable, then hurries
    while (shown < want && live()) { point(Math.random() < p()); shown++; }
    if (!live()) { ended = performance.now(); return finish(); } draw(); raf = requestAnimationFrame(frame);
  }
  function play() { fresh(); state = 'playing'; say.textContent = 'Every point goes up on all eight.'; sub.textContent = "Ana's score comes first. Each board stops when its own rules have seen enough."; if (innerWidth < 620) svg.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); if (calm.matches) return finish(); draw(); raf = requestAnimationFrame(t => { t0 = t; frame(t); }); }
  one.addEventListener('click', () => (state === 'playing' ? finish() : state === 'idle' && performance.now() - ended > 500 && play()));
  many.addEventListener('click', () => {
    if (state !== 'idle') return; state = 'many'; let left = 1000; say.textContent = 'A thousand matches.'; sub.textContent = 'Counting…'; clear(); fresh(); draw();
    const chunk = () => {
      if (state !== 'many') return;
      for (let j = 0; j < 20; j++, left--) { fresh(); const pp = p(); while (live()) { const w = Math.random() < pp; for (const b of boards) b.point(w); walk.push(walk.at(-1) + (w ? 1 : -1)); } count(boards); }
      if (left > 0) { draw(); raf = requestAnimationFrame(chunk); return; }
      state = 'idle'; const best = tally.map(t => t.won), hi = best.indexOf(Math.max(...best)), lo = best.indexOf(Math.min(...best));
      say.textContent = 'A thousand matches, eight ways to count.';
      sub.textContent = p() === 0.5 ? 'Ana and Bea are equal here, so no board can be right: each should give Ana about half. Look at how often the winner had fewer points.'
        : `Board ${hi + 1} found Ana most often, ${best[hi]} times, in ${Math.round(tally[hi].pts / 1000)} points a match; board ${lo + 1} least, ${best[lo]} times, in ${Math.round(tally[lo].pts / 1000)}. The boards show the last match.`;
      draw();
    };
    raf = requestAnimationFrame(chunk);
  });
  function edge() { const v = +slider.value; $('[data-v]').textContent = v === 50 ? 'Ana and Bea are equal: each wins half the points.' : `Ana wins ${v} points in 100, and Bea ${100 - v}.`; slider.setAttribute('aria-valuetext', $('[data-v]').textContent); }
  function reset() { cancelAnimationFrame(raf); state = 'idle'; fresh(); clear(); edge(); say.textContent = 'Same points. Who won?'; sub.textContent = slider.value === '50' ? 'Two equal players. Every point goes up on eight scoreboards at once, and each counts its own way.' : 'Ana is a little better than Bea. Every point they play goes up on eight scoreboards at once, and each counts its own way.'; draw(); }
  slider.addEventListener('input', reset); new ResizeObserver(path).observe(svg); reset();
}
