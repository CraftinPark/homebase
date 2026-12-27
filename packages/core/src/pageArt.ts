import type { Art } from './library';
import type { Page } from './pages';

// A small picture for each page, for menus. They match the big ones in the titles of the pages.
const COLORS = {
  o: '#171022', w: '#fff6e4', W: '#d9c7a2', r: '#ef6a5b', R: '#b8433f', y: '#ffd05e', Y: '#e8923a', b: '#6fc3f0', B: '#3f7fb5', g: '#86cc72', t: '#b5733f', T: '#7e4b29',
};
const art = (...rows: string[]): Art => ({ rows, colors: COLORS });
export const PAGE_ART: Record<Page, Art> = {
  home: art('..TTTTTTTT..', '..TttttttT..', '..TtTTTTtT..', '..TtTTTTtT..', '..TtTTTTtT..', '..TttttttT..', '..TttttyyT..', '..TtTTTTtT..', '..TtTTTTtT..', '..TtTTTTtT..', '..TttttttT..', '..TttttttT..'),
  books: art('............', '.wwww..wwww.', 'rwwwwwWwwwwr', 'rwWWWwWWWWwr', 'rwwwwwWwwwwr', 'rwWWWwWWWWwr', 'rwwwwwWwwwwr', 'rwWWwwWWWwwr', 'rwwwwwWwwwwr', 'rrrrrwWrrrrr', '.RRRRRRRRRR.', '............'),
  faith: art('............', '.oorrrrrrrr.', '.oRrrryyrrr.', '.oRrrryyrrr.', '.oRryyyyyyr.', '.oRryyyyyyr.', '.oRrrryyrrr.', '.oRrrryyrrr.', '.oRrrryyrrr.', '.oRwwwwwwww.', '.oWWWWWWWWW.', '.oorrrrrrrr.'),
  health: art('............', '..rrr..rrr..', '.rwwrrrrrrr.', 'rrwrrrrrrrrR', 'rrrrrrrrrrrR', 'rrrrrrrrrrrR', '.rrrrrrrrrR.', '..rrrrrrrR..', '...rrrrrR...', '....rrrR....', '.....rR.....', '............'),
  routines: art('............', '.....yy.....', '.y...yy...y.', '..y......y..', '....yyyy....', '...yyyyyy...', 'yy.yyyyyy.yy', '..yyyyyyyy..', '..YYYYYYYY..', '............', 'gggggggggggg', '.gggggggggg.'),
  todos: art('.....rr.....', '.wwwwrrwwww.', '.wwwwwwwwww.', '.wwwwwwwwBw.', '.wwwwwwwBBw.', '.wBwwwwBBww.', '.wBBwwBBwww.', '.wwBBBBwwww.', '.wwwBBwwwww.', '.wwwwwwwwww.', '.WWWWWWWWWW.', '............'),
  data: art('............', '.bbwwwwwwbb.', '.bbwwwBBwbbb', '.bbwwwBBwbbb', '.bbwwwwwwbbb', '.bbbbbbbbbbb', '.bbbbbbbbbbb', '.bwwwwwwwwbb', '.bwWWWWWWwbb', '.bwwwwwwwwbb', '.bwWWWWWWwbb', '.BBBBBBBBBBB'),
};
