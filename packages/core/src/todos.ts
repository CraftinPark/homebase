import { newId, type Data, type Todo, type TodoStep } from './data';

// Each line is one entry, so that a list can be pasted. Bullets and empty lines are left out.
export const linesOf = (text: string): string[] =>
  text.split(/\r?\n/).map(line => line.replace(/^\s*(?:[-*•]\s+)?(?:\[[ xX]?\]\s+)?/, '').trim()).filter(Boolean);

// Lines with a dash under a line without one are its steps, like the details in routines. Otherwise each line is a to-do.
export function addTodos(data: Data, text: string): Data {
  const added: Todo[] = [];
  let parent: Todo | null = null;
  for (const line of text.split(/\r?\n/)) {
    const [title] = linesOf(line);
    if (!title) continue;
    const isBullet = /^\s*[-*•]\s/.test(line);
    if (isBullet && parent) {
      parent.steps.push({ id: newId(), title, done: false });
      continue;
    }
    const todo: Todo = { id: newId(), title, notes: '', steps: [], finished: '' };
    added.push(todo);
    if (!isBullet) parent = todo;
  }
  return { ...data, todos: [...data.todos, ...added] };
}

export const changeTodo = (data: Data, id: string, change: Partial<Omit<Todo, 'id'>>): Data =>
  ({ ...data, todos: data.todos.map(t => (t.id === id ? { ...t, ...change } : t)) });

export const deleteTodo = (data: Data, id: string): Data => ({ ...data, todos: data.todos.filter(t => t.id !== id) });

// Its steps stay as they are, because a to-do can be good enough without all of them.
export const finishTodo = (data: Data, id: string, when = new Date().toISOString()): Data => changeTodo(data, id, { finished: when });
export const reopenTodo = (data: Data, id: string): Data => changeTodo(data, id, { finished: '' });

const changeSteps = (data: Data, id: string, change: (steps: TodoStep[]) => TodoStep[]): Data =>
  ({ ...data, todos: data.todos.map(t => (t.id === id ? { ...t, steps: change(t.steps) } : t)) });

export const addSteps = (data: Data, id: string, text: string): Data =>
  changeSteps(data, id, steps => [...steps, ...linesOf(text).map(title => ({ id: newId(), title, done: false }))]);

export const changeStep = (data: Data, id: string, stepId: string, change: Partial<Omit<TodoStep, 'id'>>): Data =>
  changeSteps(data, id, steps => steps.map(s => (s.id === stepId ? { ...s, ...change } : s)));

export const deleteStep = (data: Data, id: string, stepId: string): Data =>
  changeSteps(data, id, steps => steps.filter(s => s.id !== stepId));

export const stepsDone = ({ steps }: Todo) => steps.filter(s => s.done).length;

// Open ones in the order they were added, and finished ones with the latest first.
export const sortTodos = (todos: Todo[]) => ({
  open: todos.filter(t => !t.finished),
  finished: todos.filter(t => t.finished).sort((a, b) => b.finished.localeCompare(a.finished)),
});

export const NOTE_COLORS = ['yellow', 'green', 'pink', 'blue'] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];
// Each to-do keeps its color. An id starts with the time in 8 letters, one more for each to-do of a pasted list, so they take turns.
export const noteColor = ({ id }: Todo): NoteColor => NOTE_COLORS[(parseInt(id.slice(0, 8), 36) || 0) % NOTE_COLORS.length];
