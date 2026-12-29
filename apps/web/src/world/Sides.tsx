import { addTodos, changeStep, finishTodo, formatLength, formatTime, lastBegun, sortTodos, stepAt, stepLengths, stepsDone, type Todo } from '@homebase/core';
import { Fragment, useEffect, useRef, useState } from 'react';
import { pageHref } from '../navigation';
import { celebrateStep } from '../pages/celebrate';
import { AddLine } from '../pages/TodosPage';
import { updateAndEarn } from '../rewards';
import { useData } from '../store';
import { useTime } from '../time';

// Beside the room, when the window is wide enough: when things happen today on the left, and what to do on the right.
const CHOSEN = 'homebase-side-routine'; // which routine, on this device

function Today() {
  const { routines } = useData();
  const time = useTime();
  const [chosen, setChosen] = useState(() => localStorage.getItem(CHOSEN));
  const routine = routines.find(r => r.id === chosen) ?? routines[0];
  const steps = routine?.steps ?? [];
  const now = stepAt(steps, time);
  const begun = lastBegun(steps, time);
  const lengths = stepLengths(steps);
  const passed = now < 0 ? 0 : (time - steps[now].start! + 24 * 60) % (24 * 60); // minutes of the step of the moment
  const total = lengths.reduce((sum, l) => sum + l.length + l.free, 0);
  const list = useRef<HTMLOListElement>(null);
  // Only the list scrolls to the step of the moment, not the page.
  useEffect(() => {
    const el = list.current, step = el?.querySelector<HTMLElement>(`[data-step="${Math.max(now, begun)}"]`);
    if (el && step) el.scrollTop = step.offsetTop - el.clientHeight / 3;
  }, [routine?.id, routine?.steps, now, begun]);
  return (
    <aside className="room-side side-today" aria-label="Today">
      <h2><a href={pageHref('routines')}>Today</a></h2>
      {routines.length > 1 && (
        <select aria-label="Routine" value={routine.id} onChange={e => {
          localStorage.setItem(CHOSEN, e.target.value);
          setChosen(e.target.value);
        }}>
          {routines.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      )}
      {routine ? (
        // As in a calendar, each step is as high as it is long, with free time between them, as far as the texts fit.
        // In a low window the longest still stand out, and the list scrolls.
        <ol ref={list} style={{ maxHeight: steps.length * 40 + total }}>
          {steps.map((s, i) => (
            <Fragment key={i}>
              <li data-step={i} className={i === now ? 'side-now' : i <= begun ? 'side-past' : undefined} aria-current={i === now ? 'time' : undefined}
                style={{ flexGrow: lengths[i].length, ...(i === now && { '--passed': `${passed / lengths[i].length * 100}%` }) }}>
                <time>{s.start !== null && formatTime(s.start)}</time>
                <div style={{ minHeight: lengths[i].length / 4 }}>
                  {s.title}
                  {i === now && <small>{formatLength(lengths[i].length - passed)} left</small>}
                  {i === now && s.details.length > 0 && <ul>{s.details.map((d, j) => <li key={j}>{d}</li>)}</ul>}
                </div>
              </li>
              {lengths[i].free > 0 && <li className="side-free" aria-hidden style={{ flexGrow: lengths[i].free }} />}
            </Fragment>
          ))}
        </ol>
      ) : <p><a href={pageHref('routines')}>Add a routine</a> to see your day here.</p>}
    </aside>
  );
}

// Its next step, or the to-do itself when no step is left.
function Next({ todo }: { todo: Todo }) {
  const step = todo.steps.find(s => !s.done);
  return (
    <li>
      {step && <small><span>{todo.title}</span> {stepsDone(todo)}/{todo.steps.length}</small>}
      <label>
        {/* A new box for each step, so that the next one doesn't start out ticked. */}
        <input key={step?.id ?? todo.id} type="checkbox" checked={false} onChange={e => {
          celebrateStep(e.currentTarget);
          updateAndEarn(d => (step ? changeStep(d, todo.id, step.id, { done: true }) : finishTodo(d, todo.id)), e.currentTarget);
        }} />
        <span>{step?.title ?? todo.title}</span>
      </label>
    </li>
  );
}

function ToDo() {
  const { open } = sortTodos(useData().todos);
  return (
    <aside className="room-side side-todo" aria-label="To-do">
      <h2><a href={pageHref('todos')}>To-do</a></h2>
      {open.length > 0 ? <ul>{open.map(t => <Next key={t.id} todo={t} />)}</ul> : <p>Nothing to do. Enjoy your room!</p>}
      <AddLine label="Add a to-do" className="side-add" add={addTodos} />
      <div className="celebration" aria-hidden />
    </aside>
  );
}

export const Sides = () => <><Today /><ToDo /></>;
