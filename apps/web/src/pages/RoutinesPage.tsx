import { SUNRISE, deleteRoutine, formatTimes, saveRoutine, stepAt, type Routine, type Step } from '@homebase/core';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Pixels } from '../Pixels';
import { store, useData } from '../store';
import { useTime } from '../time';
import { Dialog } from './Dialog';
import { onSubmit } from './fields';

function RoutineSheet({ routine, onEdit }: { routine: Routine; onEdit: () => void }) {
  const { steps } = routine;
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

// A step while it is edited. The times are as in a time field: HH:MM, or empty.
interface Draft { key: number; start: string; end: string; title: string; details: { key: number; text: string }[] }
let lastKey = 0;
const toField = (time: number | null) => (time === null ? '' : `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(time % 60).padStart(2, '0')}`);
const fromField = (time: string) => (time ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)) : null);
const draftOf = ({ title, start, end, details }: Step): Draft =>
  ({ key: ++lastKey, title, start: toField(start), end: toField(end), details: details.map(text => ({ key: ++lastKey, text })) });
const newDraft = (start = ''): Draft => ({ key: ++lastKey, start, end: '', title: '', details: [] });
const stepsOf = (drafts: Draft[]): Step[] =>
  drafts.map(({ title, start, end, details }) => ({ title, start: fromField(start), end: fromField(end), details: details.map(d => d.text) }));

function StepFields({ draft, number, required, onChange, onRemove }: {
  draft: Draft; number: number; required: boolean; onChange: (change: Partial<Draft>) => void; onRemove?: () => void;
}) {
  const { details } = draft;
  const box = useRef<HTMLLIElement>(null);
  const add = (after: number) => {
    flushSync(() => onChange({ details: [...details.slice(0, after), { key: ++lastKey, text: '' }, ...details.slice(after)] }));
    box.current!.querySelectorAll<HTMLInputElement>('.step-detail input')[after].focus();
  };
  return (
    <li ref={box} className="step-fields" aria-label={`Step ${number}`}>
      <label className="step-start">Start<input type="time" required={required} value={draft.start} onChange={e => onChange({ start: e.target.value })} /></label>
      <label className="step-end">End<input type="time" value={draft.end} onChange={e => onChange({ end: e.target.value })} /></label>
      <button type="button" className="step-remove" aria-label={`Remove step ${number}`} disabled={!onRemove} onClick={onRemove}>✕</button>
      <label className="step-name">What<input required={required} autoComplete="off" placeholder="Deep work" value={draft.title} onChange={e => onChange({ title: e.target.value })} /></label>
      {details.map((d, i) => (
        <div key={d.key} className="step-detail">
          <input aria-label={`Detail ${i + 1}`} autoComplete="off" value={d.text}
            onChange={e => onChange({ details: details.map(o => (o === d ? { ...d, text: e.target.value } : o)) })}
            onKeyDown={e => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
              e.preventDefault(); // goes on to the next detail instead of saving
              if (d.text.trim()) add(i + 1);
            }} />
          <button type="button" aria-label={`Remove detail ${i + 1}`} onClick={() => onChange({ details: details.filter(o => o !== d) })}>✕</button>
        </div>
      ))}
      <button type="button" className="add-detail" onClick={() => add(details.length)}>+ Detail</button>
    </li>
  );
}

function RoutineDialog({ routine, onClose }: { routine?: Routine; onClose: () => void }) {
  const [name, setName] = useState(routine?.name ?? '');
  const [drafts, setDrafts] = useState(() => routine?.steps.map(draftOf) ?? [newDraft()]);
  const list = useRef<HTMLOListElement>(null);
  const state = JSON.stringify([name, stepsOf(drafts)]), [saved] = useState(state);
  const isUsed = (d: Draft) => d.title.trim() !== '' || d.details.some(o => o.text.trim());
  const used = drafts.filter(isUsed);
  function addStep() {
    const last = drafts[drafts.length - 1];
    flushSync(() => setDrafts([...drafts, newDraft(last?.end)])); // it goes on where the last one ends
    const row = list.current!.lastElementChild!;
    row.querySelector<HTMLInputElement>('.step-name input')!.focus({ preventScroll: true });
    list.current!.nextElementSibling!.scrollIntoView({ block: 'nearest' }); // the button below it, for one more
  }
  return (
    <Dialog title={routine ? 'Edit routine' : 'A new routine'} className="routine-dialog"
      onClose={() => { if (state === saved || confirm('Close without saving your changes?')) onClose(); }}>
      <form onSubmit={onSubmit(() => {
        store.update(d => saveRoutine(d, { name, steps: stepsOf(used) }, routine?.id));
        onClose();
      })}>
        <label className="wide">Name<input name="name" autoComplete="off" value={name} onChange={e => setName(e.target.value)} placeholder="My routine" /></label>
        <ol ref={list} className="step-editor">
          {drafts.map((d, i) => (
            // A step that was added but left empty is just not saved.
            <StepFields key={d.key} draft={d} number={i + 1} required={isUsed(d) || (i === 0 && used.length === 0)}
              onChange={change => setDrafts(all => all.map(o => (o.key === d.key ? { ...o, ...change } : o)))}
              onRemove={drafts.length > 1 ? () => setDrafts(all => all.filter(o => o.key !== d.key)) : undefined} />
          ))}
        </ol>
        <button type="button" className="add-routine-step wide" onClick={addStep}>+ Add a step</button>
        <p className="muted wide">Steps go in order of their start when you save.</p>
        <div className="routine-actions">
          <button className="primary">Save</button>
          {routine && (
            <button type="button" onClick={() => {
              if (!confirm(`Delete "${routine.name}"?`)) return;
              store.update(d => deleteRoutine(d, routine.id));
              onClose();
            }}>Delete routine</button>
          )}
        </div>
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
