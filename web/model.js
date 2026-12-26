// The same model as in src/lane/model.py. A test checks that both give equal results.
export const RULES = ['trust', 'tight', 'again', 'master']
class Luck {
  constructor(seed) { this.s = Math.imul(seed, 2654435761) >>> 0 }
  u() { this.s = (this.s + 0x6D2B79F5) >>> 0; let t = this.s; t = Math.imul(t ^ t >>> 15, t | 1) >>> 0; t = (t ^ t + (Math.imul(t ^ t >>> 7, t | 61) >>> 0)) >>> 0; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  n() { const a = this.u(), b = this.u(); return Math.sqrt(-2 * Math.log(1 - a)) * Math.cos(2 * Math.PI * b) }
}
export function lane(c, seed) { const r = new Luck(seed), out = {}; for (const [k, p] of Object.entries(c.parts)) { const [lo, hi] = c.months, months = Math.floor(lo + (hi - lo + 1) * r.u()), warm = Math.floor(c.warm[0] + (c.warm[1] + 1) * r.u()), gauge = c.drift * Math.sqrt(months) * r.n(); out[k] = { months, warm, gauge, off: gauge - c.grow * p.mm * warm, rest: c.left * r.n() } } return out }
export const guess = (c, k, s) => Math.hypot(c.drift * Math.sqrt(s.months), c.grow * c.parts[k].mm * s.warm)
function make(c, r, k, off, limit, again) { let lost = 0; for (;;) { const read = c.parts[k].sd * r.n(), t = read + off; let ok = Math.abs(read) <= limit; if (ok && again) ok = Math.abs(t + c.again.error * r.n()) <= c.drawing; if (ok || lost >= 30) return [t, lost]; lost++ } }
export function batch(c, seed, rule, visited = []) {
  const shops = lane(c, seed), seen = new Set(rule === 'master' ? Object.keys(c.parts) : visited), r = new Luck(seed + 50000), gaps = []; let lost = 0, money = seen.size * c.trip
  for (let i = 0; i < c.batch; i++) { let g = c.gap; for (const [k, p] of Object.entries(c.parts)) { const [x, bad] = make(c, r, k, seen.has(k) ? shops[k].rest : shops[k].off, c.drawing / (rule === 'tight' ? 2 : 1), rule === 'again'); g += p.sign * x; lost += bad; money += bad * p.cost; if (rule === 'again') money += (bad + 1) * c.again.price } gaps.push(g) }
  const fit = gaps.filter(g => Math.abs(g - c.gap) <= c.play).length; return { fit: fit * 100 / c.batch, lost, money: money + (c.batch - fit) * c.open, gaps }
}
export const pick = (c, seed, n) => { const s = lane(c, seed); return Object.keys(c.parts).sort((a, b) => guess(c, b, s[b]) - guess(c, a, s[a])).slice(0, n) }
export function best(c, seed, n) { const K = Object.keys(c.parts), out = []; const go = (i, q) => { if (q.length === n) { out.push([q, batch(c, seed, 'visit', q).fit]); return } for (let j = i; j < K.length; j++) go(j + 1, [...q, K[j]]) }; go(0, []); return out.reduce((a, b) => b[1] > a[1] ? b : a) }
