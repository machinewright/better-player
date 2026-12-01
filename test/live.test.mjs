import { test } from 'node:test';
import assert from 'node:assert/strict';
import { F, quick } from '../src/scoring.js';
import { play } from '../src/play.js';
import { Board, read } from '../src/live.js';
import { WALL } from '../src/wall-formats.js';
function rng(s) { return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
test('a board fed one point at a time ends like play(), same score line, same points', () => {
  for (const w of [...WALL, ...Object.entries(F).map(([name, f]) => ({ name, f }))]) for (let s = 1; s <= 120; s++) {
    const p = [0.5, 0.52, 0.55, 0.8, 0.3][s % 5], log = [], r = rng(s * 977), ref = play(w.f, p, () => { const x = r(); log.push(x < p); return x; });
    const b = new Board(w.f); log.forEach((x, i) => { assert.equal(b.over, null, `${w.name} over early at ${i}`); b.point(x); });
    assert.ok(b.over, w.name); assert.deepEqual([b.over.w, ...b.n], [ref.aWon, ref.ptsA, ref.ptsB], w.name);
    const line = read(b); if (w.f.unit !== 'point' && w.f.unit.unit !== undefined) assert.deepEqual(line.sets.map(x => x.replace('–', '-')), ref.line.map(x => x), w.name);
    b.point(true); assert.equal(b.played, log.length);
  }
});
test('what the board shows in play', () => {
  const b = new Board(F.tennisBo3), at = s => { for (const c of s) b.point(c === 'a'); const r = read(b); return [r.sets.join(' '), r.now, r.pts].join('|'); };
  assert.equal(at(''), '|0–0|0–0'); assert.equal(at('a'), '|0–0|15–0'); assert.equal(at('abb'), '|0–0|30–30'); assert.equal(at('ab'), '|0–0|deuce');
  assert.equal(at('a'), '|0–0|Ad–40'); assert.equal(at('bb'), '|0–0|40–Ad'); assert.equal(at('b'), '|0–1|0–0');
  assert.equal(at('aaaa'.repeat(5) + 'bbbb'.repeat(4)), '|5–5|0–0'); assert.equal(at('aaaabbbb'), '|6–6|0–0'); assert.equal(at('aaaabb'), '|6–6|4–2');
  assert.equal(at('aaa'), '7–6(2)|0–0|0–0');
  const n = new Board(F.noAdBo3); for (const c of 'ababab') n.point(c === 'a'); assert.equal(read(n).pts, '40–40'); n.point(false); assert.equal(read(n).now, '0–1');
  for (const c of 'aaaa'.repeat(5) + 'bbbb'.repeat(5) + 'aaaa') n.point(c === 'a');
  const v = new Board(F.vbBo5); for (const c of 'ab'.repeat(24) + 'aa') v.point(c === 'a'); assert.deepEqual(read(v), { sets: ['26–24'], now: '0–0' });
});
test('lead by 16 is first to lead by 16', () => {
  const f = WALL[7].f, b = new Board(f), r = rng(5); let d = 0; while (!b.over) { const w = r() < 0.5; b.point(w); d += w ? 1 : -1; assert.equal(!!b.over, Math.abs(d) === 16); }
  assert.ok(Math.abs(quick(f, 0.55).mean - 148) < 0.6);
});
test('a tiebreak ends the set, and simulated matches agree with the exact numbers', () => {
  const r = rng(8); let N = 30000, won = 0, pts = 0;
  for (let i = 0; i < N; i++) { const m = play(F.tennisBo3, 0.52, r); won += m.aWon; pts += m.ptsA + m.ptsB; for (const s of m.line) assert.match(s, /^(6-[0-4]|[0-4]-6|7-5|5-7|7-6\(\d+\)|6-7\(\d+\))$/); }
  const e = quick(F.tennisBo3, 0.52); assert.ok(Math.abs(won / N - e.win) < 0.011, String(won / N)); assert.ok(Math.abs(pts / N - e.mean) < 1, String(pts / N));
});
test('the cap ends a badminton game: 30–29, and 21–20 in the short one', () => {
  for (const [i, n] of [[5, 30], [6, 21]]) { const b = new Board(WALL[i].f); for (const c of 'ab'.repeat(n - 1) + 'a') b.point(c === 'a'); assert.deepEqual(read(b), { sets: [`${n}–${n - 1}`], now: '0–0' }); }
});
