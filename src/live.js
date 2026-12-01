// A scoreboard you can feed one point at a time, for any format of scoring.js. Same rules as play.js, as a generator.
function* run(f, path) {
  const { to, by = 1, cap = Infinity, unit, tb, decider } = f, me = { f, a: 0, b: 0, done: [] }; path.push(me);
  for (;;) {
    const A = (me.a >= to && me.a - me.b >= by) || me.a >= cap, B = (me.b >= to && me.b - me.a >= by) || me.b >= cap;
    if (A || B) { path.pop(); return { w: A, a: me.a, b: me.b, tb: me.tb, done: me.done }; }
    const atTb = tb && me.a === tb.at && me.b === tb.at;
    const u = atTb ? tb.unit : decider && by === 1 && me.a === to - 1 && me.b === to - 1 ? decider : unit;
    let w; if (u === 'point') w = yield; else { const r = yield* run(u, path); w = r.w; if (atTb) me.tb = r; else me.done.push(r); }
    w ? me.a++ : me.b++;
    if (atTb) { path.pop(); return { w, a: me.a, b: me.b, tb: me.tb, done: me.done }; } // a tiebreak decides the set
  }
}
export class Board {
  constructor(f) { this.f = f; this.path = []; this.n = [0, 0]; this.over = null; this.it = run(f, this.path); this.it.next(); }
  point(w) { if (this.over) return; this.n[w ? 0 : 1]++; const r = this.it.next(w); if (r.done) this.over = r.value; }
  get played() { return this.n[0] + this.n[1]; }
  // the winner won fewer points than the loser
  get upset() { return !!this.over && (this.over.w ? this.n[0] < this.n[1] : this.n[1] < this.n[0]); }
}
const T = ['0', '15', '30', '40'];
// What a person would read on the board: finished sets, games in the current set, points in the current game.
export function read(b) {
  const set = r => `${r.a}–${r.b}${r.tb ? `(${Math.min(r.tb.a, r.tb.b)})` : ''}`, tennis = b.f.unit.unit?.unit === 'point';
  const top = b.over || b.path[0];
  if (b.f.unit === 'point') return { sets: [], now: `${top.a}–${top.b}` };
  const sets = top.done.map(set); if (b.over) return { sets, now: '' };
  const cur = b.path[1];
  if (!tennis || cur.f.unit === 'point') return { sets, now: `${cur.a}–${cur.b}` };
  const g = b.path[2], ad = g.f.to === 4;
  let pts = `${g.a}–${g.b}`;
  if (ad) pts = g.a >= 3 && g.b >= 3 && g.f.by === 2 ? (g.a === g.b ? 'deuce' : g.a > g.b ? 'Ad–40' : '40–Ad') : `${T[g.a]}–${T[g.b]}`;
  return { sets, now: `${cur.a}–${cur.b}`, pts };
}
