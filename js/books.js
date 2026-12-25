import { h, field, today } from './dom.js';
import { data, save, newId, backupFooter } from './store.js';

const STATUS = { reading: 'Reading', want: 'Want to read', read: 'Read' };
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);

export function showBooks(main) {
  let editing = null;

  function submit(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const title = f.get('title').trim();
    if (!title) return;
    const read = f.get('status') === 'read';
    const book = {
      id: editing ? editing.id : newId(),
      title,
      author: f.get('author').trim(),
      status: f.get('status'),
      finished: read ? f.get('finished') : '',
      rating: read ? Number(f.get('rating')) : 0,
    };
    if (editing) data.books[data.books.indexOf(editing)] = book;
    else data.books.push(book);
    editing = null;
    save();
    render();
  }

  function remove(book) {
    if (!confirm(`Delete "${book.title}"?`)) return;
    data.books.splice(data.books.indexOf(book), 1);
    if (editing === book) editing = null;
    save();
    render();
  }

  function form() {
    const b = editing || { title: '', author: '', status: 'read', finished: today(), rating: 0 };
    const onlyRead = [
      field('Finished', 'input', { name: 'finished', type: 'date', value: b.finished || (editing && b.status === 'read' ? '' : today()) }),
      field('Rating', 'select', { name: 'rating' },
        [0, 1, 2, 3, 4, 5].map(n => h('option', { value: n, selected: n === b.rating }, n ? stars(n) : 'None'))),
    ];
    const status = h('select', { name: 'status', onchange: sync },
      Object.entries(STATUS).map(([k, v]) => h('option', { value: k, selected: k === b.status }, v)));
    function sync() { onlyRead.forEach(el => { el.style.display = status.value === 'read' ? '' : 'none'; }); }
    sync();
    return h('form', { onsubmit: submit },
      field('Title', 'input', { name: 'title', required: true, value: b.title, autocomplete: 'off' }),
      field('Author', 'input', { name: 'author', value: b.author, autocomplete: 'off' }),
      h('label', {}, 'Status', status), onlyRead,
      h('button', { class: 'primary' }, editing ? 'Save' : 'Add book'),
      editing && h('button', { type: 'button', onclick: () => { editing = null; render(); } }, 'Cancel'));
  }

  function card(b) {
    return h('li', { class: 'row' },
      h('div', { class: 'grow' }, h('div', {}, b.title),
        h('div', { class: 'muted' }, [b.author, b.finished].filter(Boolean).join(' · ')),
        b.rating > 0 && h('div', { class: 'stars', role: 'img', 'aria-label': `${b.rating} of 5 stars` }, stars(b.rating))),
      h('button', { 'aria-label': `Edit ${b.title}`, onclick: () => { editing = b; render(); main.scrollTop = 0; } }, 'Edit'),
      h('button', { 'aria-label': `Delete ${b.title}`, onclick: () => remove(b) }, '✕'));
  }

  function render() {
    const year = today().slice(0, 4);
    const read = data.books.filter(b => b.status === 'read');
    const sections = Object.entries(STATUS).map(([key, name]) => {
      const books = data.books.filter(b => b.status === key)
        .sort((a, b) => (b.finished || '').localeCompare(a.finished || ''));
      return books.length > 0 && [h('h2', {}, `${name} (${books.length})`), h('ul', { class: 'cards' }, books.map(card))];
    });
    main.replaceChildren(h('div', { class: 'page' },
      h('h1', {}, 'Books'),
      h('p', { class: 'muted' }, `${read.length} read, ${read.filter(b => (b.finished || '').startsWith(year)).length} in ${year}`),
      form(), sections.flat().filter(Boolean), backupFooter(render)));
  }
  render();
}
