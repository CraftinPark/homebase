import type { Art } from './library';
import type { ShopItem } from './shop';

// Small pictures for the kinds of things in Customize.
const COLORS = {
  o: '#241733', w: '#fff6e4', r: '#ef6a5b', R: '#b8433f', y: '#ffd05e', Y: '#d9953a', b: '#6fc3f0', B: '#3f86bd', g: '#86cc72', G: '#4b9150', p: '#c39bf0', P: '#8a63bd', t: '#c98a52', T: '#8d5a34',
};
const art = (...rows: string[]): Art => ({ rows, colors: COLORS });
export const KIND_ART: Record<ShopItem['kind'], Art> = {
  wall: art('.oooooooooo.', 'oppppppppPo.', 'opwppppppPoo', 'oppppppppPoo', '.ooooooooo.o', '.....ooooooo', '.....o......', '....ooo.....', '....oyo.....', '....oyo.....', '....oYo.....', '....ooo.....'),
  floor: art('oooooooooooo', 'ottttotttTto', 'ottttottttto', 'oTTTTotTTTTo', 'oooooooooooo', 'ottotttttoto', 'ottotttttoto', 'oTToTTTTToTo', 'oooooooooooo', 'otttttottTto', 'oTTTTToTTTTo', 'oooooooooooo'),
  mat: art('............', '............', 'w.oooooooo.w', '.orrrrrrrro.', 'woryyyyyyrow', '.oryrrrryro.', 'woryrwwryrow', '.oryrrrryro.', 'woryyyyyyrow', '.oRRRRRRRRo.', 'w.oooooooo.w', '............'),
  outside: art('oooooooooooo', 'otttttttttto', 'otbbbttbyyto', 'otbwbttbyyto', 'otwwwttbbbto', 'otttttttttto', 'otbbbttbbbto', 'otbbgttgbbto', 'otgggttgggto', 'otGGGttGGGto', 'otttttttttto', 'oooooooooooo'),
  clock: art('...oooooo...', '..oyyyyyyo..', '.oywwwwwwyo.', 'oywwwowwwwyo', 'oywwwowwwwyo', 'oywwwowwwwyo', 'oywwwoooowyo', 'oywwwwwwwwyo', 'oywwwwwwwwyo', '.oYwwwwwwYo.', '..oYYYYYYo..', '...oooooo...'),
  costume: art('...oooooo...', '..otttttto..', '.ottttttttTo', '.otttwwtttTo', '.otwwwwwwtTo', '.otwowwowtTo', '.otwowwowtTo', '..owwrrwwoo.', '...oooooo...', '..obbbbbbo..', '.obbbbbbbBo.', '.oooooooooo.'),
};

// The paint pot and brush of the title.
export const PAINT_POT: Art = art(
  '.............oo.', '............oYyo', '...........oYyo.', '..........oYyo..', '...oooooooowwo..', '..owwwwwwowwo...', '.orrrrrrrorro...', '.oorrrrrrrroo...',
  '.oboorrrrooBo...', '.obrboooorbBo...', '.obrbbbbbrbBo...', '.obrbbbbbbbBo...', '.obbbwwwbbbBo...', '.obbbbbbbbbBo...', '..obbbbbbbBo....', '...oooooooo.....',
);
