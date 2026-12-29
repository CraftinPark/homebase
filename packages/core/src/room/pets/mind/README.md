# The mind of a pet

Everything about what a pet is like, needs and feels is in this folder. It is meant to be changed often.

| File | What is in it |
| --- | --- |
| `traits.ts` | What it is born with |
| `quirks.ts` | Links that only one pet has, and nobody wrote |
| `needs.ts` | Hunger, thirst, sleep and the rest of the body |
| `feelings.ts` | Feelings and how they pull on each other, and what events do to them |
| `variables.ts` | The names of everything else that can be used in a term: senses, memory, rhythms |
| `terms.ts` | The small language in which all of these are written |
| `mind.ts` | How it all moves in time, what is remembered, and how a choice is made |

Outside of it: `../cat.ts` has what a cat can do and what makes it want to, and what it looks at (`interests`: mostly what it
feels like doing, even if it never gets up for it). `../gaze.ts` turns its eyes and head there, and `../places.ts` has the
places it can get attached to.

    traits ──┐             ┌── feelings pull on each other
    senses ──┼─> needs ──> feelings ──> wishes ──> a choice ──> what happens
    rhythms ─┘                 ^                      ^               │
                               └── events ────────────┴── bonds with places, habits, trust

- **No feeling stands for a behavior.** Most only change other feelings a little. A choice adds up many small terms.
- **There are no types of pets.** The files only say what pets have in common. By its `seed`, every pet weighs every term in its
  own way, a few even the other way around, and has quirks: unrelated things that together make it want or like something.
  No one can look up what a cat is like, only get to know it.
- **It is calm.** `stay` is what a cat does unless something is worth the effort of getting up, and then it takes its time.
  Times are in minutes, and each cat has its own idea of how long things take.
- **It has a rhythm.** Most of the day it naps, or stays where it is and looks around. In between, a few times a day, comes a spell in
  which it is `lively` and does one thing after another. How much each activity belongs to those is in `lively` in `../cat.ts`.
- **Places:** a pet gets attached to where it feels good. Whether it ends up with one favorite, a few, or none comes from
  its traits and from what happened to it.

To add a feeling: add its name and its terms in `feelings.ts`, and use it in the terms of others. Saved pets get it too.
To add something to do: add an entry to `ACTIVITIES` in `../cat.ts`. `pets.test.ts` lives through many hours with several
cats, and fails when one gets stuck, starves, never does something, or when all cats turn out alike.
