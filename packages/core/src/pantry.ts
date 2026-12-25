import { FOOD_DATABASE } from './foodDatabase';
import type { Art } from './library';

// Pixel art for the Health page. The colors are shared by all foods.
const COLORS = {
  o: '#2a1a20', w: '#fff6e4', W: '#d9c9b4', r: '#e0604f', R: '#a63a3a', y: '#ffd05e', Y: '#dd9a30', g: '#86bd68', G: '#4b8a4b',
  b: '#b5733f', B: '#6f4126', t: '#edbf80', c: '#f08a6c', C: '#b9523f', p: '#f7b3a8', P: '#dd857f', k: '#6a9fdc', K: '#3f689f', h: '#e3f6f5', n: '#34405e',
};
const art = (rows: string[], colors = {}): Art => ({ rows, colors: { ...COLORS, ...colors } });
const bowl = (top: string[], c: string, C: string) => art([
  ...top, 'oooooooooooooooo', 'occcccccccccccCo', '.occcccccccccCo.', '.occcccccccccCo.', '..ooccccccCCoo..', '....oooooooo....',
], { c, C });

const FOOD_ART = {
  bowl: bowl(['...oooooooooo...', '..oggyywwrrbbo..', '.oggGyYwwrRbBbo.'], '#5b6b8f', '#3d4968'),
  rice: bowl(['.....oooooo.....', '...oowwwwwwoo...', '..owwwwwwwwWwo..', '.owwwwwwwwwwWWo.'], '#6a9fdc', '#3f689f'),
  soup: bowl(['....W.....W.....', '.....W.....W....', '....W.....W.....', '..oooooooooooo..', '.orrRrrgrrrRrro.'], '#4a4152', '#332c3a'),
  noodles: bowl(['...........oo.oo', '..........oo.oo.', '...oooooooo.oo..', '..oyyYyyyooYoo..', '.oyYyyYyyyYyyyo.'], '#e0604f', '#a63a3a'),
  salad: bowl(['....oooooooo....', '..oogGgrgGggoo..', '.ogGggggGgrrGgo.'], '#c98a52', '#94603a'),
  plate: art(['......oooo......', '....oorrrroo....', '...oyyrrRryyo...', '..oyYyyYyyYyyo..', 'owwwwwwwwwwwwwwo', '.oWWWWWWWWWWWWo.', '..oooooooooooo..']),
  burger: art([
    '....oooooooo....', '..oottttttttoo..', '.ottwttwttwttto.', '.otttttttttttto.', 'oggggggggggggggo', '.oBBBBBBBBBBBBo.', '.oyyyyyyyyyyyyo.',
    '.otttttttttttto.', '..oooooooooooo..',
  ]),
  sandwich: art([
    '........oo......', '......oottoo....', '....oottttttoo..', '..oottttttttttoo', '..oggggggggggggo', '..orrrrrrrrrrrro', '..owwwwwwwwwwwwo',
    '..obbbbbbbbbbbbo', '..oooooooooooooo',
  ]),
  bread: art([
    '..oooooooooo..', '.obbbbbbbbbbo.', 'obttttttttttbo', 'obttttttttttbo', '.obttttttttbo.', '.obttttttttbo.', '.obttttttttbo.', '.obbbbbbbbbbo.', '..oooooooooo..',
  ]),
  pizza: art([
    'oooooooooooooo', 'obbbbbbbbbbbbo', '.oyyrryyyyyyo.', '.oyyrryyrryyo.', '..oyyyyrryyo..', '..oyyyyyyyyo..', '...oyrryyyo...', '...oyrryyyo...',
    '....oyyyyo....', '.....oyyo.....', '......oo......',
  ]),
  egg: art(['....oooooo....', '..oowwwwwwoo..', '.owwwwyywwwwo.', 'owwwwyyyywwwwo', 'owwwwyYYywwwWo', '.owwwwYYwwwWo.', '..oowwwwWWoo..', '....oooooo....']),
  meat: art(['....ooooooo...', '..oorrrrrrroo.', '.orrrwwrrrrrro', 'orrrwrrrrrrrRo', 'orrrrrrrrrrRRo', '.oRRrrrrrrRRo.', '..ooRRRRRRoo..', '....oooooo....']),
  chicken: art([
    '......ooooo...', '....oobbbbboo.', '...obttbbbbbbo', '...obtbbbbbbBo', '...obbbbbbbBBo', '....obbbbbBBo.', '..oowobBBBoo..', '.owwwoooo.....',
    '.owwo.........', '..oo..........',
  ]),
  fish: art([
    '....oooooo....oo', '..ookkkkkkoo.oko', '.okkkkkkkkkkokko', 'okokkkkkkkkkkkKo', 'okkkkwwwwkkkkKKo', '.owwwwwwwwwwokKo', '..oowwwwwwoo.oKo', '....oooooo....oo',
  ]),
  sushi: art(['..oooooooooo..', '.ocpwcccwcpco.', 'occcwcccwcccCo', 'owwwwGGGwwwwWo', 'owwwwGGGwwwwWo', '.owwwGGGwwWWo.', '..oooooooooo..']),
  fruit: art([
    '......bGG...', '......bG....', '..oooobooo..', '.orrrrrrrro.', 'orrwwrrrrrro', 'orrwrrrrrrRo', 'orrrrrrrrrRo', 'orrrrrrrrRRo', '.orrrrrrRRo.', '..oRRRRRRo..', '...oooooo...',
  ]),
  banana: art(['..........oo..', '.........oBo..', '.........oyo..', '........oyyyo.', 'oo.....oyyyyo.', 'oBoooooyyyyYo.', '.oyyyyyyyyYo..', '..oyyyyyYYo...', '...ooooooo....']),
  vegetable: art([
    '...oooooo...', '.ooggggggoo.', 'oggGgggGgggo', 'ogGgggggGggo', 'oggggGggggGo', '.ooggGgggoo.', '...ogttgo...', '....otto....', '....oooo....',
  ]),
  cup: art(['.oooooooooo.', 'owwwwwwwwwWo', '.oooooooooo.', '.okkkkkkkKo.', '.okwwwwkkKo.', '.okwrrwkkKo.', '..okkkkkKo..', '..okkkkkKo..', '...oooooo...']),
  glass: art(['......orr.', '......or..', '.oooooooo.', '.ohhhhhho.', '.oyyyyyyo.', '.oyyyyyYo.', '.oyyyyyYo.', '.oyyyyyYo.', '.oyyyyYYo.', '..oooooo..']),
  can: art(['..oooooo..', '.oWWWWWWo.', '.orrrrrRo.', '.orwwwwRo.', '.orwwwwRo.', '.orrrrrRo.', '.orrrrrRo.', '.oWWWWWWo.', '..oooooo..']),
  mug: art(['...W..W.....', '....W..W....', '...W..W.....', '.oooooooo...', '.oBBBBBBooo.', '.owwwwwWo.o.', '.owwwwwWo.o.', '.owwwwwWooo.', '.owwwwWWo...', '..oooooo....']),
  cake: art([
    '..........oo..', '........oorro.', '......oowwwwo.', '....oowwwwwwo.', '..oowwwwwwwwo.', '.oooooooooooo.', '.otttttttttto.', '.oppppppppppo.', '.otttttttttto.', '.oooooooooooo.',
  ]),
  cookie: art(['...oooooo...', '.oottttttoo.', '.ottBttttto.', 'ottttttBttto', 'otBtttttttto', 'ottttBtttBto', '.otttttttto.', '.oottBtttoo.', '...oooooo...']),
  icecream: art([
    '...oooooo...', '..oppppppo..', '.oppwppppPo.', '.oppppppPPo.', '.oooooooooo.', '..otbtbtbo..', '..obtbtbto..', '...otbtbo...', '....obto....', '.....oo.....',
  ]),
  jar: art(['.oooooooo.', '.orrrrrRo.', '.oooooooo.', 'obbbbbbbBo', 'obwwwwwbBo', 'obwwwwwbBo', 'obbbbbbbBo', 'obbbbbbbBo', '.oooooooo.']),
} satisfies Record<string, Art>;
export type FoodLook = keyof typeof FOOD_ART;

// The first one that fits a food's name counts.
const LOOKS: [FoodLook, RegExp][] = [
  ['icecream', /ice cream|gelato|bingsu/],
  ['glass', /bubble tea|iced tea/],
  ['mug', /coffee|latte|cappuccino|espresso|mocha|hot chocolate|\btea\b/],
  ['can', /coke|\bcola\b|soda|\bbeer|(energy|sports) drink/],
  ['bowl', /acai|bibimbap|poke bowl|burrito bowl|beef bowl|oyakodon|hummus/],
  ['sushi', /sushi|sashimi|california roll|tuna roll|gimbap|kimbap|onigiri/],
  ['pizza', /pizza/],
  ['burger', /burger|big mac/],
  ['sandwich', /sandwich|\bblt\b|burrito|taco|quesadilla|banh mi|grilled cheese|hot dog|corn dog|\bwrap\b/],
  ['noodles', /noodle|pasta|spaghetti|ramen|ramyeon|udon|soba|\bpho\b|carbonara|vongole|alfredo|aglio|cacio|gnocchi|mac and cheese|jjampong|naengmyeon|chow mein|pad thai|vermicelli|japchae|malatang/],
  ['soup', /soup|stew|chowder|curry|\bdal\b|masala|butter chicken|paneer|chili|tang$|guk$|yukgaejang|tteokbokki|mapo|congee/],
  ['salad', /salad/],
  ['plate', /pancake|spring roll|(shepherd's|cottage) pie/],
  ['egg', /\beggs?\b|omelet|omurice/],
  ['fish', /fish|salmon|tuna|\bcod\b|mackerel|shrimp|seafood/],
  ['rice', /rice|oatmeal|\boats\b|cereal|granola with|risotto|biryani|quinoa|couscous/],
  ['chicken', /chicken|nugget|turkey|duck|dakgalbi/],
  ['meat', /steak|beef|pork|lamb|bacon|sausage|\bham\b|spam|bulgogi|galbi|samgyeopsal|bossam|jokbal|meatball/],
  ['glass', /juice|smoothie|shake|\bmilk\b|wine|soju|makgeolli|whisky|cocktail|\bwater$/],
  ['cup', /yogurt|cottage cheese|pudding/],
  ['cake', /cake|pie\b|tiramisu|muffin/],
  ['cookie', /cookie|chocolate|brownie|\bbar\b|cracker|chips|popcorn|donut|hotteok|bungeoppang/],
  ['bread', /bread|toast|bagel|croissant|waffle|naan|\bbun\b/],
  ['jar', /protein powder|peanut|almond|\bnuts?\b|butter|\boil\b|mayo|honey|\bjam\b|trail mix/],
  ['banana', /banana/],
  ['fruit', /fruit|apple|orange|grape|berr|mango|melon|\bpear|kiwi|peach|tomato/],
  ['vegetable', /vegetable|broccoli|carrot|spinach|kimchi|cabbage|\bcorn\b|bean|edamame|avocado|potato|seaweed/],
];

// Other names of the built-in foods, such as Korean ones.
const NAMES = new Map(FOOD_DATABASE.flatMap(f => f.aliases.map(alias => [alias.toLowerCase(), f.name.toLowerCase()] as const)));

export function foodLook(name: string): FoodLook {
  const typed = name.trim().toLowerCase();
  const find = (text: string) => LOOKS.find(([, words]) => words.test(text))?.[0];
  return find(typed) ?? find(NAMES.get(typed) ?? '') ?? 'plate';
}
export const foodArt = (name: string): Art => FOOD_ART[foodLook(name)];
export const ALL_FOOD_ART: Record<FoodLook, Art> = FOOD_ART;

// The heart of the title.
export const HEART: Art = art([
  '..oooo....oooo..', '.orrrro..orrrro.', 'orrwwrroorrrrrRo', 'orwwrrrrrrrrrrRo', 'orwrrrrrrrrrrrRo', 'orrrrrrrrrrrrRRo', '.orrrrrrrrrrRRo.', '..orrrrrrrrRRo..',
  '...orrrrrrRRo...', '....orrrrRRo....', '.....orrRRo.....', '......oRRo......', '.......oo.......',
]);

// A penguin that lives in the fridge, and blinks.
export const PENGUIN: Art[] = ['..onowwono..', '..onwwwwno..'].map(eyes => art([
  '....oooo....', '...onnnno...', '..onnnnnno..', eyes, '..onwyywno..', '.onwwwwwwno.', '.onwwwwwwno.', '.onwwwwwwno.', '..onwwwwno..', '..oyyooyyo..',
]));
