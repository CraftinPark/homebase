import { paintArm, paintRecord, paintScreen, type Suite } from './suite';

// The furniture that everyone starts with, of warm wood.
export const CLASSIC: Suite = {
  back: '#2e1a12', plank: '#5e3823', bookend: ['#6b4128', '#7a4a2b'], noteShade: '#8f6238',
  shelf(r, x, y) {
    r('#4a2b1b', x, y - 26, 48, 41);
    r('#7a4a2b', x + 1, y - 25, 46, 37);
    r('#94603a', x + 1, y - 25, 1, 37); // light on the left edge of each side
    r('#94603a', x + 45, y - 25, 1, 37);
    // A molding along the top, and a base with an arch cut out.
    r('#a56c42', x, y - 32, 48, 5); // its top, seen from above, as deep as the bookcase
    r('#b57a4c', x, y - 27, 48, 1);
    r('#94603a', x, y - 26, 48, 1);
    r('#4a2b1b', x + 1, y - 25, 46, 1);
    r('#7a4a2b', x + 1, y + 12, 46, 2);
    r('#2a1812', x + 6, y + 13, 36, 2);
  },
  table(r, x, y) {
    r('#5b3622', x + 2, y + 2, 4, 13);
    r('#5b3622', x + 26, y + 2, 4, 13);
    r('#7a4a2b', x + 6, y + 2, 20, 3);
    r('rgba(20,16,30,.25)', x + 2, y + 2, 28, 1); // under its top
    r('#94603a', x, y - 5, 32, 7);
    r('#b57a4c', x, y - 5, 32, 2);
  },
  lowcase(r, x, y) {
    r('#4a2b1b', x, y - 4, 44, 19);
    r('#7a4a2b', x + 1, y - 3, 42, 17);
    r('#94603a', x + 1, y - 3, 1, 17);
    r('#a56c42', x, y - 8, 44, 4);
    r('#b57a4c', x, y - 4, 44, 1);
    r('#94603a', x + 2, y + 4, 40, 1);
    r('#94603a', x + 2, y + 12, 40, 1);
    r('#2a1812', x + 5, y + 14, 34, 1);
  },
  desk(r, x, y) {
    r('#5b3622', x + 1, y + 2, 4, 13);
    r('#5b3622', x + 31, y + 2, 16, 13);
    r('#7a4a2b', x + 32, y + 4, 14, 4);
    r('#7a4a2b', x + 32, y + 9, 14, 4);
    r('#e8b04a', x + 38, y + 5, 2, 1);
    r('#e8b04a', x + 38, y + 10, 2, 1);
    r('#94603a', x, y - 6, 48, 8);
    r('#b57a4c', x, y - 6, 48, 2);
    r('rgba(20,16,30,.25)', x + 1, y + 2, 4, 1); // under the desk's top
    r('rgba(20,16,30,.25)', x + 31, y + 2, 16, 2);
  },
  desklamp(r, x, y, { on }) {
    r('rgba(38,20,48,.26)', x + 6, y - 4, 6, 1);
    r('#2b2440', x + 6, y - 5, 6, 1);
    r('#2b2440', x + 9, y - 14, 1, 9);
    r(on ? '#e8b04a' : '#a87d3a', x + 5, y - 18, 7, 4);
    r(on ? '#fff2c0' : '#7d6138', x + 5, y - 14, 7, 1);
  },
  // A nightstand right against the bed, which hides all but its top.
  bedlamp(r, x, y, { on }) {
    r('#94603a', x + 4, y + 5, 13, 11);
    r('#b57a4c', x + 4, y + 5, 13, 1);
    r('#7a4a2b', x + 16, y + 6, 1, 10);
    r('#2b2440', x + 8, y + 10, 4, 1);
    r('#2b2440', x + 9, y + 6, 2, 4);
    r(on ? '#e8b04a' : '#a87d3a', x + 7, y, 6, 3);
    r(on ? '#e8b04a' : '#a87d3a', x + 6, y + 3, 8, 2);
    r(on ? '#fff2c0' : '#7d6138', x + 6, y + 5, 8, 1);
  },
  lamp(r, x, y, { on }) {
    r('#2b2440', x + 4, y + 12, 8, 2);
    r('#2b2440', x + 7, y - 14, 2, 26);
    const shade = on ? '#f0d9a0' : '#b5a27a';
    r(shade, x + 4, y - 24, 8, 2);
    r(shade, x + 3, y - 22, 10, 4);
    r(on ? '#fff2c0' : '#a08d68', x + 2, y - 18, 12, 4);
  },
  bed(r, x, y) {
    r('#3a2218', x + 1, y + 28, 3, 3);
    r('#3a2218', x + 43, y + 28, 3, 3);
    r('#5b3622', x + 3, y + 24, 42, 5);
    r('#7a4a2b', x + 3, y + 24, 42, 1);
    r('#f3ead8', x + 4, y - 1, 40, 19);
    r('#cfc3ac', x + 4, y + 18, 40, 6);
    r('#d8ccb6', x + 6, y + 3, 10, 13);
    r('#ffffff', x + 6, y + 2, 10, 12);
    // The blanket hangs over the side, with its edge folded back.
    r('#5a6fb5', x + 19, y - 1, 25, 19);
    r('#48599a', x + 19, y + 18, 25, 5);
    r('#7387cc', x + 19, y - 1, 4, 19);
    r('#5f72b6', x + 19, y + 18, 4, 5);
    // The headboard, and a lower board at the foot.
    r('#5b3622', x, y - 10, 4, 39);
    r('#7a4a2b', x, y - 10, 3, 27);
    r('#94603a', x, y - 10, 4, 1);
    r('#5b3622', x + 44, y - 3, 3, 32);
    r('#7a4a2b', x + 44, y - 3, 2, 21);
    r('#94603a', x + 44, y - 3, 3, 1);
  },
  // Cork.
  board(r, x, y) {
  r('#5b3622', x, y, 34, 21);
  r('#8a5a36', x, y, 34, 20);
  r('#a56c42', x, y, 34, 1);
  r('#c28d58', x + 2, y + 2, 30, 17);
  r('#8f6238', x + 2, y + 2, 30, 1); // the frame's shadow
  for (const [dx, dy] of [[5, 6], [12, 5], [22, 4], [30, 9], [3, 15], [9, 11], [13, 17], [17, 9], [21, 13], [26, 7], [30, 17]]) r('#d3a06a', x + dx, y + dy, 1, 1);
  },
  // Small and retro.
  fridge(r, x, y) {
    r('#2b2440', x + 5, y + 13, 3, 2);
    r('#2b2440', x + 24, y + 13, 3, 2);
    r('#4f8f8c', x + 3, y - 26, 26, 39);
    r('#4f8f8c', x + 4, y - 27, 24, 1);
    r('#a5dcd3', x + 4, y - 26, 24, 2); // its top
    r('#7cc4bb', x + 4, y - 24, 23, 11); // the freezer's door
    r('#7cc4bb', x + 4, y - 11, 23, 23);
    r('#a5dcd3', x + 4, y - 24, 1, 11);
    r('#a5dcd3', x + 4, y - 11, 1, 23);
    r('#3a6d6b', x + 4, y - 13, 24, 2);
    for (const [hy, height] of [[-21, 6], [-8, 9]]) {
      r('#e8eef2', x + 7, y + hy, 1, height);
      r('#8f96a6', x + 8, y + hy, 1, height);
    }
    // A note and two magnets.
    r('#f4eadb', x + 14, y - 6, 7, 8);
    r('#e2574f', x + 17, y - 7, 2, 2);
    r('#b9a98f', x + 15, y - 3, 5, 1);
    r('#b9a98f', x + 15, y - 1, 4, 1);
    r('#ffd76a', x + 23, y - 4, 2, 2);
  },
  // Dark gray, like a hi-fi, on a small cabinet.
  music(r, x, y, player) {
    r('#2c2b3d', x, y - 1, 22, 14);
    r('#45445c', x + 1, y + 1, 20, 11);
    r('#7d7b99', x, y - 2, 22, 2);
    r('#1d1b29', x + 1, y + 13, 3, 2);
    r('#1d1b29', x + 18, y + 13, 3, 2);
    r('#120d18', x + 2, y + 2, 18, 9);
    paintScreen(r, x + 2, y + 2, player, ['#3d4a4c', '#6f9a93', '#6ff2d0']);
    r('#66647f', x, y - 12, 22, 7);
    r('#38374b', x, y - 5, 22, 3);
    paintRecord(r, x + 2, y - 11, player, ['#17131f', '#5a5270', '#e2574f', '#ffe3c0']);
    r('#e4e6ee', x + 18, y - 12, 2, 2);
    paintArm(r, x, y, player, '#e4e6ee');
  },
};
