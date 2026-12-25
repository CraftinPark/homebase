import type { Nutrition } from './data';

export interface DatabaseFood extends Nutrition { name: string; serving: string; aliases: string[] }

// Rough estimates for a typical serving; recipes and portions differ.
// name | serving | kcal | protein | carbs | fat | other names
const TABLE = `
Aglio e olio|1 plate|560|14|76|22|alio olio, spaghetti aglio olio, garlic oil pasta, 알리오 올리오
Carbonara|1 plate|700|26|76|32|spaghetti carbonara, 까르보나라
Spaghetti bolognese|1 plate|620|31|78|20|bolognese, meat sauce pasta, 볼로네제
Tomato pasta|1 plate|460|14|80|9|pomodoro, marinara, spaghetti, 토마토 파스타
Pesto pasta|1 plate|640|18|74|30|pesto
Fettuccine alfredo|1 plate|800|22|80|43|alfredo, cream pasta, 크림 파스타
Vongole|1 plate|540|25|75|15|clam pasta, 봉골레
Cacio e pepe|1 plate|620|23|75|25|cheese pepper pasta
Lasagna|1 piece|480|27|40|23|lasagne, 라자냐
Mac and cheese|1 bowl|520|20|58|23|macaroni and cheese
Gnocchi with tomato sauce|1 plate|430|12|77|8|gnocchi
Mushroom risotto|1 plate|520|13|72|20|risotto, 리조또
Margherita pizza|2 slices|520|22|66|19|pizza, cheese pizza, 피자
Pepperoni pizza|2 slices|620|26|68|27|페퍼로니 피자
Hamburger|1 burger|510|27|40|26|burger, beef burger, 햄버거
Cheeseburger|1 burger|570|31|41|31|치즈버거
Big Mac|1 burger|570|25|46|32|mcdonalds, 빅맥
Chicken burger|1 burger|530|27|49|25|chicken sandwich, 치킨버거
Veggie burger|1 burger|430|19|49|17|vegetarian burger
Hot dog|1 hot dog|310|11|25|18|핫도그
French fries|1 medium|340|4|44|16|fries, chips, 감자튀김
Poutine|1 bowl|740|21|75|40|
Chicken nuggets|6 pieces|270|15|16|16|nuggets, mcnuggets, 너겟
Fish and chips|1 plate|840|34|84|41|
Caesar salad with chicken|1 bowl|450|34|17|28|caesar salad, chicken caesar, 시저 샐러드
Greek salad|1 bowl|270|8|13|21|
Garden salad with dressing|1 bowl|160|3|11|12|salad, green salad, 샐러드
Club sandwich|1 sandwich|590|34|46|30|sandwich, 샌드위치
BLT sandwich|1 sandwich|460|18|37|27|blt
Tuna sandwich|1 sandwich|420|25|38|19|tuna melt
Grilled cheese|1 sandwich|400|16|32|23|grilled cheese sandwich
Turkey sandwich|1 sandwich|360|25|38|12|subway
Burrito|1 burrito|720|34|84|27|chipotle, chicken burrito, beef burrito, 부리또
Burrito bowl|1 bowl|650|38|70|24|chipotle bowl, chicken bowl
Tacos|3 tacos|510|27|45|25|taco, 타코
Quesadilla|1 quesadilla|530|26|41|29|chicken quesadilla, 퀘사디아
Nachos with cheese|1 plate|600|16|61|33|nachos
Steak|200 g|480|52|0|30|beef steak, ribeye, sirloin, 스테이크
Roast chicken with skin|200 g|460|52|0|28|roast chicken, rotisserie chicken
Fried chicken|3 pieces|720|48|28|46|korean fried chicken, chikin, 치킨, 후라이드 치킨
Sweet and spicy fried chicken|3 pieces|830|47|55|47|yangnyeom chicken, 양념치킨
Meatballs|5 pieces|290|18|11|19|
Shepherd's pie|1 plate|450|24|38|22|cottage pie
Beef stew|1 bowl|340|28|24|14|stew
Chili con carne|1 bowl|370|26|32|15|chili
Chicken noodle soup|1 bowl|180|13|19|6|chicken soup
Tomato soup|1 bowl|170|4|25|6|
Clam chowder|1 bowl|290|11|25|16|
Pumpkin soup|1 bowl|190|4|24|9|squash soup
Lentil soup|1 bowl|240|14|36|4|
Butter chicken|1 bowl|490|32|16|33|murgh makhani, 버터 치킨
Chicken tikka masala|1 bowl|450|33|18|27|tikka masala
Chana masala|1 bowl|330|13|45|11|chickpea curry
Palak paneer|1 bowl|350|17|13|26|saag paneer
Dal|1 bowl|240|13|33|6|daal, lentil curry
Chicken biryani|1 plate|620|32|78|20|biryani
Naan|1 piece|290|9|49|6|nan bread, 난
Samosa|1 piece|260|5|28|14|
Thai green curry|1 bowl|430|26|15|30|green curry, red curry
Pad thai|1 plate|720|29|92|26|padthai, 팟타이
Tom yum soup|1 bowl|160|15|11|6|tom yam, 똠얌꿍
Pho|1 bowl|460|29|65|9|beef pho, vietnamese noodle soup, 쌀국수
Banh mi|1 sandwich|520|25|58|21|vietnamese sandwich, 반미
Fresh spring rolls|2 rolls|200|10|31|4|rice paper rolls, summer rolls, 월남쌈
Fried spring roll|1 roll|140|4|14|8|egg roll, 춘권
Vermicelli bowl|1 bowl|560|28|76|16|bun cha, bun thit nuong, 분짜
Fried rice|1 plate|570|17|80|20|chow fan, 볶음밥
Chow mein|1 plate|540|20|68|21|lo mein, fried noodles
Sweet and sour pork|1 plate|610|26|64|28|
Kung pao chicken|1 plate|430|32|21|25|
General Tso's chicken|1 plate|680|32|63|33|orange chicken
Mapo tofu|1 bowl|320|21|12|21|마파두부
Dumplings|8 pieces|400|17|46|16|gyoza, potstickers, mandu, 만두
Xiaolongbao|6 pieces|370|17|39|16|soup dumplings, 샤오롱바오
Wonton soup|1 bowl|260|15|31|8|wonton
Malatang|1 bowl|650|33|60|31|mala tang, hot pot, 마라탕
Congee|1 bowl|210|7|40|2|rice porridge, juk, 죽
Peking duck with wraps|5 wraps|480|24|38|26|
Salmon sushi|8 pieces|400|22|60|8|nigiri, sushi, 초밥, 스시
California roll|8 pieces|270|8|40|8|maki, sushi roll
Spicy tuna roll|8 pieces|300|14|36|11|
Sashimi|10 slices|230|34|0|10|hoe, 회, 사시미
Poke bowl|1 bowl|600|33|74|19|포케
Tonkotsu ramen|1 bowl|760|33|82|33|japanese ramen, 라멘
Miso ramen|1 bowl|650|29|80|23|shoyu ramen
Udon soup|1 bowl|400|14|72|6|udon, 우동
Soba|1 plate|350|15|68|2|buckwheat noodles, 소바, 메밀국수
Chicken teriyaki with rice|1 plate|640|38|85|15|teriyaki chicken, 데리야끼
Beef bowl|1 bowl|680|28|88|24|gyudon, 규동
Oyakodon|1 bowl|620|34|85|15|chicken egg bowl, 오야코동
Pork cutlet|1 plate|620|32|42|36|tonkatsu, donkatsu, donkkaseu, 돈까스
Katsu curry|1 plate|930|36|110|38|curry katsu, 카츠카레
Japanese curry with rice|1 plate|660|20|98|21|curry rice, curry, 카레
Omurice|1 plate|650|22|78|28|오므라이스
Tempura|6 pieces|360|15|30|20|튀김
Takoyaki|6 pieces|330|12|37|15|타코야끼
Onigiri|1 piece|190|5|39|2|rice ball, samgak gimbap, 삼각김밥, 주먹밥
Miso soup|1 bowl|60|4|6|2|된장국
Edamame|1 cup|190|18|14|8|
Bibimbap|1 bowl|620|24|92|17|비빔밥
Dolsot bibimbap|1 bowl|690|26|96|22|돌솥비빔밥
Gimbap|1 roll|470|14|72|14|kimbap, 김밥
Tuna gimbap|1 roll|560|20|73|21|참치김밥
Bulgogi|1 serving|400|32|21|21|beef bulgogi, 불고기
Spicy pork|1 serving|460|30|21|28|jeyuk bokkeum, jeyuk, 제육볶음
Samgyeopsal|200 g|920|32|0|88|pork belly, korean bbq, 삼겹살
Galbi|1 serving|560|36|22|36|korean short ribs, la galbi, 갈비
Dakgalbi|1 serving|480|36|35|22|닭갈비
Bossam|1 serving|580|42|8|42|boiled pork, 보쌈
Jokbal|1 serving|520|46|6|34|족발
Kimchi stew|1 bowl|280|19|13|17|kimchi jjigae, 김치찌개
Soybean paste stew|1 bowl|200|14|15|10|doenjang jjigae, 된장찌개
Soft tofu stew|1 bowl|270|20|10|17|sundubu jjigae, soondubu, 순두부찌개
Army stew|1 bowl|590|27|46|33|budae jjigae, 부대찌개
Pork bone soup|1 bowl|560|40|22|35|gamjatang, 감자탕
Ginseng chicken soup|1 bowl|850|65|45|45|samgyetang, 삼계탕
Seolleongtang|1 bowl|390|33|30|15|ox bone soup, gomtang, 설렁탕, 곰탕
Galbitang|1 bowl|460|36|24|24|short rib soup, 갈비탕
Yukgaejang|1 bowl|280|24|16|13|spicy beef soup, 육개장
Pork rice soup|1 bowl|620|34|70|22|dwaeji gukbap, gukbap, 돼지국밥, 국밥
Haejangguk|1 bowl|330|25|20|17|hangover soup, 해장국
Seaweed soup|1 bowl|120|9|5|7|miyeokguk, 미역국
Rice cake soup|1 bowl|480|18|82|9|tteokguk, 떡국
Tteokbokki|1 serving|480|11|94|6|spicy rice cakes, ddukbokki, 떡볶이
Rosé tteokbokki|1 serving|690|16|96|27|rose tteokbokki, 로제떡볶이
Instant ramen|1 pack|500|10|79|16|ramyeon, ramyun, shin ramyun, ramen, 라면, 신라면
Buldak ramen|1 pack|530|12|85|16|fire noodles, spicy chicken noodles, 불닭볶음면
Black bean noodles|1 bowl|800|22|126|23|jajangmyeon, jjajangmyeon, 짜장면
Jjampong|1 bowl|690|36|95|19|spicy seafood noodles, 짬뽕
Tangsuyuk|1 serving|620|25|68|28|탕수육
Cold noodles|1 bowl|480|17|92|5|naengmyeon, mul naengmyeon, 냉면
Bibim naengmyeon|1 bowl|580|17|108|9|비빔냉면
Knife-cut noodles|1 bowl|490|19|88|7|kalguksu, 칼국수
Japchae|1 serving|330|8|48|12|glass noodles, 잡채
Kimchi fried rice|1 plate|590|17|83|21|kimchi bokkeumbap, 김치볶음밥
Kimchi pancake|1 pancake|350|9|45|15|kimchijeon, 김치전
Seafood pancake|1 pancake|430|18|47|19|haemul pajeon, pajeon, 파전, 해물파전
Rolled omelette|1 serving|200|13|4|15|gyeran mari, 계란말이
Kimchi|1 side dish|15|1|2|0.3|김치
Seasoned seaweed|1 pack|30|1|1|2.5|gim, 김
Fish cake skewers|2 skewers|180|13|21|5|eomuk, odeng, 어묵, 오뎅
Sundae|1 serving|380|14|55|11|korean blood sausage, 순대
Korean corn dog|1 corn dog|380|11|44|18|corn dog, 핫도그 치즈
Hotteok|1 piece|270|5|46|8|sweet pancake, 호떡
Bungeoppang|2 pieces|250|6|52|2|fish shaped bread, 붕어빵
Bingsu|1 bowl|560|13|105|10|shaved ice, patbingsu, 빙수
White rice|1 bowl|300|6|66|0.6|rice, steamed rice, 밥, 흰쌀밥, 공깃밥
Brown rice|1 bowl|290|6.5|61|2.2|multigrain rice, 현미밥, 잡곡밥
Quinoa|1 cup|220|8|39|3.5|
Cooked pasta|1 cup|220|8|43|1.3|plain pasta, noodles
Couscous|1 cup|175|6|36|0.3|
Chicken breast|150 g|250|46|0|5.5|grilled chicken, 닭가슴살
Chicken thigh|150 g|310|37|0|17|닭다리살
Ground beef|150 g|380|38|0|25|minced beef, 소고기
Beef brisket|150 g|430|42|0|28|차돌박이
Pork chop|150 g|350|39|0|21|pork loin, 돼지고기
Turkey breast|150 g|200|44|0|2|
Lamb chop|150 g|440|37|0|32|lamb
Bacon|3 slices|130|9|0.4|10|베이컨
Sausage|1 link|230|10|2|20|소시지
Ham|3 slices|100|14|2|4|햄
Spam|1/3 can|210|9|2|18|luncheon meat, 스팸
Salmon|150 g|310|33|0|19|grilled salmon, 연어
Tuna can in water|1 can|120|27|0|1|canned tuna, 참치캔
Tuna can in oil|1 can|200|25|0|11|참치
Shrimp|150 g|150|34|0.5|1|prawns, 새우
Cod|150 g|155|34|0|1.2|white fish, 생선
Mackerel|150 g|370|34|0|26|grilled mackerel, 고등어
Tofu|half block|140|15|4|8|두부
Boiled egg|1 egg|75|6.3|0.5|5.2|egg, hard boiled egg, 계란, 달걀, 삶은 계란
Fried egg|1 egg|95|6.3|0.4|7.5|sunny side up, 계란후라이
Scrambled eggs|2 eggs|200|13|2|15|스크램블 에그
Omelette|1 omelette|310|21|3|24|omelet, 오믈렛
Eggs Benedict|1 plate|720|33|46|45|
Oatmeal|1 bowl|210|7|36|4|porridge, oats, 오트밀
Overnight oats|1 jar|360|15|52|10|
Granola with yogurt|1 bowl|390|16|54|13|granola, yogurt bowl, 그래놀라
Cereal with milk|1 bowl|260|9|46|5|cereal, 시리얼
Pancakes with syrup|3 pancakes|560|11|94|16|pancakes, 팬케이크
Waffle|1 waffle|310|8|38|14|와플
French toast|2 slices|370|13|46|15|프렌치 토스트
Toast with butter|1 slice|130|3|15|6|toast, 토스트
Avocado toast|1 slice|270|7|26|16|아보카도 토스트
Peanut butter and jelly sandwich|1 sandwich|390|13|50|16|pbj, pb&j
Bread|1 slice|80|3|15|1|sliced bread, 식빵
Bagel|1 bagel|270|11|53|1.7|베이글
Bagel with cream cheese|1 bagel|370|13|55|11|
Croissant|1 croissant|270|5|31|14|크루아상
Salt bread|1 piece|280|6|32|14|sogeum ppang, 소금빵
English breakfast|1 plate|850|42|50|53|full breakfast
Baked potato|1 medium|160|4.3|37|0.2|potato, 감자
Mashed potatoes|1 cup|240|4|35|9|
Sweet potato|1 medium|115|2|27|0.1|고구마
Corn on the cob|1 ear|100|3.4|21|1.5|corn, 옥수수
Broccoli|1 cup|55|3.7|11|0.6|브로콜리
Carrot|1 medium|25|0.6|6|0.1|당근
Hummus|1/4 cup|150|5|13|9|
Black beans|1 cup|225|15|41|0.9|beans
Avocado|1/2 avocado|160|2|8.5|15|아보카도
Banana|1 medium|105|1.3|27|0.4|바나나
Apple|1 medium|95|0.5|25|0.3|사과
Orange|1 medium|62|1.2|15|0.2|mandarin, 오렌지, 귤
Grapes|1 cup|105|1.1|27|0.2|포도
Strawberries|1 cup|50|1|12|0.5|딸기
Blueberries|1 cup|85|1.1|21|0.5|블루베리
Mango|1 cup|100|1.4|25|0.6|망고
Watermelon|2 cups|90|1.8|23|0.5|수박
Pear|1 medium|100|0.6|27|0.2|배
Kiwi|1 fruit|42|0.8|10|0.4|키위
Greek yogurt|1 cup|150|20|8|4|yoghurt, 그릭 요거트
Fruit yogurt|1 small cup|150|6|26|2.5|yogurt, 요거트
Cottage cheese|1/2 cup|105|13|5|4|
Cheese|1 slice|110|7|0.6|9|cheddar, 치즈
Milk|1 glass|150|8|12|8|whole milk, 우유
Skim milk|1 glass|85|8|12|0.3|저지방 우유
Soy milk|1 glass|105|7|10|4|두유
Oat milk|1 glass|120|3|16|5|귀리 우유
Almond milk, unsweetened|1 glass|35|1|1.5|3|
Protein powder|1 scoop|120|24|3|1.5|whey, whey protein, protein shake, 프로틴, 단백질 보충제
Protein shake with milk|1 shake|270|32|15|9.5|
Protein bar|1 bar|210|20|22|7|quest bar, 프로틴바
Granola bar|1 bar|190|3|29|7|cereal bar
Almonds|1 handful|165|6|6|14|nuts, 아몬드
Peanuts|1 handful|165|7|5|14|땅콩
Trail mix|1/4 cup|175|5|17|11|mixed nuts
Peanut butter|2 tbsp|190|7|7|16|땅콩버터
Butter|1 tbsp|100|0.1|0|11.5|버터
Olive oil|1 tbsp|120|0|0|13.5|oil, 올리브유
Mayonnaise|1 tbsp|95|0.1|0.1|10.5|mayo, 마요네즈
Potato chips|1 small bag|230|3|23|15|crisps, 감자칩
Popcorn|3 cups|160|3|18|9|팝콘
Chocolate bar|1 bar|230|3|26|13|chocolate, 초콜릿
Dark chocolate|3 squares|170|2|13|12|
Chocolate chip cookie|1 large|220|2.5|29|11|cookie, 쿠키
Brownie|1 piece|270|3|36|13|브라우니
Donut|1 donut|260|4|31|14|doughnut, 도넛
Muffin|1 muffin|400|6|56|17|blueberry muffin, 머핀
Cheesecake|1 slice|400|7|32|28|치즈케이크
Chocolate cake|1 slice|370|5|51|17|cake, 케이크
Tiramisu|1 slice|380|6|37|23|티라미수
Apple pie|1 slice|300|3|43|14|pie
Ice cream|1 cup|270|5|31|14|아이스크림
Black coffee|1 cup|5|0.3|0|0|coffee, americano, espresso, cold brew, 커피, 아메리카노
Latte|1 medium|190|12|18|7|cafe latte, 라떼
Cappuccino|1 medium|130|8|12|6|카푸치노
Mocha|1 medium|360|13|44|15|카페모카
Matcha latte|1 medium|220|10|32|6|green tea latte, 말차 라떼
Coffee mix|1 stick|50|0.4|9|1.5|maxim, 믹스커피
Bubble tea|1 medium|350|4|68|8|boba, milk tea, 버블티
Coke|1 can|140|0|39|0|cola, soda, pop, sprite, 콜라, 사이다
Diet Coke|1 can|0|0|0|0|coke zero, zero cola, diet soda, 제로콜라
Orange juice|1 glass|110|1.7|26|0.5|juice, 주스
Sports drink|1 bottle|140|0|36|0|gatorade, 이온음료
Energy drink|1 can|110|1|27|0|red bull, monster
Hot chocolate|1 cup|240|9|33|8|cocoa, 핫초코
Fruit smoothie|1 medium|250|4|56|2|smoothie, 스무디
Acai bowl|1 bowl|490|9|80|16|
Beer|1 can|150|1.5|13|0|lager, ipa, 맥주
Red wine|1 glass|125|0.1|4|0|wine, white wine, 와인
Soju|1/2 bottle|200|0|0|0|소주
Makgeolli|1 bowl|140|4|13|0|rice wine, 막걸리
Whisky|1 shot|100|0|0|0|whiskey, vodka, gin, rum, 위스키
Cocktail|1 glass|200|0|20|0|margarita, gin and tonic, 칵테일
`;

export const FOOD_DATABASE: DatabaseFood[] = TABLE.trim().split('\n').map(line => {
  const [name, serving, kcal, protein, carbs, fat, aliases] = line.split('|');
  return {
    name, serving, kcal: Number(kcal), protein: Number(protein), carbs: Number(carbs), fat: Number(fat),
    aliases: aliases.split(', ').filter(Boolean),
  };
});
