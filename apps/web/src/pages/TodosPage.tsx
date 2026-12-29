import {
  addSteps, addTodos, changeStep, changeTodo, deleteStep, deleteTodo, finishTodo, linesOf, noteColor, reopenTodo, sortTodos, stepsDone,
  type Data, type Todo,
} from '@homebase/core';
import { useState, type CSSProperties } from 'react';
import { updateAndEarn } from '../rewards';
import { store, useData } from '../store';
import { celebrateStep, celebrateTodo } from './celebrate';
import { Dialog } from './Dialog';

// Adds with Enter, and stays ready for the next one. A pasted list becomes one entry for each line.
export function AddLine({ label, className, add }: { label: string; className?: string; add: (data: Data, text: string) => Data }) {
  return (
    <form className={className} onSubmit={e => {
      e.preventDefault();
      // Emptied at once and not with the next render, so that fast typing doesn't add to the old text.
      const input = e.currentTarget.elements.namedItem('line') as HTMLInputElement, text = input.value;
      input.value = '';
      if (text.trim()) store.update(d => add(d, text));
    }}>
      <input aria-label={label} placeholder={label} name="line" autoComplete="off" enterKeyHint="done"
        onPaste={e => {
          const pasted = e.clipboardData.getData('text');
          if (linesOf(pasted).length < 2) return;
          e.preventDefault();
          store.update(d => add(d, pasted));
        }} />
      <button aria-label={label}>+</button>
    </form>
  );
}

function Note({ todo, onEdit }: { todo: Todo; onEdit: () => void }) {
  const done = stepsDone(todo), total = todo.steps.length;
  const finish = (from: HTMLElement) => celebrateTodo(from.closest('li')!, () => updateAndEarn(d => finishTodo(d, todo.id), from));
  return (
    <li className={`todo-note ${noteColor(todo)}${todo.finished ? ' finished' : ''}`}>
      <header>
        <input type="checkbox" checked={!!todo.finished} aria-label={`${todo.title} is done`}
          onChange={e => (todo.finished ? store.update(d => reopenTodo(d, todo.id)) : finish(e.currentTarget))} />
        <h3>{todo.title}</h3>
        {total > 0 && <small>{done}/{total}</small>}
        <button type="button" className="edit" aria-label={`Edit ${todo.title}`} onClick={onEdit}>Edit</button>
      </header>
      {!todo.finished && (
        <>
          {todo.notes && <p>{todo.notes}</p>}
          {total > 0 && (
            <ul>
              {todo.steps.map(s => (
                <li key={s.id}>
                  <label className={s.done ? 'done' : ''}>
                    <input type="checkbox" checked={s.done} onChange={e => {
                      if (!s.done) celebrateStep(e.currentTarget);
                      updateAndEarn(d => changeStep(d, todo.id, s.id, { done: !s.done }), e.currentTarget);
                    }} />
                    <span>{s.title}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <AddLine label="Add a step" className="add-step" add={(d, text) => addSteps(d, todo.id, text)} />
          {total > 0 && done === total && (
            <button type="button" className="finish" onClick={e => finish(e.currentTarget)}>All steps done! Finish it</button>
          )}
        </>
      )}
    </li>
  );
}

// Saves with every key, like the notes on books.
function TodoDialog({ todo, onClose }: { todo: Todo; onClose: () => void }) {
  return (
    <Dialog title="Edit to-do" onClose={onClose}>
      <label>To-do<input value={todo.title} autoComplete="off" onChange={e => store.update(d => changeTodo(d, todo.id, { title: e.target.value }))} /></label>
      <label>Notes
        <textarea rows={3} value={todo.notes} onChange={e => store.update(d => changeTodo(d, todo.id, { notes: e.target.value }))} />
      </label>
      {todo.steps.length > 0 && (
        <ul className="edit-steps">
          {todo.steps.map(s => (
            <li key={s.id} className="row">
              <input className="grow" aria-label="Step" value={s.title} autoComplete="off"
                onChange={e => store.update(d => changeStep(d, todo.id, s.id, { title: e.target.value }))} />
              <button type="button" aria-label={`Delete ${s.title}`} onClick={() => store.update(d => deleteStep(d, todo.id, s.id))}>✕</button>
            </li>
          ))}
        </ul>
      )}
      <AddLine label="Add a step" className="add-step" add={(d, text) => addSteps(d, todo.id, text)} />
      <div className="row">
        <button type="button" className="primary" onClick={onClose}>Done</button>
        <button type="button" onClick={() => {
          if (!confirm(`Delete "${todo.title}"?`)) return;
          onClose();
          store.update(d => deleteTodo(d, todo.id));
        }}>Delete to-do</button>
      </div>
    </Dialog>
  );
}

export function TodosPage() {
  const { todos } = useData();
  const { open, finished } = sortTodos(todos);
  const [spread, setSpread] = useState(false); // whether the pile of finished ones is laid out
  const [editId, setEditId] = useState<string | null>(null);
  const edited = todos.find(t => t.id === editId);
  const notes = (list: Todo[]) => <ul className="notes-board">{list.map(t => <Note key={t.id} todo={t} onEdit={() => setEditId(t.id)} />)}</ul>;
  return (
    <div className="page">
      <header className="todos-title">
        <h1>TO-DO</h1>
        <p>{open.length} to do · {finished.length} done</p>
      </header>
      <div className="board">
        <AddLine label="Add a to-do" className="add-todo" add={addTodos} />
        {open.length > 0 ? notes(open) : <p className="empty">{finished.length ? 'All done!' : 'What do you want to get done?'}</p>}
        {finished.length > 0 && (
          <section className="finished-todos">
            <button type="button" className="pile" aria-expanded={spread} aria-label={`${finished.length} done, ${spread ? 'put back on the pile' : 'show them'}`}
              onClick={() => setSpread(!spread)}>
              {/* The latest on top; a pile doesn't get higher than a few. */}
              {finished.slice(0, 4).reverse().map((t, i, sheets) => (
                <span key={t.id} className={`pile-note ${noteColor(t)}`} style={{ '--up': i } as CSSProperties}>
                  {i === sheets.length - 1 && <><b>✓ {finished.length} done</b><span>{t.title}</span></>}
                </span>
              ))}
            </button>
            {spread && notes(finished)}
          </section>
        )}
        <div className="celebration" aria-hidden />
      </div>
      {edited && <TodoDialog todo={edited} onClose={() => setEditId(null)} />}
    </div>
  );
}
