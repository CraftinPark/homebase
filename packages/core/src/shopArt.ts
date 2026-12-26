import type { Art } from './library';
import type { GroupId, ShopItem, ShopPart } from './shop';

// Small pictures for the kinds of things in Customize.
const COLORS = {
  o: '#241733', w: '#fff6e4', r: '#ef6a5b', R: '#b8433f', y: '#ffd05e', Y: '#d9953a', b: '#6fc3f0', B: '#3f86bd', g: '#86cc72', G: '#4b9150', p: '#c39bf0', P: '#8a63bd', t: '#c98a52', T: '#8d5a34',
};
const art = (...rows: string[]): Art => ({ rows, colors: COLORS });
export const KIND_ART: Record<ShopItem['kind'], Art> = {
  wall: art('.oooooooooo.', 'obbbbbbbbBo.', 'obwbbbbbbBoo', 'obbbbbbbbBoo', '.ooooooooo.o', '.....ooooooo', '.....o......', '....ooo.....', '....oyo.....', '....oyo.....', '....oYo.....', '....ooo.....'),
  floor: art('oooooooooooo', 'ottttotttTto', 'ottttottttto', 'oTTTTotTTTTo', 'oooooooooooo', 'ottotttttoto', 'ottotttttoto', 'oTToTTTTToTo', 'oooooooooooo', 'otttttottTto', 'oTTTTToTTTTo', 'oooooooooooo'),
  mat: art('............', '............', 'w.oooooooo.w', '.orrrrrrrro.', 'woryyyyyyrow', '.oryrrrryro.', 'woryrwwryrow', '.oryrrrryro.', 'woryyyyyyrow', '.oRRRRRRRRo.', 'w.oooooooo.w', '............'),
  outside: art('oooooooooooo', 'otttttttttto', 'otbbbttbyyto', 'otbwbttbyyto', 'otwwwttbbbto', 'otttttttttto', 'otbbbttbbbto', 'otbbgttgbbto', 'otgggttgggto', 'otGGGttGGGto', 'otttttttttto', 'oooooooooooo'),
  clock: art('...oooooo...', '..oyyyyyyo..', '.oywwwwwwyo.', 'oywwwowwwwyo', 'oywwwowwwwyo', 'oywwwowwwwyo', 'oywwwoooowyo', 'oywwwwwwwwyo', 'oywwwwwwwwyo', '.oYwwwwwwYo.', '..oYYYYYYo..', '...oooooo...'),
  bed: art('............', 'oo..........', 'oto.........', 'oto......oo.', 'otooooooooto', 'otwwobbbboto', 'otwwobbbboto', 'otoooBBBBoto', 'ottttttttTto', 'oTTTTTTTTTTo', 'oo........oo', '............'),
  books: art('oooooooooooo', 'otttttttttto', 'otrobyogorto', 'otrobyogorto', 'otrobyogorto', 'otttttttttto', 'otgoryobopto', 'otgoryobopto', 'otgoryobopto', 'otttttttttto', 'oTTTTTTTTTTo', 'oooooooooooo'),
  board: art('oooooooooooo', 'otttttttttto', 'otYYYYYYYYto', 'otYyyYbbbYto', 'otYyyYbbbYto', 'otYyyYbbbYto', 'otYYYYYYYYto', 'otYrrrYggYto', 'otYrrrYggYto', 'otYYYYYYYYto', 'otttttttttto', 'oooooooooooo'),
  desk: art('............', '.......ooo..', '......oyyyo.', '......oyyyo.', '.wwwo...o...', '.wwwo..ooo..', 'oooooooooooo', 'otttttttttto', 'oooooooooooo', 'oto...otttto', 'oto...otyTto', 'ooo...oooooo'),
  fridge: art('..oooooooo..', '..obbbbbbo..', '..obwbbbbo..', '..obwbbbbo..', '..oooooooo..', '..obbbbbbo..', '..obwbyybo..', '..obwbyybo..', '..obwbbbbo..', '..obbbbbBo..', '..oBBBBBBo..', '..oo....oo..'),
  music: art('.oooooooooo.', '.oyyyyyyyyo.', '.oyyyyyyyyo.', '.oyooooooyo.', '.oyo....oyo.', '.oyo....oyo.', '.oyo....oyo.', 'ooyo..oooyo.', 'oyyyo.oyyyo.', 'oyyYo.oyyYo.', 'oyYYo.oyYYo.', '.ooo...ooo..'),
  costume: art('......ooo...', '....oobbo...', '....obBo....', '...obbbbo...', '...obybbo...', '..obyyybBo..', '..obbybbBo..', '.oryyyyyyro.', 'oooooooooooo', 'obbbbbbbbbbo', '.oBBBBBBBBo.', '..oooooooo..'),
};

// The paint pot and brush of the title.
export const PAINT_POT: Art = art(
  '.............oo.', '............oYyo', '...........oYyo.', '..........oYyo..', '...oooooooowwo..', '..owwwwwwowwo...', '.orrrrrrrorro...', '.oorrrrrrrroo...',
  '.oboorrrrooBo...', '.obrboooorbBo...', '.obrbbbbbrbBo...', '.obrbbbbbbbBo...', '.obbbwwwbbbBo...', '.obbbbbbbbbBo...', '..obbbbbbbBo....', '...oooooooo.....',
);

export const GROUP_ART: Record<GroupId, Art> = {
  you: art('...oooooo...', '..otttttto..', '.ottttttttTo', '.otttwwtttTo', '.otwwwwwwtTo', '.otwowwowtTo', '.otwowwowtTo', '..owwrrwwoo.', '...oooooo...', '..obbbbbbo..', '.obbbbbbbBo.', '.oooooooooo.'),
  room: art('.....oo.....', '....orro....', '...orrrro...', '..orrrrrro..', '.orrrrrrrro.', 'orrrrrrrrrro', 'oowwwwwwwwoo', '.owbbwwttwo.', '.owbbwwttwo.', '.owwwwwtywo.', '.owwwwwttwo.', '.oooooooooo.'),
  furniture: art('..oooooooo..', '.oggggggggo.', '.oggggggggo.', '.oggggggggo.', 'oooggggggooo', 'oggooooooggo', 'oggogggGoggo', 'oggoGGGGoggo', 'oggooooooggo', 'oGGGGGGGGGGo', 'oooooooooooo', '.oo......oo.'),
  themes: art('.....oo.....', '....oyyo....', '....oyyo....', '...oyyyyo...', 'oooyyyyyyooo', 'oyyyywwyyyyo', '.oyyyyyyyYo.', '..oyyyyyYo..', '..oyyyyyYo..', '.oyyyYYyyYo.', '.oyYoooYyYo.', '.ooo...oooo.'),
};
export const GIFT_ART: Art = art('..oo....oo..', '.oyyo..oyyo.', '.oyyyooyyyo.', '..ooyyyyoo..', 'oooooooooooo', 'orrrryyrrrro', 'orrrryyrrrro', 'oooooooooooo', '.orrryyrrRo.', '.orrryyrrRo.', '.oRRRYYRRRo.', '.oooooooooo.');
export const partArt = (part: ShopPart) => (part === 'look' ? GROUP_ART.you : KIND_ART[part]);
