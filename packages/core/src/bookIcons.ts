// The icons on book covers: 9x9 pixels in one color, 'x' is ink. `words` are those in a title that call for the icon, in
// lower case. 'pray*' also matches longer words; the others match only the word itself and its plural.
// For Korean words, see `matches`. An icon without words is for picking, and for titles that say nothing.
interface BookIcon { name: string; words: string; rows: string[] }

const icon = (name: string, words: string, art: string): BookIcon => ({ name, words, rows: art.split(' ') });

export const BOOK_ICONS = {
  moon: icon('Moon', 'moon* night* midnight dream* sleep* 달 밤 꿈 잠 수면', '...xxx... ..xx..... .xx...... .xx...... .xx...... .xxx...x. ..xxxxxx. ...xxxx.. .........'),
  star: icon('Star', 'star stardust space galax* universe cosmos cosmic astronom* astrophysics planet 별 별빛 우주 은하 행성', '....x.... ....x.... ...xxx... xxxxxxxxx .xxxxxxx. ..xxxxx.. ..xxxxx.. .xxx.xxx. .x.....x.'),
  heart: icon('Heart', 'love* loving heart* romance romantic marriage married wedding kiss* 사랑 연애 결혼 마음 심장', '......... .xx...xx. xxxx.xxxx xxxxxxxxx xxxxxxxxx .xxxxxxx. ..xxxxx.. ...xxx... ....x....'),
  feather: icon('Feather', 'writ* poem poet* essay letter diary 글쓰기 시집 편지 일기 작가 에세이', '......xxx ....xxxxx ...xxx.xx ..xxx.xxx ..xx.xxx. ..x.xxxx. ...xxxx.. ..x...... .x.......'),
  flame: icon('Flame', 'fire flame burn* ember ash passion* 불 불꽃 열정', '....x.... ....xx... ...xxx... ..xxxxx.. .xxx.xxx. .xx...xx. .xx...xx. ..xx.xx.. ...xxx...'),
  mountains: icon('Mountains', 'mountain* everest climb* summit peak hill 산 등산 히말라야', '......... ......x.. .....xxx. ..x.xxxxx .xxxx.xxx xxx.xxxxx xxxxxxxxx xxxxxxxxx .........'),
  eye: icon('Eye', 'eye vision blind* attention focus 눈동자 시선 집중', '......... ..xxxxx.. .x.....x. x..xxx..x x..x.x..x x..xxx..x .x.....x. ..xxxxx.. .........'),
  key: icon('Key', 'key secret myster* lock* unlock* detective 열쇠 비밀 추리 탐정', '..xxx.... .x...x... .x...x... ..xxx.... ...x..... ...x..... ...xxx... ...x..... ...xxx...'),
  candle: icon('Candle', 'pray* psalm meditat* worship 기도 묵상 예배 시편 명상', '....x.... ...xx.... ...xxx... ....x.... ......... ...xxx... ...xxx... ...xxx... .xxxxxxx.'),
  cross: icon('Cross', 'god jesus christ* bible biblical gospel faith* church* holy grace theolog* disciple* 하나님 하느님 예수 성경 복음 믿음 신앙 교회 은혜 제자도', '...xxx... ...xxx... xxxxxxxxx xxxxxxxxx ...xxx... ...xxx... ...xxx... ...xxx... ...xxx...'),
  coin: icon('Coin', 'money rich* wealth* invest* financ* econom* dollar million* billion* bank* gold* market* capital* 돈 부자 투자 경제 주식 금융 자본', '..xxxxx.. .xxx.xxx. xxx...xxx xx.xxxxxx xxx...xxx xxxxxx.xx xxx...xxx .xxx.xxx. ..xxxxx..'),
  crown: icon('Crown', 'king* queen* prince princess princesses crown* throne* royal* emperor* empire* lord 왕 왕자 여왕 공주 황제 제국 왕국', '......... x...x...x xx.xxx.xx xxxxxxxxx xxxxxxxxx xxxxxxxxx ......... xxxxxxxxx .........'),
  sword: icon('Sword', 'war warrior battle* sword* soldier* army fight* knight* samurai 전쟁 전투 칼 검 군인 무사', '.......xx ......xxx .....xxx. x...xxx.. xx.xxx... .xxxx.... ..xx..... .x.xx.... x...xx...'),
  tree: icon('Tree', 'tree forest wood woods nature jungle 나무 숲 자연', '...xxx... ..xxxxx.. .xxxxxxx. xxxxxxxxx xxxxxxxxx .xxx.xxx. ....x.... ....x.... ...xxx...'),
  flower: icon('Flower', 'flower* garden* bloom* rose spring blossom* lily 꽃 정원 장미 봄', '...xxx... .xxx.xxx. .xx...xx. .xxx.xxx. ...xxx... xx..x..xx .xx.x.xx. ..xxxxx.. ....x....'),
  wave: icon('Wave', 'sea ocean* wave* river* water* beach* lake* swim* fish* 바다 파도 강 물 호수 물고기', '......... ...xxx... ..xxxxx.. .xxx..xx. .xx....x. xxx...... xxxx....x xxxxxxxxx .xxxxxxx.'),
  ship: icon('Ship', 'ship boat sail* pirate* voyage* island* treasure* 배 항해 해적 섬 보물섬', '....x.... ....xx... ....xxx.. ....xxxx. ....x.... xxxxxxxxx .xxxxxxx. ..xxxxx.. .........'),
  skull: icon('Skull', 'death dead* die dying kill* murder* grave crime 죽음 죽은 살인 범죄', '..xxxxx.. .xxxxxxx. xxxxxxxxx x..xxx..x x..xxx..x xxxx.xxxx .xxxxxxx. ..x.x.x.. ..x.x.x..'),
  ghost: icon('Ghost', 'ghost* haunt* horror monster* vampire* spirit* soul* fear* 유령 귀신 공포 괴물 영혼', '..xxxxx.. .xxxxxxx. xxxxxxxxx xx.xxx.xx xx.xxx.xx xxxxxxxxx xxxxxxxxx xxxxxxxxx x.xx.xx.x'),
  clock: icon('Clock', 'time timeless hour minute clock* habit* routine* week* tomorrow yesterday today 시간 시계 습관 하루 내일 오늘 아침', '..xxxxx.. .x.....x. x...x...x x...x...x x...xxx.x x.......x x.......x .x.....x. ..xxxxx..'),
  hourglass: icon('Hourglass', 'history histories historical ancient past century age 역사 고대 과거 세기 조선', 'xxxxxxxxx .x.....x. .xxxxxxx. ..xxxxx.. ...xxx... ..x.x.x.. .x..x..x. .x.xxx.x. xxxxxxxxx'),
  bulb: icon('Light bulb', 'idea think* thought mind* brain* psycholog* philosoph* wisdom creativ* smart* genius 생각 아이디어 뇌 심리 철학 지혜 창의 천재', '..xxxxx.. .xx...xx. .x.....x. .x..x..x. .xx.x.xx. ..xxxxx.. ......... ..xxxxx.. ...xxx...'),
  note: icon('Music note', 'music* song* sing singer singing piano* guitar* jazz melod* rhythm* symphon* 음악 노래 피아노 기타리스트 재즈', '...xxxxxx ...xxxxxx ...x....x ...x....x ...x....x ...x....x .xxx..xxx xxxx.xxxx .xx...xx.'),
  house: icon('House', 'house* home* family families room* door* neighbor* neighbour* village* 집 가족 방 마을 이웃', '....x.... ...xxx... ..xxxxx.. .xxxxxxx. xxxxxxxxx .xxxxxxx. .xx...xx. .xx...xx. .xx...xx.'),
  sun: icon('Sun', 'sun sunrise sunset sunshine summer day light happy happiness joy* hope* morning 태양 햇살 여름 빛 행복 기쁨 희망', '....x.... .x.....x. ...xxx... ..xxxxx.. x.xxxxx.x ..xxxxx.. ...xxx... .x.....x. ....x....'),
  snow: icon('Snowflake', 'snow* winter* ice cold frozen frost* arctic 겨울 얼음 눈사람 설국', '....x.... .x..x..x. ..x.x.x.. ...xxx... xxxxxxxxx ...xxx... ..x.x.x.. .x..x..x. ....x....'),
  paw: icon('Paw', 'cat dog animal* wolf wolves pet puppy kitten bear fox horse* 고양이 강아지 개 동물 늑대 여우 곰', '..xx.xx.. ..xx.xx.. xx.....xx xx.xxx.xx ..xxxxx.. .xxxxxxx. .xxxxxxx. .xxx.xxx. .........'),
  bird: icon('Bird', 'bird* crow raven owl eagle mockingbird nightingale fly* flight* wing* 새들 비행 날개 부엉이', '......... .....xxx. ....xx.xx ....xxxx. xx..xxxx. xxxxxxxx. .xxxxxxx. ..xxxxx.. ....x.x..'),
  cup: icon('Cup', 'coffee* tea cafe bread* cook* food* eat* kitchen* recipe* restaurant* diet* 커피 카페 차 빵 요리 음식 식당 부엌 식탁', '..x..x... ...x..x.. ..x..x... ......... xxxxxxx.. xxxxxxxxx xxxxxxx.x xxxxxxxxx .xxxxx...'),
  code: icon('Computer', 'code* coding program* software comput* algorithm* data machine* robot* internet digital cyber* 코드 코딩 프로그래밍 소프트웨어 컴퓨터 알고리즘 데이터 로봇 인공지능', 'xxxxxxxxx x.......x x.x.....x x..x....x x.x..xx.x x.......x xxxxxxxxx ....x.... ..xxxxx..'),
  flask: icon('Flask', 'scien* chemist* physic* biolog* experiment* laborator* gene genes genetic* quantum 과학 화학 물리 물리학 생물 실험 유전자 양자', '..xxxxx.. ...x.x... ...x.x... ...x.x... ..x...x.. ..xxxxx.. .xxxxxxx. xxxxxxxxx .xxxxxxx.'),
  dumbbell: icon('Dumbbell', 'body bodies strength* strong* muscle* exercis* fitness* run running athlet* sport* training health* 몸 운동 근육 건강 달리기 마라톤', '......... .x.....x. xx.....xx xx.....xx xxxxxxxxx xx.....xx xx.....xx .x.....x. .........'),
  globe: icon('Globe', 'world* travel* earth* journey* abroad geograph* country countries map 세계 세상 여행 지구 지도 나라', '..xxxxx.. .x..x..x. x..x.x..x xxxxxxxxx x..x.x..x xxxxxxxxx x..x.x..x .x..x..x. ..xxxxx..'),
  city: icon('City', 'city cities street* town* tokyo paris london york seoul 도시 거리 서울 도쿄 파리', '....x.... ...xxx... ...x.x... ...xxx.xx xxxx.x.xx x.xxxxxxx xxxx.xx.x x.xxxxxxx xxxx.xx.x'),
  speech: icon('Speech bubble', 'talk* speak* speech conversation* communicat* negotiat* language* word friend* people 말 대화 언어 단어 친구 사람들 인간관계', '.xxxxxxx. xxxxxxxxx xxxxxxxxx x.xx.xx.x xxxxxxxxx xxxxxxxxx .xxxxxxx. ..xx..... ..x......'),
  gear: icon('Gear', 'work* business* leader* manag* startup* system* engineer* design* productiv* career* company companies 일 회사 경영 사업 창업 리더 리더십 시스템 디자인', '...x.x... .xxxxxxx. .xxxxxxx. xxx...xxx .xx...xx. xxx...xxx .xxxxxxx. .xxxxxxx. ...x.x...'),
  scales: icon('Scales', 'law* justice* judge* trial* court right* politic* democra* moral* ethic* 법률 헌법 정의 재판 판사 정치 민주주의 윤리', '....x.... .xxxxxxx. .x..x..x. x.x.x.x.x x.x.x.x.x xxx.x.xxx ....x.... ....x.... ..xxxxx..'),
  school: icon('Graduation cap', 'learn* teach* school* student* education* universit* study* college* math* 공부 학교 교육 선생님 학생 배움 대학 수학', '....x.... ..xxxxx.. xxxxxxxxx ..xxxxx.x ....x...x ..x...x.x ..xxxxx.x ..xxxxx.x .........'),
  brush: icon('Paintbrush', 'art artist* paint* draw* color* colour* museum* 미술 예술 그림 화가 색 미술관', '.......xx ......xxx .....xxx. ....xxx.. ...xxx... ..x.x.... .xxx..... xxxx..... xxx......'),
  diamond: icon('Diamond', '', '......... ..xxxxx.. .x.x.x.x. xxxxxxxxx .x.x.x.x. ..xx.xx.. ...xxx... ....x.... .........'),
  spiral: icon('Spiral', '', '.xxxxxxx. x.......x x.xxxxx.x x.x...x.x x.x.x.x.x x.x.xxx.x x.x.....x x.xxxxxx. x........'),
  leaf: icon('Leaves', '', '....x.... ...xxx... ...xxx... xx..x..xx xxx.x.xxx .xxxxxxx. ...xxx... ....x.... ....x....'),
  tile: icon('Ornament', '', '....x.... ...x.x... ..x.x.x.. .x.xxx.x. x.xx.xx.x .x.xxx.x. ..x.x.x.. ...x.x... ....x....'),
} satisfies Record<string, BookIcon>;

export type BookIconId = keyof typeof BOOK_ICONS;
export const BOOK_ICON_IDS = Object.keys(BOOK_ICONS) as BookIconId[];

// For titles that say nothing. No skulls or swords, which would look like a wrong guess.
export const ANY_ICONS: BookIconId[] = ['moon', 'star', 'heart', 'feather', 'flame', 'mountains', 'eye', 'key', 'diamond', 'spiral', 'leaf', 'tile'];

const WORDS = BOOK_ICON_IDS.flatMap(id => BOOK_ICONS[id].words.split(' ').filter(Boolean).map(word => ({ id, word })));
const PARTICLES = /^(은|는|이|가|을|를|의|에|와|과|도|로|으로|에서|에게|들|들의|들은|들이)$/;

// Korean words of one syllable are also in many others, so only a particle may follow them: 산의, but not 산업.
function matches(token: string, word: string): boolean {
  if (/^[가-힣]/.test(word)) return token === word || (token.startsWith(word) && (word.length > 1 || PARTICLES.test(token.slice(1))));
  if (word.endsWith('*')) return token.startsWith(word.slice(0, -1));
  return token === word || token === `${word}s`;
}

// The icon for the first word of the title that has one.
export function iconForTitle(title: string): BookIconId | undefined {
  // "The Art of War" is about war.
  const text = title.normalize('NFC').toLowerCase().replace(/\bart of\b/g, ' ');
  for (const token of text.split(/[^\p{L}\p{N}]+/u)) {
    const found = token && WORDS.find(({ word }) => matches(token, word));
    if (found) return found.id;
  }
}
