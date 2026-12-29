import { today, type Data } from './data';
import { isPartlyRead, chapterProgress } from './books';
import { addDays, weekStart, weeklyAverages } from './health';
import { levelAt } from './rest';
import { DAILY_GIFT, earn } from './rewards';

// What each activity earns. Coins are for showing up: small things that come back every day. XP is for growing: only what
// stays done. Routines have nothing to check off, and faith is not measured, so neither earns anything.
// An ordinary day brings 60 to 100 coins, so something small from the shop every day or two, and a whole theme in weeks.
export const EARN = {
  meal: 5, weighIn: 5, sleep: 20, step: 5, chapter: 10, // coins
  todo: 20, book: 100, goalWeight: 150, // XP
};
export const CHAPTERS_A_DAY = 5; // that earn, so that ticking off an old book at once is not a fortune

export const WAYS_TO_EARN: { what: string; coins?: number; xp?: number }[] = [
  { what: 'The daily gift', coins: DAILY_GIFT.coins },
  { what: 'A full battery in the morning', coins: EARN.sleep },
  { what: `A chapter read, up to ${CHAPTERS_A_DAY} a day`, coins: EARN.chapter },
  { what: 'A step of a to-do', coins: EARN.step },
  { what: 'Breakfast, lunch or dinner logged', coins: EARN.meal },
  { what: 'A weigh-in, once a day', coins: EARN.weighIn },
  { what: 'A finished to-do', xp: EARN.todo },
  { what: 'A finished book', xp: EARN.book },
  { what: 'Your goal weight reached', xp: EARN.goalWeight },
];

const sideOf = (kg: number, goal: number) => Math.sign(Math.round((kg - goal) * 10));

// `after`, with what was earned by the change from `before`. Undoing something keeps what it earned, and doing it again
// earns nothing, because each thing earns under its own id.
export function rewarded(before: Data, after: Data, now = new Date()): Data {
  const day = today(now), isRecent = (date: string, days: number) => date <= day && date >= addDays(day, -days);
  let data = after;
  const give = (id: string, { coins = 0, xp = 0 }) => { data = earn(data, { id, coins, xp }); };

  if (after.todos !== before.todos) for (const todo of after.todos) {
    const old = before.todos.find(t => t.id === todo.id);
    if (!old || old === todo) continue;
    if (todo.finished && !old.finished) give(`todo-${todo.id}`, { xp: EARN.todo });
    for (const step of todo.steps) if (step.done && old.steps.some(s => s.id === step.id && !s.done)) give(`step-${step.id}`, { coins: EARN.step });
  }

  if (after.books !== before.books) for (const book of after.books) {
    const old = before.books.find(b => b.id === book.id);
    if (old === book) continue;
    // Not books that were read long ago and are only put on the shelf now. One that was stopped earns for what was read.
    if (book.status === 'read' && old?.status !== 'read' && isRecent(book.finished, 7))
      give(`book-${book.id}`, { xp: Math.round(EARN.book * (isPartlyRead(book) ? chapterProgress(book).percent / 100 : 1)) });
    if (book.status !== 'read') for (const chapter of book.chapters) {
      if (!chapter.done || !old?.chapters.some(c => c.id === chapter.id && !c.done)) continue;
      const ofDay = `chapter-${day}-`, earned = data.earned.filter(e => e.id.startsWith('chapter-'));
      if (earned.some(e => e.id.endsWith(`-${chapter.id}`)) || earned.filter(e => e.id.startsWith(ofDay)).length >= CHAPTERS_A_DAY) continue;
      give(ofDay + chapter.id, { coins: EARN.chapter });
    }
  }

  // Not snacks, so that nobody eats one for the coins. Yesterday counts too, for a dinner that is logged after midnight.
  if (after.foods !== before.foods) for (const food of after.foods)
    if (!before.foods.includes(food) && food.meal && food.meal !== 'snack' && isRecent(food.date, 1)) give(`meal-${food.date}-${food.meal}`, { coins: EARN.meal });

  if (after.weights !== before.weights) for (const weight of after.weights) {
    if (before.weights.includes(weight) || !isRecent(weight.date, 1)) continue;
    give(`weighin-${weight.date}`, { coins: EARN.weighIn });
    // Reached when the average of this week is there, or beyond, and that of the week before was not.
    const goal = after.weightGoal, [last, week] = weeklyAverages(after.weights).slice(-2);
    if (!goal || !week || week.start !== weekStart(day)) continue;
    const from = sideOf(last.kg, goal);
    if (from !== 0 && sideOf(week.kg, goal) !== from) give(`goalweight-${goal.toFixed(1)}`, { xp: EARN.goalWeight });
  }

  if (before.rest.asleep && !after.rest.asleep && levelAt(before.rest, now.getTime()) >= 1) give(`sleep-${day}`, { coins: EARN.sleep });
  return data;
}
