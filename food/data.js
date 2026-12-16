'use strict';
/* Meal Prep data, part 1: foods, pills, targets. Everything shown in the app (calories, minerals, cost, shopping list) is computed from these tables.
   FOODS: per 100 g as bought (raw meat raw, dry oats dry; rice and pasta per 100 g COOKED, with `cooked` = grams dry per gram cooked; soy and fish sauce per 100 ml).
   n = [kcal, protein g, carbs g, fiber g, sodium mg, saturated fat g, potassium mg, calcium mg, magnesium mg, iron mg, vitamin K mcg, choline mg, EPA+DHA mg]
   buy: { at: 'costco' | 'other', pack: text, g: grams in the pack, usd: estimated price, keep: 'week' | 'stock' | 'pantry' }
   'week' = bought fresh for the week, 'stock' = one pack covers several weeks (freezer or cupboard), 'pantry' = lasts months. */
const FOODS = {
  yogurt:   { name: 'Plain nonfat Greek yogurt', n: [59, 10.4, 3.9, 0, 38, 0, 141, 110, 11, 0.1, 0, 15, 0], buy: { at: 'costco', pack: 'Kirkland 48 oz tub', g: 1360, usd: 6.99, keep: 'week' } },
  egg:      { name: 'Eggs, large', n: [143, 12.6, 0.7, 0, 142, 3.1, 138, 56, 12, 1.75, 0.3, 294, 58], buy: { at: 'costco', pack: '24 eggs', g: 1200, usd: 6.99, keep: 'stock' }, unit: [50, 'egg'] },
  berries:  { name: 'Frozen three-berry mix', n: [50, 0.7, 12, 3.2, 1, 0, 120, 20, 14, 0.5, 15, 6, 0], buy: { at: 'costco', pack: 'Kirkland 4 lb bag', g: 1814, usd: 12.99, keep: 'stock' } },
  mango:    { name: 'Frozen mango chunks', n: [60, 0.8, 15, 1.6, 1, 0.1, 168, 11, 10, 0.2, 4, 8, 0], buy: { at: 'costco', pack: '5 lb bag', g: 2268, usd: 11.99, keep: 'stock' } },
  banana:   { name: 'Bananas', n: [89, 1.1, 22.8, 2.6, 1, 0.1, 358, 5, 27, 0.3, 0.5, 10, 0], buy: { at: 'costco', pack: '3 lb bunch (about 880 g peeled)', g: 880, usd: 1.99, keep: 'week' } },
  avocado:  { name: 'Avocados', n: [160, 2, 8.5, 6.7, 7, 2.1, 485, 12, 29, 0.55, 21, 14, 0], buy: { at: 'other', pack: '3 avocados, one per eating day (about 400 g flesh)', g: 400, usd: 3.99, keep: 'week' } },
  chia:     { name: 'Chia seeds', n: [486, 16.5, 42.1, 34.4, 16, 3.3, 407, 631, 335, 7.7, 0, 0, 0], buy: { at: 'costco', pack: 'Kirkland 3 lb bag', g: 1360, usd: 9.99, keep: 'pantry' } },
  walnuts:  { name: 'Walnuts, unsalted', n: [654, 15.2, 13.7, 6.7, 2, 6.1, 441, 98, 158, 2.9, 2.7, 39, 0], buy: { at: 'costco', pack: 'Kirkland 3 lb bag', g: 1360, usd: 13.99, keep: 'pantry' } },
  almonds:  { name: 'Almonds, unsalted', n: [579, 21.2, 21.6, 12.5, 1, 3.8, 733, 269, 270, 3.7, 0, 52, 0], buy: { at: 'costco', pack: 'Kirkland 3 lb bag', g: 1360, usd: 14.49, keep: 'pantry' } },
  pepitas:  { name: 'Pumpkin seeds (pepitas), unsalted', n: [559, 30.2, 10.7, 6, 7, 8.7, 809, 46, 592, 8.8, 7.3, 63, 0], buy: { at: 'other', pack: '12 oz bag', g: 340, usd: 5.99, keep: 'pantry' } },
  oats:     { name: 'Rolled oats', n: [379, 13.2, 67.7, 10.1, 6, 1.1, 362, 52, 138, 4.25, 2, 40, 0], buy: { at: 'costco', pack: '10 lb box', g: 4536, usd: 10.99, keep: 'pantry' } },
  sesame:   { name: 'Toasted black sesame seeds', n: [573, 17.7, 23.4, 11.8, 11, 7, 468, 975, 351, 14.5, 0, 26, 0], buy: { at: 'other', pack: 'H Mart, 8 oz bag', g: 227, usd: 4.99, keep: 'pantry' } },
  kinako:   { name: 'Kinako (roasted soybean flour)', n: [450, 36.7, 28.5, 18.1, 1, 3.7, 2000, 190, 260, 8, 27, 120, 0], buy: { at: 'other', pack: 'H Mart, 7 oz bag', g: 200, usd: 3.99, keep: 'pantry' } },
  cocoa:    { name: 'Unsweetened cocoa powder', n: [228, 19.6, 57.9, 37, 21, 8.1, 1524, 128, 499, 13.9, 2.5, 12, 0], buy: { at: 'other', pack: '8 oz tin', g: 227, usd: 5.99, keep: 'pantry' } },
  milk:     { name: 'Milk, 1%', n: [42, 3.4, 5, 0, 44, 0.6, 150, 125, 11, 0, 0.1, 18, 0], buy: { at: 'other', pack: 'half gallon', g: 1890, usd: 2.99, keep: 'week' } },
  rice:     { name: 'Calrose (medium-grain) rice', cooked: 0.4, n: [144, 2.7, 31.8, 0.3, 1, 0.1, 29, 3, 13, 0.2, 0, 2, 0], buy: { at: 'costco', pack: '25 lb bag', g: 11340, usd: 17.99, keep: 'pantry' } },
  pasta:    { name: 'Rigatoni', cooked: 0.42, n: [158, 5.8, 30.9, 1.8, 1, 0.2, 44, 7, 18, 1.3, 0.1, 6.5, 0], buy: { at: 'other', pack: '1 lb box', g: 454, usd: 2.29, keep: 'pantry' } },
  redlentil:{ name: 'Red lentils, dry', n: [358, 23.9, 63.1, 10.8, 7, 0.4, 578, 48, 59, 7.4, 5, 96, 0], buy: { at: 'other', pack: '2 lb bag', g: 907, usd: 3.99, keep: 'pantry' } },
  lentil:   { name: 'Green or brown lentils, dry', n: [352, 24.6, 63.4, 10.7, 6, 0.2, 677, 35, 47, 6.5, 5, 96, 0], buy: { at: 'other', pack: '1 lb bag', g: 454, usd: 2.49, keep: 'pantry' } },
  bep:      { name: 'Black-eyed peas, dry', n: [336, 23.5, 60, 10.6, 16, 0.4, 1112, 110, 184, 8.3, 5, 95, 0], buy: { at: 'other', pack: '1 lb bag', g: 454, usd: 2.29, keep: 'pantry' } },
  edamame:  { name: 'Shelled edamame, frozen, unsalted', n: [109, 11.2, 7.6, 4.8, 6, 0.6, 482, 60, 61, 2.1, 31.4, 56, 0], buy: { at: 'costco', pack: 'about 3 lb bag (only pods at yours? buy shelled at H Mart)', g: 1360, usd: 9.99, keep: 'stock' } },
  broccoli: { name: 'Broccoli florets, frozen', n: [30, 2.8, 5, 3, 25, 0, 212, 56, 18, 0.8, 81, 18, 0], buy: { at: 'costco', pack: 'Kirkland 4 x 1 lb', g: 1814, usd: 8.99, keep: 'stock' } },
  peas:     { name: 'Green peas, frozen, no salt added', n: [77, 5.2, 13.6, 5.1, 5, 0.1, 230, 25, 33, 1.5, 25, 28, 0], buy: { at: 'other', pack: '16 oz bag', g: 454, usd: 2.29, keep: 'stock' } },
  thigh:    { name: 'Chicken thighs, boneless skinless', n: [135, 18.5, 0, 0, 85, 1.6, 242, 7, 21, 0.6, 3, 53, 0], buy: { at: 'costco', pack: 'Kirkland 6-pouch pack, about 6.5 lb', g: 2950, usd: 21.99, keep: 'stock' } },
  salmon:   { name: 'Salmon portions, frozen', n: [208, 20.4, 0, 0, 110, 3.1, 363, 9, 27, 0.3, 0.5, 79, 1960], buy: { at: 'costco', pack: 'Kirkland Atlantic, 3 lb bag', g: 1360, usd: 31.99, keep: 'stock' } },
  cansalmon:{ name: 'Canned wild pink salmon, NO SALT ADDED', n: [136, 20, 0, 0, 90, 1.5, 335, 20, 28, 0.9, 0, 90, 1100], buy: { at: 'other', pack: '6 oz can, no salt added (Wild Planet, or Crown Prince with bones)', g: 170, usd: 4.29, keep: 'stock' } },
  pork:     { name: 'Pork country-style ribs (boneless shoulder), trimmed', n: [170, 18, 0, 0, 68, 3.6, 330, 14, 21, 1, 0, 70, 0], buy: { at: 'costco', pack: 'tray, about 4 lb', g: 1814, usd: 11.99, keep: 'stock' } },
  chuck:    { name: 'Beef chuck roast, trimmed', n: [170, 20, 0, 0, 75, 3.8, 330, 16, 20, 2.1, 1.3, 80, 0], buy: { at: 'costco', pack: 'about 3.5 lb', g: 1588, usd: 27.99, keep: 'stock' } },
  sirloin:  { name: 'Top sirloin steak, trimmed', n: [150, 22, 0, 0, 55, 2.3, 340, 20, 23, 1.6, 1.5, 70, 0], buy: { at: 'costco', pack: 'Kirkland top sirloin, about 2.5 lb', g: 1134, usd: 24.99, keep: 'stock' } },
  beef93:   { name: 'Ground beef 93/7', n: [152, 20.9, 0, 0, 66, 2.9, 336, 12, 21, 2.3, 1, 66, 0], buy: { at: 'other', pack: '1 lb pack', g: 454, usd: 7.49, keep: 'week' } },
  turkey:   { name: 'Ground turkey 93/7', n: [152, 18.7, 0, 0, 71, 2.2, 213, 21, 21, 1.2, 0, 60, 0], buy: { at: 'other', pack: '1 lb pack (Costco only sells about 7 lb)', g: 454, usd: 5.49, keep: 'week' } },
  tofu:     { name: 'Extra-firm tofu (set with calcium)', n: [94, 10.6, 2, 1, 5, 0.9, 150, 200, 45, 2, 2.4, 28, 0], buy: { at: 'other', pack: '14 oz block', g: 396, usd: 2.49, keep: 'week' } },
  tomato:   { name: 'Campari tomatoes', n: [18, 0.9, 3.9, 1.2, 5, 0, 237, 10, 11, 0.3, 7.9, 6.7, 0], buy: { at: 'costco', pack: '2 lb box', g: 907, usd: 5.99, keep: 'week' } },
  cherry:   { name: 'Cherry or grape tomatoes', n: [18, 0.9, 3.9, 1.2, 5, 0, 237, 10, 11, 0.3, 7.9, 6.7, 0], buy: { at: 'costco', pack: '2 lb box', g: 907, usd: 6.49, keep: 'week' } },
  cucumber: { name: 'Mini cucumbers', n: [15, 0.7, 3.6, 0.5, 2, 0, 147, 16, 13, 0.3, 16.4, 6, 0], buy: { at: 'costco', pack: '2 lb bag', g: 907, usd: 5.49, keep: 'week' } },
  spinach:  { name: 'Baby spinach', n: [23, 2.9, 3.6, 2.2, 79, 0, 558, 99, 79, 2.7, 483, 19, 0], buy: { at: 'costco', pack: '1 lb tub', g: 454, usd: 4.49, keep: 'week' } },
  kale:     { name: 'Chopped kale', n: [35, 2.9, 4.4, 4.1, 53, 0.1, 348, 254, 33, 1.6, 390, 0.5, 0], buy: { at: 'other', pack: '10 oz bag', g: 283, usd: 3.49, keep: 'week' } },
  collards: { name: 'Collard greens (leaves, stems off)', n: [32, 3, 5.4, 4, 17, 0.1, 213, 232, 27, 0.5, 437, 23, 0], buy: { at: 'other', pack: 'big bunch (about 350 g of leaf)', g: 350, usd: 2.49, keep: 'week' } },
  napa:     { name: 'Napa cabbage', n: [16, 1.2, 3.2, 1.2, 9, 0, 252, 77, 13, 0.3, 43, 8, 0], buy: { at: 'other', pack: '1 head, about 2 lb (H Mart)', g: 900, usd: 3.49, keep: 'week' } },
  carrot:   { name: 'Carrots', n: [41, 0.9, 9.6, 2.8, 69, 0, 320, 33, 12, 0.3, 13.2, 8.8, 0], buy: { at: 'other', pack: '2 lb bag', g: 907, usd: 1.99, keep: 'stock' } },
  sweetpot: { name: 'Sweet potatoes', n: [86, 1.6, 20.1, 3, 55, 0, 337, 30, 25, 0.6, 1.8, 12, 0], buy: { at: 'other', pack: '3 medium, loose', g: 650, usd: 2.49, keep: 'week' } },
  apple:    { name: 'Honeycrisp apples', n: [52, 0.3, 13.8, 2.4, 1, 0, 107, 6, 5, 0.1, 2.2, 3.4, 0], buy: { at: 'costco', pack: '4 lb', g: 1814, usd: 7.99, keep: 'week' } },
  potato:   { name: 'Yukon gold potatoes', n: [77, 2, 17.5, 2.1, 6, 0, 425, 12, 23, 0.8, 2, 12, 0], buy: { at: 'other', pack: '3 lb bag', g: 1360, usd: 3.99, keep: 'week' } },
  onion:    { name: 'Yellow onions', n: [40, 1.1, 9.3, 1.7, 4, 0, 146, 23, 10, 0.2, 0.4, 6, 0], buy: { at: 'other', pack: '3 lb bag', g: 1360, usd: 2.99, keep: 'stock' } },
  shallot:  { name: 'Shallots', n: [72, 2.5, 16.8, 3.2, 12, 0, 334, 37, 21, 1.2, 0.8, 11, 0], buy: { at: 'other', pack: 'small bag', g: 227, usd: 2.99, keep: 'week' } },
  pepper:   { name: 'Red bell peppers', n: [31, 1, 6, 2.1, 4, 0, 211, 7, 12, 0.4, 4.9, 5.6, 0], buy: { at: 'other', pack: '2 peppers', g: 300, usd: 2.99, keep: 'week' } },
  chickpea: { name: 'Chickpeas, canned (no salt added if they have it), drained and rinsed', n: [138, 7, 22, 6.4, 210, 0.2, 144, 45, 27, 1.1, 2.5, 33, 0], buy: { at: 'other', pack: '15 oz can (about 250 g drained)', g: 250, usd: 1.19, keep: 'week' } },
  cannellini:{ name: 'Cannellini beans, canned, NO SALT ADDED, drained', n: [114, 7.3, 21, 5.5, 20, 0.1, 450, 73, 67, 2.9, 2, 30, 0], buy: { at: 'other', pack: '15 oz can, no salt added (about 240 g drained)', g: 240, usd: 1.79, keep: 'week' } },
  blackbean:{ name: 'Black beans, canned (no salt added if they have it), drained and rinsed', n: [120, 7.5, 21, 7.3, 140, 0.1, 330, 30, 40, 2, 3, 40, 0], buy: { at: 'other', pack: '15 oz can (about 250 g drained)', g: 250, usd: 1.29, keep: 'week' } },
  cantom:   { name: 'Diced tomatoes, canned', n: [21, 1, 4.5, 1, 160, 0, 190, 30, 10, 0.6, 3, 7, 0], buy: { at: 'other', pack: '14.5 oz can, no salt added if they have it', g: 411, usd: 1.29, keep: 'week' } },
  tompaste: { name: 'Tomato paste', n: [82, 4.3, 19, 4.1, 790, 0, 1014, 36, 42, 3, 11.4, 38, 0], buy: { at: 'other', pack: 'tube or small can', g: 170, usd: 1.99, keep: 'pantry' } },
  coconut:  { name: 'Coconut milk, full fat', n: [197, 2, 2.8, 0, 13, 18.9, 220, 18, 46, 3.3, 0.1, 8.5, 0], buy: { at: 'other', pack: '13.5 oz can', g: 400, usd: 2.49, keep: 'week' } },
  cream:    { name: 'Heavy cream', n: [340, 2.8, 2.7, 0, 27, 23, 95, 66, 7, 0, 3, 17, 0], buy: { at: 'other', pack: 'half pint', g: 237, usd: 2.99, keep: 'week' } },
  parm:     { name: 'Parmigiano Reggiano', n: [392, 35.8, 3.2, 0, 1600, 16.4, 92, 1184, 44, 0.8, 1.7, 15, 0], buy: { at: 'other', pack: 'small wedge, 5 oz', g: 142, usd: 6.99, keep: 'stock' } },
  shiitake: { name: 'Dried shiitake', n: [296, 9.6, 75, 11.5, 13, 0, 1534, 11, 132, 1.7, 0, 202, 0], buy: { at: 'other', pack: 'H Mart, small bag', g: 85, usd: 5.99, keep: 'pantry' } },
  panko:    { name: 'Panko', n: [367, 10, 77, 3, 133, 0, 150, 80, 30, 3.5, 1, 15, 0], buy: { at: 'other', pack: 'Kikkoman 8 oz', g: 227, usd: 2.99, keep: 'pantry' } },
  cornstarch:{ name: 'Cornstarch', n: [381, 0.3, 91.3, 0.9, 9, 0, 3, 2, 3, 0.5, 0, 0, 0], buy: { at: 'other', pack: '16 oz box', g: 454, usd: 2.49, keep: 'pantry' } },
  lime:     { name: 'Limes', n: [25, 0.4, 8.4, 0.4, 2, 0, 117, 14, 8, 0.1, 0.6, 5, 0], buy: { at: 'other', pack: '4 limes (about 2 Tbsp juice each)', g: 120, usd: 1.99, keep: 'week' } },
  lemon:    { name: 'Lemons', n: [22, 0.4, 6.9, 0.3, 1, 0, 103, 6, 6, 0.1, 0, 5, 0], buy: { at: 'other', pack: '2 lemons (about 3 Tbsp juice each)', g: 90, usd: 1.49, keep: 'week' } },
  scallion: { name: 'Scallions', n: [32, 1.8, 7.3, 2.6, 16, 0, 276, 72, 20, 1.5, 207, 5.7, 0], buy: { at: 'other', pack: 'bunch (about 100 g)', g: 100, usd: 0.99, keep: 'week' } },
  ginger:   { name: 'Fresh ginger', n: [80, 1.8, 18, 2, 13, 0, 415, 16, 43, 0.6, 0.1, 29, 0], buy: { at: 'other', pack: 'one hand (about 150 g)', g: 150, usd: 1.49, keep: 'week' } },
  garlic:   { name: 'Garlic', n: [149, 6.4, 33, 2.1, 17, 0, 401, 181, 25, 1.7, 1.7, 23, 0], buy: { at: 'other', pack: '3 heads (about 120 g peeled)', g: 120, usd: 1.99, keep: 'stock' } },
  cilantro: { name: 'Cilantro', n: [23, 2.1, 3.7, 2.8, 46, 0, 521, 67, 26, 1.8, 310, 12.8, 0], buy: { at: 'other', pack: 'bunch', g: 60, usd: 0.99, keep: 'week' } },
  parsley:  { name: 'Flat parsley', n: [36, 3, 6.3, 3.3, 56, 0, 554, 138, 50, 6.2, 1640, 12.8, 0], buy: { at: 'other', pack: 'bunch', g: 60, usd: 1.29, keep: 'week' } },
  oil:      { name: 'Neutral oil (avocado or canola)', n: [884, 0, 0, 0, 0, 10, 0, 0, 0, 0, 0, 0, 0], buy: { at: 'costco', pack: 'Kirkland avocado oil 1 L', g: 920, usd: 10.99, keep: 'pantry' } },
  olive:    { name: 'Extra-virgin olive oil', n: [884, 0, 0, 0, 0, 14, 1, 1, 0, 0.6, 60, 0.3, 0], buy: { at: 'costco', pack: 'Kirkland 1 L', g: 920, usd: 12.99, keep: 'pantry' } },
  sesoil:   { name: 'Toasted sesame oil', n: [884, 0, 0, 0, 0, 14, 0, 0, 0, 0, 13.6, 0.2, 0], buy: { at: 'other', pack: 'small bottle', g: 150, usd: 4.99, keep: 'pantry' } },
  soy:      { ml: 1, name: 'Less-sodium soy sauce (Kikkoman green cap)', n: [55, 8, 6, 0, 3933, 0, 400, 30, 70, 1.5, 0, 18, 0], buy: { at: 'other', pack: '15 oz bottle', g: 444, usd: 4.49, keep: 'pantry' } },
  salt:     { name: 'Salt (ordinary, not a salt substitute)', n: [0, 0, 0, 0, 38760, 0, 0, 0, 0, 0, 0, 0, 0], buy: null },
  msg:      { name: 'MSG', n: [0, 0, 0, 0, 12300, 0, 0, 0, 0, 0, 0, 0, 0], buy: { at: 'other', pack: 'H Mart, small bag', g: 100, usd: 1.99, keep: 'pantry' } },
  sugar:    { name: 'Sugar (white or brown)', n: [387, 0, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], buy: null },
  honey:    { name: 'Honey', n: [304, 0.3, 82, 0, 4, 0, 52, 6, 2, 0.4, 0, 2, 0], buy: { at: 'other', pack: 'small bottle', g: 340, usd: 4.49, keep: 'pantry' } },
  hoisin:   { name: 'Hoisin sauce', n: [220, 3.3, 44, 2.8, 2600, 0, 119, 32, 24, 1, 0.5, 0, 0], buy: { at: 'other', pack: 'Lee Kum Kee jar', g: 240, usd: 3.49, keep: 'pantry' } },
  gochujang:{ name: 'Gochujang', n: [220, 4.5, 47, 2.5, 2300, 0.2, 230, 20, 30, 2, 5, 15, 0], buy: { at: 'other', pack: 'H Mart tub, 500 g', g: 500, usd: 6.99, keep: 'pantry' } },
  dijon:    { name: 'Dijon mustard', n: [100, 4.5, 5, 2.5, 2400, 0.3, 100, 60, 40, 1.5, 2, 25, 0], buy: { at: 'other', pack: '8 oz jar', g: 227, usd: 3.99, keep: 'pantry' } },
  shaoxing: { name: 'Shaoxing cooking wine (or dry sherry: no salt)', n: [90, 0.5, 5, 0, 600, 0, 30, 5, 5, 0.2, 0, 0, 0], buy: { at: 'other', pack: 'H Mart bottle', g: 640, usd: 3.99, keep: 'pantry' } },
  vodka:    { name: 'Vodka (optional)', n: [231, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0], buy: null },
  fishsauce:{ ml: 1, name: 'Fish sauce', n: [35, 5, 4, 0, 9500, 0, 288, 43, 175, 0.8, 0, 13, 0], buy: { at: 'other', pack: 'small bottle', g: 200, usd: 3.99, keep: 'pantry' } },
  curry:    { name: 'Thai red curry paste (Thai Kitchen)', n: [100, 2, 14, 4, 2600, 0, 300, 40, 30, 2, 10, 0, 0], buy: { at: 'other', pack: '4 oz jar', g: 113, usd: 3.99, keep: 'pantry' } },
  douban:   { name: 'Pixian doubanjiang (chili bean paste)', n: [120, 6, 10, 4, 5500, 0, 300, 60, 50, 3, 5, 0, 0], buy: { at: 'other', pack: 'H Mart jar', g: 368, usd: 4.99, keep: 'pantry' } },
  fshallot: { name: 'Fried shallots', n: [590, 5, 40, 5, 50, 20, 300, 40, 20, 1, 1, 0, 0], buy: { at: 'other', pack: 'H Mart tub', g: 100, usd: 3.49, keep: 'pantry' } },
  vinegar:  { name: 'Rice vinegar, unseasoned', n: [5, 0, 0, 0, 2, 0, 2, 0, 0, 0, 0, 0, 0], buy: { at: 'other', pack: '12 oz bottle', g: 355, usd: 3.49, keep: 'pantry' } },
  sherryv:  { name: 'Sherry vinegar', n: [20, 0, 1, 0, 5, 0, 30, 5, 5, 0.3, 0, 0, 0], buy: { at: 'other', pack: 'small bottle', g: 250, usd: 5.99, keep: 'pantry' } }
};
/* Dry spices: bought once, counted in the first shop that needs them. */
const SPICES = {
  whitepepper: ['Ground white pepper', 'other', 3.49], fivespice: ['Five-spice powder', 'other', 3.49], staranise: ['Star anise', 'other', 2.99],
  cinnamon: ['Ground cinnamon', 'costco', 4.99], chili: ['Chili flakes', 'other', 2.99], curryp: ['Curry powder', 'other', 3.49],
  paprika: ['Smoked paprika (pimentón)', 'other', 4.49], cumin: ['Ground cumin', 'other', 3.49], coriander: ['Ground coriander', 'other', 3.49],
  turmeric: ['Ground turmeric', 'other', 2.99], bay: ['Bay leaves', 'other', 2.49], pepper: ['Black pepper', 'costco', 5.99], chilicrisp: ['Chili crisp (optional)', 'other', 4.99],
  gochugaru: ['Gochugaru (Korean chili flakes)', 'other', 6.99], espresso: ['Instant espresso powder', 'other', 5.99], thyme: ['Dried thyme', 'other', 2.99],
  sichuan: ['Sichuan peppercorns', 'other', 4.99], cardamom: ['Ground cardamom', 'other', 5.49], garam: ['Garam masala', 'other', 3.99]
};

/* What the two daily pills add (read from the labels in the NIH supplement label database, Dec 2026).
   One A Day Men's Complete: no iron, no potassium, no vitamin K, no choline. Kirkland Fish Oil 1000 mg: 300 mg total omega-3 in one softgel, of which 250 mg is EPA + DHA (Costco's product page). */
const PILLS = {
  multi: { name: 'One A Day Men’s Complete', add: { ca: 210, mg: 120 } },
  fish: { name: 'Fish oil 1000 mg', add: { o3: 250 } }
};
const MULTI_COVERS = 'vitamins A, C, D, E, B1, B2, B3, B5, B6, B12, folate and biotin, plus iodine, zinc, selenium, copper, manganese and chromium';
/* Daily targets for adults 19–30 (US Dietary Reference Intakes, NIH Office of Dietary Supplements). o3 = EPA + DHA: no official US number, 250 mg is a common benchmark. Protein and calories are this plan's own targets, not official ones. */
const NUTR = [
  ['k', 'Potassium', 'mg', 'beans, lentils, potato, banana, greens, yogurt'], ['ca', 'Calcium', 'mg', 'yogurt, milk, tofu, canned salmon with bones'],
  ['mg', 'Magnesium', 'mg', 'pumpkin seeds, almonds, beans, greens, oats'], ['fe', 'Iron', 'mg', 'beef, lentils, beans, tofu, spinach'],
  ['vk', 'Vitamin K', 'mcg', 'spinach, kale, broccoli, scallion'], ['ch', 'Choline', 'mg', 'eggs, meat, fish, soybeans'],
  ['o3', 'Omega-3 (EPA + DHA)', 'mg', 'salmon, sardines, mackerel'], ['f', 'Fiber', 'g', 'beans, oats, chia, vegetables, berries'], ['p', 'Protein', 'g', 'fish, chicken, lean meat, tofu, yogurt, beans']
];
const DAILY = {
  m: { kcal: 2400, k: 3400, ca: 1000, mg: 400, fe: 8, vk: 120, ch: 550, o3: 250, f: 38, p: 130, na: 2300 },
  f: { kcal: 0, k: 2600, ca: 1000, mg: 310, fe: 18, vk: 90, ch: 425, o3: 250, f: 25, p: 0, na: 2300 }
};

const HEAT = 'Lid on loosely, 1 Tbsp water over the rice. High 2 min, stir, then 1 to 1½ min more, until everything is steaming hot all through (165°F): the frozen vegetables in the box get cooked here.';
const FROZEN = 'Forgot to thaw? Half power 5 min, stir, then high 2–3 min, until steaming hot all through (165°F).';
const BASE = [['rice', 120, '¾ cup cooked'], ['edamame', 100, '⅔ cup'], ['broccoli', 120, '1 heaped cup, frozen']];
const EGGNOTE = 'Jammy eggs: eat within 3 days, kept cold. The official advice is to cook eggs firm (12 min); firm eggs keep a week in the shell, so you can cook the whole week on Sunday that way.';
const MEALS = {};
const WEEKS = [];
/* Days are 0 = Monday … 6 = Sunday. Cook on the Sunday before. [breakfast slot, lunch slot, lunch comes from: 'fridge' | 'freezer'] */
const ALT = [['b1', 'l1', 'fridge'], ['b2', 'l2', 'fridge'], ['b1', 'l1', 'fridge'], ['b2', 'l2', 'freezer'], ['b1', 'l1', 'freezer'], ['b2', 'l2', 'freezer'], ['b1', 'l1', 'freezer']];
const DAYNAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SLOTS = ['b1', 'b2', 'l1', 'l2'];
const TARGETS = { B: { kcal: [450, 530], p: 30, f: 8, na: 400 }, L: { kcal: [580, 660], p: 45, f: 9, na: 500 } };
const TAGS = ['Loved it', 'More flavour', 'More tender', 'Crispier', 'Too salty', 'Too bland', 'Too oily', 'Too dry', 'Too sweet', 'Too much work', 'Still hungry', 'Too much food', 'Could not find an item'];
const NKEYS = ['kcal', 'p', 'c', 'f', 'na', 'sat', 'k', 'ca', 'mg', 'fe', 'vk', 'ch', 'o3'];

function nutrition(id) {
  const t = NKEYS.map(() => 0);
  MEALS[id].ing.forEach(([k, g]) => FOODS[k].n.forEach((v, i) => { t[i] += v * g / 100; }));
  const raw = {};
  NKEYS.forEach((k, i) => { raw[k] = t[i]; });
  return { raw, kcal: Math.round(t[0] / 5) * 5, p: Math.round(t[1]), c: Math.round(t[2]), f: Math.round(t[3]), na: Math.round(t[4] / 10) * 10, sat: Math.round(t[5]) };
}
/* Grams to buy of a food for one serving of an ingredient line (rice and pasta are listed cooked, bought dry). */
function buyGrams(k, g) { return g * (FOODS[k].cooked || 1); }
function mealCost(id) {
  return MEALS[id].ing.reduce((s, [k, g]) => { const b = FOODS[k].buy; return s + (b ? buyGrams(k, g) * b.usd / b.g : 0); }, 0);
}
if (typeof module !== 'undefined') module.exports = { TAGS, DAYNAMES, FOODS, SPICES, MEALS, WEEKS, TARGETS, DAILY, PILLS, NUTR, SLOTS, ALT, BASE, HEAT, EGGNOTE, nutrition, mealCost, buyGrams };
