import { $, calm, makeStage, makeSound, veil } from './stage.js'
import { makeLane, KEYS } from './lane.js'
import D from './data.json'
import { RULES, lane, batch, pick, best } from './model.js'

const C = D.config, SEEDS = [39, 162, 27], NAME = { trust: 'Trust every workshop', tight: 'Drawings twice as strict', again: 'Measure every part again', master: 'One master piece for all' }, rs = x => `₹${(Math.round(x / 100) * 100).toLocaleString('en-IN')}`, um = x => `${Math.abs(Math.round(x))} µm`
const st = makeStage($('gl'), 'lane.jpg'), snd = makeSound($('sound')); let H = null, mode = 'intro', round = 0, g = null, rule = 'master', fill = null
const tall = () => innerWidth < innerHeight, narrow = () => innerWidth < 1.5 * innerHeight
const VIEW = { intro: () => tall() ? [[.2, 1.75, 6.6], [.1, 1.3, -6], 62] : [[-.55, 1.6, 6.2], [-2.6, 2.15, -6], 56], lane: () => tall() ? [[0, 2.1, 6.9], [0, -.6, -6], 62] : [[-.5, 1.85, 5.6], [-3.1, 1.75, -6], 58], table: () => tall() ? [[0, 2.7, 16.0], [0, .05, 9.3], 50] : narrow() ? [[-.2, 2.6, 14.9], [-1.15, 1.2, 9.3], 50] : [[-.3, 2.4, 14.1], [-1.35, 1.35, 9.3], 52], cmp: () => tall() ? [[0, 2.8, 16.2], [0, -.35, 9.3], 50] : [[0, 2.5, 13.9], [0, .62, 9.3], 50] }
const show = m => { for (const k of ['intro', 'play', 'cmp']) $(k).hidden = k !== m; $('fade').hidden = m !== 'intro'; if (m !== 'play') st.pins([]) }, goto = (m, t = 1.7) => { mode = m; st.fly(...VIEW[m](), t, m === 'intro' ? .2 : .08) }
const card = (h, m, acts, list = '') => { $('head').innerHTML = h; $('msg').innerHTML = m; $('list').innerHTML = list; $('acts').innerHTML = acts.map((a, i) => `<button class="${i ? '' : 'go'}">${a[0]}</button>`).join(''); [...$('acts').children].forEach((b, i) => b.onclick = acts[i][1]); $('acts').firstChild?.focus({ preventScroll: true }) }
function hist(gaps) {
  const lo = -40, hi = 160, n = 25, b = Array(n).fill(0); for (const x of gaps) b[Math.max(0, Math.min(n - 1, Math.floor((x - lo) / (hi - lo) * n)))]++; const m = Math.max(...b), X = x => (x - lo) / (hi - lo) * 360, a = C.gap - C.play, z = C.gap + C.play
  return `<svg viewBox="0 0 360 118" role="img" aria-label="Gaps of 100 units. The unit works between ${a} and ${z} micrometres."><rect x="${X(a)}" y="0" width="${X(z) - X(a)}" height="92" fill="#5a9a4f" opacity=".38"/>${b.map((v, i) => v ? `<rect x="${i * 360 / n + .8}" y="${92 - v / m * 84}" width="${360 / n - 1.6}" height="${v / m * 84}" fill="#1c2124"/>` : '').join('')}<path d="M0 92.5H360" stroke="#1c2124"/>${[0, C.gap, 120].map(t => `<text x="${X(t)}" y="111" text-anchor="middle">${t === C.gap ? 'right gap' : t + ' µm'}</text>`).join('')}</svg>`
}
function table(b, title, text, acts, list) { goto('table', mode === 'intro' ? 0 : 1.7); H?.apart(1); fill = { fit: Math.round(b.fit), n: calm ? 100 : 0 }; H?.trays(0, 0); card(title, text, acts, hist(b.gaps) + (list ?? '')); tray() }
const tray = () => { const n = Math.floor(fill.n), a = Math.round(n * fill.fit / 100); H?.trays(a, n - a); st.shadows(); if (mode === 'table' || mode === 'cmp') st.pins(H ? [{ at: H.table.pins[0], html: `${a}<span>fit</span>`, cls: 'tag big ok' }, { at: H.table.pins[1], html: `${n - a}<span>do not fit</span>`, cls: `tag big ${n - a ? 'no' : ''}` }] : []) }

// ---------- one morning ----------
function begin() {
  const seed = SEEDS[round++ % SEEDS.length]; g = { seed, L: lane(C, seed), seen: [], was: batch(C, seed, 'trust') }; for (const k of KEYS) { H?.gauge(k, 0); H?.lamp(k, false) }
  const go = () => { show('play'); snd.room(.05, 900); table(g.was, `${Math.round(g.was.fit)} of 100 fit`, 'Yesterday’s batch. Five workshops made the parts, and every single part passed on the gauge of its own workshop. Together they leave the wrong gap.', [['Walk down the lane', walk]]) }; mode === 'intro' || mode === 'cmp' ? veil(go) : go()
}
function walk() {
  goto('lane'); snd.room(.07, 1300); const n = C.visits - g.seen.length; if (!n) return card('Three visits done', 'The other two workshops have to wait until tomorrow. The new batch can start.', [['Put the new batch together', result]], clues()), pins()
  card(`${n} visit${n > 1 ? 's' : ''} left`, `You carry one master piece whose size is known exactly. It shows how far a gauge is off. Which workshop ${g.seen.length ? 'is next' : 'do you visit first'}?`, [], clues()); $('list').querySelectorAll('button').forEach(b => b.onclick = () => visit(b.dataset.k)); pins(); $('list').querySelector('button:not(:disabled)')?.focus({ preventScroll: true })
}
const clues = () => `<table><tr><th>Workshop</th><th>Gauge checked</th><th>Parts measured</th></tr>${KEYS.map(k => { const s = g.L[k], done = g.seen.includes(k); return `<tr><td><button data-k="${k}" ${done || g.seen.length >= C.visits ? 'disabled' : ''}>${C.parts[k].name}${done ? ' ✓' : ''}</button></td><td>${s.months} month${s.months > 1 ? 's' : ''} ago</td><td>${s.warm ? `${s.warm}° warm` : 'cool'}</td></tr>` }).join('')}</table><p class="small">Part lengths: ${KEYS.map(k => `${C.parts[k].name.toLowerCase()} ${C.parts[k].mm}`).join(', ')} mm. Long parts shrink more when they cool.</p>`
const pins = () => H && st.pins(KEYS.map(k => ({ at: H.shops[k].pin, html: C.parts[k].name + (g.seen.includes(k) ? ' ✓' : ''), cls: `tag ${g.seen.includes(k) ? 'ok' : ''}`, go: g.seen.includes(k) || g.seen.length >= C.visits ? null : () => visit(k) })))
function visit(k) {
  if (g.seen.includes(k) || g.seen.length >= C.visits) return; g.seen.push(k); mode = 'shop'; g.at = k; const s = g.L[k], p = C.parts[k], heat = C.grow * p.mm * s.warm, name = p.name.toLowerCase(); st.pins([]); if (H) { H.gauge(k, 0, true); near(k, 1.8); setTimeout(() => { H.gauge(k, -s.gauge, true); snd.tone([520, 780], 'sine', .09, .07, .25) }, calm ? 0 : 1700) }
  const wrong = Math.abs(s.gauge) < 3 ? 'This gauge is almost right.' : `The master piece should read zero, but this gauge reads ${um(s.gauge)} too ${s.gauge > 0 ? 'little' : 'much'}.`, warm = heat < 2.5 ? (s.warm > 3 ? `The parts are measured ${s.warm}° warm, but they are so short that it hardly matters.` : 'The parts are cool when they are measured.') : `The parts are measured ${s.warm}° warm. When they cool, each one gets ${um(heat)} shorter.`, all = Math.abs(s.off) < 6 ? `Together this almost cancels out, so this visit changes little.` : `So every ${name} is about <b>${um(s.off)} too ${s.off > 0 ? 'long' : 'short'}</b>, and nobody could see it.`
  card(C.parts[k].name, `${wrong} ${warm} ${all}`, [['Set the gauge and go on', () => { H?.gauge(k, 0, true); H?.lamp(k, true); snd.good(); walk() }]])
}
const near = (k, t) => { const s = H.shops[k], [x, y, z] = s.look, e = tall() ? s.eyeTall : s.eye; if (tall()) return st.fly(e, [x, y - .5, z], 52, t, .03); const dx = x - e[0], dz = z - e[2], l = Math.hypot(dx, dz), o = narrow() ? .55 : .62; st.fly(e, [x + dz / l * o, y - .05, z - dx / l * o], 46, t, .03) }
function result() {
  const now = batch(C, g.seed, 'visit', g.seen), top = best(C, g.seed, C.visits), clue = pick(C, g.seed, C.visits), all = batch(C, g.seed, 'master'), good = now.fit >= top[1] - 4; good ? snd.good() : snd.tone([392, 330]); snd.room(.05, 900)
  const rows = [['No visits', g.was.fit], ['Your three visits', now.fit, 1], ['Best three, known afterwards', top[1]], ['All five workshops', all.fit]], miss = clue.filter(k => !g.seen.includes(k))
  table(now, `${Math.round(now.fit)} of 100 fit`, good ? 'You found the errors that mattered, and no drawing had to change.' : miss.length ? `The clues pointed to the ${miss.map(k => C.parts[k].name.toLowerCase()).join(' and the ')}: an old check, or long parts measured warm.` : 'The clues were read correctly. This time an error was hiding where nobody would expect it, so visit all five when you can.', [['Compare four rules', compare], ['Another morning', begin]], `<table>${rows.map(r => `<tr class="${r[2] ? 'me' : ''}"><td>${r[0]}</td><td>${Math.round(r[1])}</td></tr>`).join('')}</table>`)
}
st.click = r => { if (!H || mode !== 'lane' || g.seen.length >= C.visits) return; const k = H.pick(r); if (k) visit(k) }; st.hover = r => { if (!H) return; const k = mode === 'lane' && g.seen.length < C.visits ? H.pick(r) : null; $('gl').style.cursor = k && !g.seen.includes(k) ? 'pointer' : '' }

// ---------- four rules ----------
function compare() { veil(() => { show('cmp'); goto('cmp', 0); H?.apart(1); snd.room(.05, 900); tabs() }) }
function tabs() {
  $('tabs').innerHTML = RULES.map(r => `<button data-r="${r}" aria-pressed="${r === rule}"><span>${NAME[r]}</span><b>${Math.round(D.table[r].fit)} fit</b><span>${rs(D.table[r].money)} extra cost</span></button>`).join(''); $('tabs').querySelectorAll('button').forEach(b => b.onclick = () => { rule = b.dataset.r; tabs(); $('tabs').querySelector(`[data-r=${rule}]`).focus() }); const x = D.table[rule]
  $('say').textContent = { trust: 'Every part passes at its own workshop. But each gauge has its own small error, and in the finished unit the errors add up.', tight: `The usual answer. About ${Math.round(x.lost)} parts are thrown away in each batch, but a wrong gauge stays wrong, however strict the drawing is.`, again: `Bad parts are found, but only after they are made. About ${Math.round(x.lost)} parts go back for 100 units.`, master: `A person takes the same piece to all five gauges, and the parts cool down before they are measured. That is ${rs(5 * C.trip)} for the trips, and almost nothing is thrown away.` }[rule]
  fill = { fit: Math.round(x.fit), n: calm ? 100 : 0 }; tray()
}
let k = 0; st.frame = (n, dt) => { if ($('info').open) return; if (fill && fill.n < 100 && !st.moving) { fill.n = Math.min(100, fill.n + dt * 48); tray() } H?.frame(n, dt, calm); if (++k % 240 === 0) st.shadows() }
st.resized = () => { if (!H || !st.home) return; mode === 'shop' ? near(g.at, 0) : st.fly(...VIEW[mode](), 0, .08) }
$('start').onclick = begin; $('skip').onclick = compare; $('back').onclick = begin; $('about').onclick = () => $('info').showModal(); $('shut').onclick = () => $('info').close(); st.free = .5
Promise.all([document.fonts.load('800 40px Head'), document.fonts.load('600 20px Body')]).finally(() => { if (st.gl) { H = makeLane(); H.apart(1); H.trays(60, 40); st.scene(H.scene, { exposure: 1, bloom: .42, threshold: 1.15, vignette: .85 }) } st.start(); st.fly(...VIEW.intro(), 0, .2); if (H) { H.mirror.visible = false; st.bake(H.scene, H.room, [0, 1.6, 1], .55); H.mirror.visible = true; st.shadows() } })
window.__go = { visit, walk, result, full: () => { fill.n = 100; tray() }, rule: r => { rule = r; tabs(); fill.n = 100; tray() }, get g() { return g } }
