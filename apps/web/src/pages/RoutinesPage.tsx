import { SUNRISE, deleteRoutine, formatTimes, readRoutine, saveRoutine, stepAt, type Routine } from '@homebase/core';
import { useEffect, useRef, useState } from 'react';
import { Pixels } from '../Pixels';
import { store, useData } from '../store';
import { Dialog } from './Dialog';
import { onSubmit } from './fields';

const EXAMPLE = `Wake up - 7:00am-7:15am
- Water
- Stretch

Walk to work

Deep work 9am-12pm`;

// Minutes from midnight, kept up to date.
function useTime() {
  const read = () => new Date().getHours() * 60 + new Date().getMinutes();
  const [time, setTime] = useState(read);
  useEffect(() => {
    const timer = setInterval(() => setTime(read()), 15_000);
    return () => clearInterval(timer);
  }, []);
  return time;
}

function RoutineSheet({ routine, onEdit }: { routine: Routine; onEdit: () => void }) {
  const steps = readRoutine(routine.text);
  const now = stepAt(steps, useTime());
  return (
    <article className="sheet">
      <header className="row">
        <h2 className="grow">{routine.name}</h2>
        <button type="button" aria-label={`Edit ${routine.name}`} onClick={onEdit}>Edit</button>
      </header>
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={i} className={[s.start === null && 'between', i === now && 'now'].filter(Boolean).join(' ')} aria-current={i === now ? 'time' : undefined}>
            <span className="when">{formatTimes(s)}</span>
            <div>
              <h3>{s.title}{i === now && <small>now</small>}</h3>
              {s.details.length > 0 && <ul>{s.details.map((d, j) => <li key={j}>{d}</li>)}</ul>}
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}

function RoutineDialog({ routine, onClose }: { routine?: Routine; onClose: () => void }) {
  const form = useRef<HTMLFormElement>(null);
  function leave() {
    const text = String(new FormData(form.current!).get('text'));
    if (text.trim() === (routine?.text ?? '') || confirm('Close without saving your changes?')) onClose();
  }
  return (
    <Dialog title={routine ? 'Edit routine' : 'A new routine'} className="routine-dialog" onClose={leave}>
      <form ref={form} onSubmit={onSubmit(f => {
        store.update(d => saveRoutine(d, { name: String(f.get('name')), text: String(f.get('text')) }, routine?.id));
        onClose();
      })}>
        <label className="wide">Name<input name="name" autoComplete="off" defaultValue={routine?.name} placeholder="My routine" /></label>
        <label className="wide">Steps
          <textarea name="text" required rows={16} defaultValue={routine?.text} placeholder={EXAMPLE} />
        </label>
        <p className="muted wide">Write or paste it as text. A line with a time starts a step, and lines with a dash under it are its details. Leave an empty line between steps.</p>
        <button className="primary">Save</button>
        {routine && (
          <button type="button" onClick={() => {
            if (!confirm(`Delete "${routine.name}"?`)) return;
            store.update(d => deleteRoutine(d, routine.id));
            onClose();
          }}>Delete routine</button>
        )}
      </form>
    </Dialog>
  );
}

export function RoutinesPage() {
  const { routines } = useData();
  const [editing, setEditing] = useState<string | null>(null); // an id, or 'new'
  const routine = routines.find(r => r.id === editing);
  return (
    <div className="page">
      <header className="routines-title">
        <Pixels art={SUNRISE} size={4} />
        <div>
          <h1>ROUTINES</h1>
          <p>Just to look at. Nothing to check off.</p>
        </div>
      </header>
      {routines.map(r => <RoutineSheet key={r.id} routine={r} onEdit={() => setEditing(r.id)} />)}
      <button type="button" className="new-routine" onClick={() => setEditing('new')}><b>+</b>{routines.length > 0 ? 'Another routine' : 'Add a routine'}</button>
      {(routine || editing === 'new') && <RoutineDialog routine={routine} onClose={() => setEditing(null)} />}
    </div>
  );
}
