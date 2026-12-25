import { h } from './dom.js';

// Everything is kept in this browser only. Weights are stored in kg.
const KEY = 'homebase';
const empty = () => ({ books: [], weights: [], weightGoal: null, unit: 'kg', goals: [] });

function load() {
  const raw = localStorage.getItem(KEY);
  return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
}

export const data = load();

export function save() {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function exportFile() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  h('a', { href: url, download: 'homebase-backup.json' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importFile(file, done) {
  let d;
  try {
    d = JSON.parse(await file.text());
    if (!['books', 'weights', 'goals'].every(k => Array.isArray(d[k]))) throw new Error();
  } catch {
    alert('That is not a Homebase backup.');
    return;
  }
  if (!confirm('Replace everything in Homebase with this backup?')) return;
  Object.assign(data, empty(), d);
  save();
  done();
}

export function backupFooter(rerender) {
  const input = h('input', {
    type: 'file', accept: '.json,application/json', hidden: true,
    onchange: () => input.files[0] && importFile(input.files[0], rerender),
  });
  return h('footer', {},
    h('p', { class: 'muted' }, 'Your data is kept only in this browser. Save a backup now and then.'),
    h('div', { class: 'row' },
      h('button', { type: 'button', onclick: exportFile }, 'Save backup'),
      h('button', { type: 'button', onclick: () => input.click() }, 'Restore'), input));
}
