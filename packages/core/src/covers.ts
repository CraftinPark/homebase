// The front of an album, 16 by 16 pixels.
export interface Cover { colors: Record<string, string>; rows: string[] }

// A house with a light on, before the setting sun.
export const HOMEBASE_COVER: Cover = {
  colors: { a: '#4a3568', b: '#86476f', c: '#c65f63', d: '#f08f5a', s: '#ffd873', h: '#2a1f38', r: '#3d2a48', w: '#ffe9a0', g: '#1f1a2c' },
  rows: [
    'aaaaaaaaaaaaaaaa',
    'aaaaaaaaaaaaaaaa',
    'aabbbbaaaaaaaaaa',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbssssbb',
    'cccccccccssssssc',
    'ccccrrcccssssssc',
    'cccrrrrccssssssc',
    'ccrrrrrrcssssssc',
    'drrrrrrrrdssssdd',
    'ddhhhhhhdddddddd',
    'ddhwwhhhdddddddd',
    'ddhwwhhhdddddddd',
    'gghhhhhhgggggggg',
    'gggggggggggggggg',
    'gggggggggggggggg',
  ],
};

// The moon over still water.
export const QUIET_HOURS_COVER: Cover = {
  colors: { a: '#141c3a', b: '#1d2b52', c: '#2b4270', m: '#f3efd8', n: '#cfcfd0', t: '#8fa6d0', h: '#0e1429', w: '#22375f', l: '#b9c6da' },
  rows: [
    'aaaaaaaaaaaaaaaa',
    'aataaaaaaaaaaata',
    'aaaaaaammmaaaaaa',
    'aaaaaammmmnaaaaa',
    'aaaaaammmmnaaaaa',
    'btbbbbmmmnnbbbbb',
    'bbbbbbbnnnbbbtbb',
    'bbbbbbbbbbbbbbbb',
    'cccccccccccccchh',
    'hhhccccccccchhhh',
    'hhhhhhhhhhhhhhhh',
    'wwwwwwlllllwwwww',
    'wwwwwwwwwwwwwwww',
    'wwwwwwwlllwwwwww',
    'wwwwwwwwwwwwwwww',
    'wwwwwwwwlwwwwwww',
  ],
};
