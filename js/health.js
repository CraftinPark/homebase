import { h, svg, field, today } from './dom.js';
import { data, save, newId, backupFooter } from './store.js';

const LB = 2.2046226218;
const shown = kg => (data.unit === 'lb' ? kg * LB : kg);
const toKg = v => (data.unit === 'lb' ? v / LB : v);
const fmt = kg => `${shown(kg).toFixed(1)} ${data.unit}`;
const num = v => String(Math.round(v * 100) / 100);

function chart(weights, goal) {
  const W = 600, H = 220, L = 44, R = 16, TOP = 34, B = 26;
  const time = w => Date.parse(w.date);
  const values = weights.map(w => shown(w.kg));
  const all = goal ? [...values, shown(goal)] : values;
  const pad = Math.max(1, (Math.max(...all) - Math.min(...all)) * 0.1);
  const lo = Math.min(...all) - pad, hi = Math.max(...all) + pad;
  const t0 = time(weights[0]), t1 = time(weights[weights.length - 1]);
  const x = w => L + (time(w) - t0) / (t1 - t0) * (W - L - R);
  const y = v => TOP + (hi - v) / (hi - lo) * (H - TOP - B);

  const ticks = [0, 1, 2, 3].map(i => lo + pad / 2 + (hi - lo - pad) * i / 3);
  const cross = svg('line', { y1: TOP, y2: H - B, stroke: 'var(--muted)', visibility: 'hidden' });
  const dot = svg('circle', { r: 5, fill: 'var(--accent)', stroke: 'var(--surface)', 'stroke-width': 2 });
  const tip = h('div', { class: 'tip', hidden: true });
  const last = weights[weights.length - 1];

  function mark(w) {
    dot.setAttribute('cx', x(w));
    dot.setAttribute('cy', y(shown(w.kg)));
  }
  function show(e) {
    const box = el.getBoundingClientRect();
    const px = (e.clientX - box.left) / box.width * W;
    const w = weights.reduce((a, b) => (Math.abs(x(b) - px) < Math.abs(x(a) - px) ? b : a));
    mark(w);
    cross.setAttribute('x1', x(w));
    cross.setAttribute('x2', x(w));
    cross.setAttribute('visibility', 'visible');
    tip.textContent = `${fmt(w.kg)} · ${w.date}`;
    tip.hidden = false;
    const half = tip.offsetWidth / 2 + 2;
    tip.style.left = Math.min(box.width - half, Math.max(half, x(w) / W * box.width)) + 'px';
  }
  function hide() {
    mark(last);
    cross.setAttribute('visibility', 'hidden');
    tip.hidden = true;
  }

  const el = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Weight over time; the entries are listed below',
    onpointermove: show, onpointerdown: show, onpointerleave: hide },
    ticks.map(v => [
      svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: 'var(--line)' }),
      svg('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, v.toFixed(1))]).flat(),
    goal && svg('line', { x1: L, x2: W - R, y1: y(shown(goal)), y2: y(shown(goal)), stroke: 'var(--muted)', 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
    goal && svg('text', { x: W - R, y: y(shown(goal)) - 6, 'text-anchor': 'end' }, 'Goal'),
    svg('polyline', { points: weights.map(w => `${x(w)},${y(shown(w.kg))}`).join(' '), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
    svg('text', { x: L, y: H - 8 }, weights[0].date),
    svg('text', { x: W - R, y: H - 8, 'text-anchor': 'end' }, last.date),
    cross, dot);
  mark(last);
  return h('div', { class: 'chart' }, el, tip);
}

export function showHealth(main) {
  const commit = () => { save(); render(); };

  function weightSection() {
    const weights = data.weights;
    const last = weights[weights.length - 1];
    const goal = data.weightGoal;
    const diff = last && goal ? Math.abs(shown(last.kg) - shown(goal)).toFixed(1) : null;
    return [
      h('h2', {}, 'Weight'),
      last && h('div', { class: 'stat' }, fmt(last.kg)),
      diff && h('p', { class: 'muted' }, Number(diff) === 0 ? 'At your goal' : `${diff} ${data.unit} from your goal of ${fmt(goal)}`),
      h('form', { onsubmit: e => {
        e.preventDefault();
        const f = new FormData(e.target);
        const entry = { date: f.get('date'), kg: toKg(Number(f.get('weight'))) };
        data.weights = [...weights.filter(w => w.date !== entry.date), entry].sort((a, b) => a.date.localeCompare(b.date));
        commit();
      } },
        field(`Weight (${data.unit})`, 'input', { name: 'weight', type: 'number', step: '0.1', min: '1', required: true, inputmode: 'decimal' }),
        field('Date', 'input', { name: 'date', type: 'date', required: true, value: today(), max: today() }),
        h('button', { class: 'primary' }, 'Log weight')),
      weights.length > 1 && chart(weights, goal),
      weights.length > 0 && h('details', {}, h('summary', {}, `All entries (${weights.length})`),
        h('table', {}, h('tr', {}, h('th', {}, 'Date'), h('th', {}, 'Weight'), h('th')),
          [...weights].reverse().map(w => h('tr', {}, h('td', {}, w.date), h('td', {}, fmt(w.kg)),
            h('td', {}, h('button', { 'aria-label': `Delete ${w.date}`, onclick: () => {
              if (!confirm(`Delete the entry of ${w.date}?`)) return;
              data.weights = weights.filter(o => o !== w);
              commit();
            } }, '✕')))))),
      h('details', {}, h('summary', {}, 'Goal weight and unit'),
        h('form', { onsubmit: e => {
          e.preventDefault();
          const v = Number(new FormData(e.target).get('goal'));
          data.weightGoal = v ? toKg(v) : null;
          commit();
        } },
          field(`Goal weight (${data.unit})`, 'input', { name: 'goal', type: 'number', step: '0.1', min: '1', inputmode: 'decimal', value: goal ? shown(goal).toFixed(1) : '' }),
          field('Unit', 'select', { onchange: e => { data.unit = e.target.value; commit(); } },
            ['kg', 'lb'].map(u => h('option', { value: u, selected: u === data.unit }, u))),
          h('button', {}, 'Save goal'))),
    ];
  }

  function goalCard(g) {
    const done = g.current >= g.target;
    const change = by => { g.current = Math.max(0, Math.round((g.current + by) * 100) / 100); commit(); };
    return h('li', {},
      h('div', { class: 'row' },
        h('div', { class: 'grow' }, h('div', {}, g.name),
          h('div', { class: 'muted' }, `${num(g.current)} of ${num(g.target)} ${g.unit}${done ? ' · ✓ Done' : ''}`)),
        h('button', { 'aria-label': `One less: ${g.name}`, onclick: () => change(-1) }, '−'),
        h('button', { 'aria-label': `One more: ${g.name}`, onclick: () => change(1) }, '+'),
        h('button', { 'aria-label': `Delete ${g.name}`, onclick: () => {
          if (!confirm(`Delete "${g.name}"?`)) return;
          data.goals = data.goals.filter(o => o !== g);
          commit();
        } }, '✕')),
      h('div', { class: 'bar' }, h('div', { style: `width:${Math.min(100, g.current / g.target * 100)}%` })));
  }

  function goalSection() {
    return [
      h('h2', {}, 'Fitness goals'),
      data.goals.length > 0 && h('ul', { class: 'cards' }, data.goals.map(goalCard)),
      h('form', { style: 'margin-top:12px', onsubmit: e => {
        e.preventDefault();
        const f = new FormData(e.target);
        const name = f.get('name').trim();
        if (!name) return;
        data.goals.push({ id: newId(), name, target: Number(f.get('target')), unit: f.get('unit').trim(), current: 0 });
        commit();
      } },
        field('Goal', 'input', { name: 'name', required: true, placeholder: 'Run 100 km', autocomplete: 'off' }),
        field('Target', 'input', { name: 'target', type: 'number', min: '0.1', step: 'any', required: true, placeholder: '100', inputmode: 'decimal' }),
        field('Unit', 'input', { name: 'unit', placeholder: 'km', autocomplete: 'off' }),
        h('button', { class: 'primary' }, 'Add goal')),
    ];
  }

  function render() {
    main.replaceChildren(h('div', { class: 'page' }, h('h1', {}, 'Health'),
      [...weightSection(), ...goalSection()].filter(Boolean), backupFooter(render)));
  }
  render();
}
