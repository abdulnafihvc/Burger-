/**
 * ============================================================================
 * EMBER & BUN — CENTRAL SHOP DATA & ASSET CONFIGURATION
 * ============================================================================
 *
 * All photography is imported via ES modules so Vite bundles, hashes, and
 * serves every asset cleanly in both development and production builds.
 */

import heroBurgerImg from '../assets/images/real_hero_burger_1796242270002.jpg';
import heroPlateImg from '../assets/images/real_burger_plate_1796244823917.jpg';

import floatTruffleImg from '../assets/images/float_truffle_smoke_1796243819612.jpg';
import floatInfernoImg from '../assets/images/float_inferno_crunch_1796243820424.jpg';
import floatMapleImg from '../assets/images/float_maple_bacon_1796243822200.jpg';
import floatFriesImg from '../assets/images/float_ember_fries_1796246898547.jpg';
import floatShakeImg from '../assets/images/float_marshmallow_shake_1796246898611.jpg';

import layerSesameImg from '../assets/images/real_layer_sesame_1796242274448.jpg';
import layerBunsImg from '../assets/images/real_layer_buns_1796242270404.jpg';
import layerGreensTomatoImg from '../assets/images/real_layer_greens_tomato_1796242270309.jpg';
import layerCheesePattyImg from '../assets/images/real_layer_cheese_patty_1796242272044.jpg';
import layerOnionsSauceImg from '../assets/images/real_layer_onions_sauce_1796242272252.jpg';
import layerBaconPicklesImg from '../assets/images/layer_bacon_pickles_1796243822610.jpg';
import layerMushroomsJalapenosImg from '../assets/images/layer_mushrooms_jalapenos_1796243823691.jpg';
import layerGruyereAioliImg from '../assets/images/layer_gruyere_truffle_aioli_1796243824057.jpg';

import shopInteriorImg from '../assets/images/shop_interior_walkin_1796240927204.jpg';

import thumbEmberClassicImg from '../assets/images/burger_ember_classic_1796240927299.jpg';
import thumbTruffleSmokeImg from '../assets/images/burger_truffle_smoke_1796240928058.jpg';
import thumbInfernoCrunchImg from '../assets/images/burger_inferno_crunch_1796240929000.jpg';
import thumbMapleBaconImg from '../assets/images/burger_maple_bacon_1796240930480.jpg';

import aboutDryAgedCraftImg from '../assets/images/about_dry_aged_craft_1796251507677.jpg';
import aboutGrillCraftImg from '../assets/images/about_oak_grill_craft_1796250970889.jpg';
import aboutBriocheCraftImg from '../assets/images/about_brioche_craft_1796250971058.jpg';

export type ShowcaseBurgerId =
  | 'ember-classic'
  | 'truffle-smoke'
  | 'inferno-crunch'
  | 'maple-oak-bacon'
  | 'ember-hand-cut-fries'
  | 'toasted-marshmallow-shake';

export const HERO_BURGER_IMAGE = heroBurgerImg;
export const HERO_PLATE_IMAGE = heroPlateImg;

/** Studio-isolated floating photographs for the 3D rotating showcase */
export const FLOATING_BURGER_IMAGES: Record<ShowcaseBurgerId, string> = {
  'ember-classic': heroBurgerImg,
  'truffle-smoke': floatTruffleImg,
  'inferno-crunch': floatInfernoImg,
  'maple-oak-bacon': floatMapleImg,
  'ember-hand-cut-fries': floatFriesImg,
  'toasted-marshmallow-shake': floatShakeImg,
};

/** Dual-layer and single-layer studio photography sheets (auto-split into transparent cutouts) */
export const BURGER_LAYER_SHEETS = {
  sesame: layerSesameImg,
  buns: layerBunsImg,
  greensTomato: layerGreensTomatoImg,
  cheesePatty: layerCheesePattyImg,
  onionsSauce: layerOnionsSauceImg,
  baconPickles: layerBaconPicklesImg,
  mushroomsJalapenos: layerMushroomsJalapenosImg,
  gruyereTruffleAioli: layerGruyereAioliImg,
} as const;

export const SHOP_INTERIOR_IMAGE = shopInteriorImg;

export type BurgerLayerId =
  | 'sesame'
  | 'topBun'
  | 'lettuce'
  | 'tomato'
  | 'cheese'
  | 'patty'
  | 'onions'
  | 'sauce'
  | 'bottomBun';

export type IngredientSpriteId =
  | BurgerLayerId
  | 'bacon'
  | 'pickles'
  | 'mushrooms'
  | 'jalapenos'
  | 'gruyere'
  | 'truffleAioli';

export interface RecipeLayerSpec {
  key: string;
  spriteId: IngredientSpriteId;
  name: string;
  note: string;
  accentColor: string;
  widthScale: number;
}

export interface BurgerShowcaseProfile {
  id: ShowcaseBurgerId;
  shortName: string;
  name: string;
  price: number;
  tag: string;
  subtitle: string;
  accentColor: string;
  /** 'exploded' separates multi-layer burgers; 'hero3d' floats the full 3D cutout with tasting notes */
  presentation?: 'exploded' | 'hero3d';
  layers: RecipeLayerSpec[];
}

/**
 * Item-specific layer & tasting-note breakdowns used in the rotating Burgers
 * carousel and the interactive breakdown view.
 */
export const BURGER_SHOWCASE_CATALOG: BurgerShowcaseProfile[] = [
  {
    id: 'ember-classic',
    shortName: 'Ember Classic',
    name: 'The Ember Classic',
    price: 14.5,
    tag: 'Signature',
    subtitle: 'Double dry-aged beef, aged cheddar & smoky ember sauce',
    accentColor: '#E86A17',
    layers: [
      {
        key: 'sesame',
        spriteId: 'sesame',
        name: 'Toasted Sesame Seeds',
        note: 'White & black sesame toasted over dry cast iron.',
        accentColor: '#F4B41A',
        widthScale: 0.74,
      },
      {
        key: 'topBun',
        spriteId: 'topBun',
        name: 'Brioche Crown Bun',
        note: 'House-baked butter brioche brushed with warm glaze.',
        accentColor: '#E86A17',
        widthScale: 0.92,
      },
      {
        key: 'lettuce',
        spriteId: 'lettuce',
        name: 'Crisp Butterhead Lettuce',
        note: 'Ice-chilled hand-torn leaves for a fresh crunch.',
        accentColor: '#6EA84F',
        widthScale: 0.96,
      },
      {
        key: 'tomato',
        spriteId: 'tomato',
        name: 'Heirloom Vine Tomato',
        note: 'Thick-cut ruby slices kissed with flaky sea salt.',
        accentColor: '#C93326',
        widthScale: 0.82,
      },
      {
        key: 'cheese',
        spriteId: 'cheese',
        name: 'Melted Aged Cheddar',
        note: 'Sharp 18-month cheddar torched until velvety.',
        accentColor: '#F4B41A',
        widthScale: 0.88,
      },
      {
        key: 'patty',
        spriteId: 'patty',
        name: 'Double-Seared Beef Patty',
        note: 'Juicy grilled patty, 100% dry-aged beef smashed crisp.',
        accentColor: '#E86A17',
        widthScale: 0.96,
      },
      {
        key: 'onions',
        spriteId: 'onions',
        name: 'Caramelized Red Onions',
        note: 'Slow-braised in oak-smoked tallow & dark balsamic.',
        accentColor: '#C93326',
        widthScale: 0.9,
      },
      {
        key: 'sauce',
        spriteId: 'sauce',
        name: 'Smoky Ember Sauce',
        note: 'Charred chili, roasted garlic & tangy pickle emulsion.',
        accentColor: '#E86A17',
        widthScale: 0.88,
      },
      {
        key: 'bottomBun',
        spriteId: 'bottomBun',
        name: 'Toasted Brioche Heel',
        note: 'Griddle-toasted in clarified butter to hold the juices.',
        accentColor: '#F4B41A',
        widthScale: 0.9,
      },
    ],
  },
  {
    id: 'truffle-smoke',
    shortName: 'Truffle Smoke',
    name: 'Black Garlic & Truffle Smoke',
    price: 17.0,
    tag: 'Chef Pick',
    subtitle: 'Oak-smoked Gruyère, wild mushrooms & black garlic aioli',
    accentColor: '#F4B41A',
    layers: [
      {
        key: 'sesame',
        spriteId: 'sesame',
        name: 'Toasted Sesame Seeds',
        note: 'Roasted black & golden sesame for earthy aroma.',
        accentColor: '#F4B41A',
        widthScale: 0.74,
      },
      {
        key: 'topBun',
        spriteId: 'topBun',
        name: 'Brioche Crown Bun',
        note: 'Pillowy brown-butter brioche warmed over oak smoke.',
        accentColor: '#E86A17',
        widthScale: 0.92,
      },
      {
        key: 'mushrooms',
        spriteId: 'mushrooms',
        name: 'Wild Mushrooms & Crispy Shallots',
        note: 'Thyme-seared forest mushrooms under shoestring shallots.',
        accentColor: '#D99B4E',
        widthScale: 0.94,
      },
      {
        key: 'gruyere',
        spriteId: 'gruyere',
        name: 'Oak-Smoked Gruyère Melt',
        note: 'Nutty alpine Gruyère melted thick across the crust.',
        accentColor: '#F3DFB6',
        widthScale: 0.88,
      },
      {
        key: 'patty',
        spriteId: 'patty',
        name: 'Double-Seared Beef Patty',
        note: 'Dry-aged chuck & brisket smashed for lacy caramelized edges.',
        accentColor: '#E86A17',
        widthScale: 0.96,
      },
      {
        key: 'onions',
        spriteId: 'onions',
        name: 'Balsamic Braised Onions',
        note: 'Sweet red onion rings glazed in dark aged vinegar.',
        accentColor: '#C93326',
        widthScale: 0.88,
      },
      {
        key: 'truffleAioli',
        spriteId: 'truffleAioli',
        name: 'Black Garlic Truffle Aioli',
        note: 'Velvety fermented garlic emulsion flecked with black truffle.',
        accentColor: '#E6D4B8',
        widthScale: 0.9,
      },
      {
        key: 'bottomBun',
        spriteId: 'bottomBun',
        name: 'Toasted Brioche Heel',
        note: 'Crisp butter-toasted base catching every truffle drip.',
        accentColor: '#F4B41A',
        widthScale: 0.9,
      },
    ],
  },
  {
    id: 'inferno-crunch',
    shortName: 'Inferno Crunch',
    name: 'Inferno Habanero Crunch',
    price: 15.5,
    tag: 'Spicy',
    subtitle: 'Habanero cheddar, pickled red jalapeños & smoky chili honey',
    accentColor: '#C93326',
    layers: [
      {
        key: 'sesame',
        spriteId: 'sesame',
        name: 'Toasted Sesame Seeds',
        note: 'Nutty cast-iron toasted seeds balancing the chili heat.',
        accentColor: '#F4B41A',
        widthScale: 0.74,
      },
      {
        key: 'topBun',
        spriteId: 'topBun',
        name: 'Brioche Crown Bun',
        note: 'Rich sweet brioche cushioning bold ember spice.',
        accentColor: '#E86A17',
        widthScale: 0.92,
      },
      {
        key: 'jalapenos',
        spriteId: 'jalapenos',
        name: 'Pickled Red Jalapeños',
        note: 'Bright house-brined red chilis with crisp snap & zing.',
        accentColor: '#C93326',
        widthScale: 0.9,
      },
      {
        key: 'cheese',
        spriteId: 'cheese',
        name: 'Fiery Habanero Cheddar',
        note: 'Melted aged cheddar infused with roasted habanero.',
        accentColor: '#F4B41A',
        widthScale: 0.88,
      },
      {
        key: 'patty',
        spriteId: 'patty',
        name: 'Double-Seared Beef Patty',
        note: 'Pepper-crusted 100% dry-aged beef seared to order.',
        accentColor: '#E86A17',
        widthScale: 0.96,
      },
      {
        key: 'lettuce',
        spriteId: 'lettuce',
        name: 'Crisp Butterhead Lettuce',
        note: 'Cool, dewy green leaves cutting through the fire.',
        accentColor: '#6EA84F',
        widthScale: 0.95,
      },
      {
        key: 'sauce',
        spriteId: 'sauce',
        name: 'Smoky Chili-Honey Glaze',
        note: 'Sweet wildflower honey & charred smoked-pepper emulsion.',
        accentColor: '#E86A17',
        widthScale: 0.88,
      },
      {
        key: 'bottomBun',
        spriteId: 'bottomBun',
        name: 'Toasted Brioche Heel',
        note: 'Golden seared heel soaking up the spicy honey drizzle.',
        accentColor: '#F4B41A',
        widthScale: 0.9,
      },
    ],
  },
  {
    id: 'maple-oak-bacon',
    shortName: 'Maple Bacon',
    name: 'Maple Oak Bacon Stack',
    price: 16.5,
    tag: 'House Favorite',
    subtitle: 'Maple-glazed oak bacon, aged cheddar & house dill pickles',
    accentColor: '#D97724',
    layers: [
      {
        key: 'sesame',
        spriteId: 'sesame',
        name: 'Toasted Sesame Seeds',
        note: 'Golden toasted sesame crown finishing the stack.',
        accentColor: '#F4B41A',
        widthScale: 0.74,
      },
      {
        key: 'topBun',
        spriteId: 'topBun',
        name: 'Brioche Crown Bun',
        note: 'Soft egg-wash brioche steamed & lightly toasted.',
        accentColor: '#E86A17',
        widthScale: 0.92,
      },
      {
        key: 'bacon',
        spriteId: 'bacon',
        name: 'Crispy Maple Oak Bacon',
        note: 'Thick-cut oak-smoked streaky bacon lacquered in dark maple.',
        accentColor: '#C93326',
        widthScale: 0.98,
      },
      {
        key: 'cheese',
        spriteId: 'cheese',
        name: 'Melted Aged Cheddar',
        note: 'Double layer of sharp cheddar melted over hot beef.',
        accentColor: '#F4B41A',
        widthScale: 0.88,
      },
      {
        key: 'patty',
        spriteId: 'patty',
        name: 'Double-Seared Beef Patty',
        note: 'Juicy dry-aged double smash with deeply charred crust.',
        accentColor: '#E86A17',
        widthScale: 0.96,
      },
      {
        key: 'pickles',
        spriteId: 'pickles',
        name: 'House Ridged Dill Pickles',
        note: 'Crinkle-cut garlic dill chips for bright tangy contrast.',
        accentColor: '#7CB342',
        widthScale: 0.9,
      },
      {
        key: 'onions',
        spriteId: 'onions',
        name: 'Caramelized Sweet Onions',
        note: 'Rich braised red onion rings balancing maple & smoke.',
        accentColor: '#C93326',
        widthScale: 0.88,
      },
      {
        key: 'bottomBun',
        spriteId: 'bottomBun',
        name: 'Toasted Brioche Heel',
        note: 'Butter-griddled bottom bun anchoring the hearty stack.',
        accentColor: '#F4B41A',
        widthScale: 0.9,
      },
    ],
  },
  {
    id: 'ember-hand-cut-fries',
    shortName: 'Ember Fries',
    name: 'Smoked Paprika Hand-Cut Fries',
    price: 6.5,
    tag: 'Regular Basket',
    subtitle: 'Twice-cooked Idaho potatoes with smoked paprika & ember dip',
    accentColor: '#E86A17',
    presentation: 'hero3d',
    layers: [
      {
        key: 'potatoes',
        spriteId: 'patty',
        name: 'Twice-Cooked Idaho Potatoes',
        note: 'Hand-cut skin-on batons fried crisp outside and pillowy inside.',
        accentColor: '#F4B41A',
        widthScale: 0.9,
      },
      {
        key: 'paprika',
        spriteId: 'sesame',
        name: 'Smoked Paprika & Rosemary Salt',
        note: 'Tossed hot out of the fryer with oak-smoked Spanish paprika.',
        accentColor: '#E86A17',
        widthScale: 0.9,
      },
      {
        key: 'parsley',
        spriteId: 'lettuce',
        name: 'Fresh Crushed Herbs',
        note: 'Bright flat-leaf parsley and flaky Maldon sea salt finish.',
        accentColor: '#6EA84F',
        widthScale: 0.9,
      },
      {
        key: 'dip',
        spriteId: 'sauce',
        name: 'Warm Smoky Ember Dip',
        note: 'Stoneware ramekin of roasted garlic & charred chili emulsion.',
        accentColor: '#C93326',
        widthScale: 0.9,
      },
    ],
  },
  {
    id: 'toasted-marshmallow-shake',
    shortName: 'Marshmallow Shake',
    name: 'Toasted Marshmallow Vanilla Shake',
    price: 8.0,
    tag: 'House Spun',
    subtitle: 'Madagascar vanilla bean custard & torched campfire marshmallow',
    accentColor: '#F4B41A',
    presentation: 'hero3d',
    layers: [
      {
        key: 'skewer',
        spriteId: 'sesame',
        name: 'Torched Campfire Marshmallows',
        note: 'Flame-blistered mini marshmallows skewered fresh to order.',
        accentColor: '#E86A17',
        widthScale: 0.9,
      },
      {
        key: 'fluff',
        spriteId: 'gruyere',
        name: 'Caramelized Marshmallow Crown',
        note: 'Whipped campfire fluff brûléed golden with a kitchen torch.',
        accentColor: '#F4B41A',
        widthScale: 0.9,
      },
      {
        key: 'custard',
        spriteId: 'truffleAioli',
        name: 'Madagascar Vanilla Bean Custard',
        note: 'Rich double-churned custard speckled with real vanilla pods.',
        accentColor: '#F3DFB6',
        widthScale: 0.9,
      },
      {
        key: 'seasalt',
        spriteId: 'bottomBun',
        name: 'Pinch of Flaky Sea Salt',
        note: 'Balances sweet smoky marshmallow in a 16 oz chilled glass.',
        accentColor: '#D99B4E',
        widthScale: 0.9,
      },
    ],
  },
];

export type MenuCategory = 'All' | 'Smashburgers' | 'Sides & Shakes';

export interface MenuItem {
  id: string;
  name: string;
  category: Exclude<MenuCategory, 'All'>;
  price: number;
  weightOrSize: string;
  description: string;
  tag?: string;
  showcaseId?: ShowcaseBurgerId;
  image: string;
  objectPosition?: string;
}

export const MENU_ITEMS: MenuItem[] = [
  {
    id: 'ember-classic',
    showcaseId: 'ember-classic',
    name: 'The Ember Classic',
    category: 'Smashburgers',
    price: 14.5,
    weightOrSize: 'Double 180g',
    tag: 'Signature',
    description:
      'Double dry-aged beef patties, aged cheddar melt, butterhead lettuce, heirloom tomato, caramelized onions, smoky ember sauce.',
    image: thumbEmberClassicImg,
    objectPosition: 'object-center',
  },
  {
    id: 'truffle-smoke',
    showcaseId: 'truffle-smoke',
    name: 'Black Garlic & Truffle Smoke',
    category: 'Smashburgers',
    price: 17.0,
    weightOrSize: 'Double 180g',
    tag: 'Chef Pick',
    description:
      'Oak-smoked Gruyère, seared wild mushrooms, crispy shoestring shallots, and velvety black garlic truffle aioli.',
    image: thumbTruffleSmokeImg,
    objectPosition: 'object-center',
  },
  {
    id: 'inferno-crunch',
    showcaseId: 'inferno-crunch',
    name: 'Inferno Habanero Crunch',
    category: 'Smashburgers',
    price: 15.5,
    weightOrSize: 'Double 180g',
    tag: 'Spicy',
    description:
      'Lacy charred smash patties, fiery habanero cheddar, house-pickled red jalapeños, crisp lettuce, and smoky chili honey glaze.',
    image: thumbInfernoCrunchImg,
    objectPosition: 'object-center',
  },
  {
    id: 'maple-oak-bacon',
    showcaseId: 'maple-oak-bacon',
    name: 'Maple Oak Bacon Stack',
    category: 'Smashburgers',
    price: 16.5,
    weightOrSize: 'Double 180g',
    description:
      'Thick-cut oak-smoked streaky bacon glazed in dark maple, double seared beef, sharp cheddar, and house dill pickles.',
    image: thumbMapleBaconImg,
    objectPosition: 'object-center',
  },
  {
    id: 'ember-hand-cut-fries',
    showcaseId: 'ember-hand-cut-fries',
    name: 'Smoked Paprika Hand-Cut Fries',
    category: 'Sides & Shakes',
    price: 6.5,
    weightOrSize: 'Regular Basket',
    description:
      'Twice-cooked skin-on Idaho potatoes tossed in smoked paprika, rosemary salt, and served with warm smoky ember dip.',
    image: floatFriesImg,
    objectPosition: 'object-center',
  },
  {
    id: 'toasted-marshmallow-shake',
    showcaseId: 'toasted-marshmallow-shake',
    name: 'Toasted Marshmallow Vanilla Shake',
    category: 'Sides & Shakes',
    price: 8.0,
    weightOrSize: '16 oz Chilled',
    tag: 'House Spun',
    description:
      'Madagascar vanilla bean custard spun thick with torched campfire marshmallow fluff and a pinch of flaky sea salt.',
    image: floatShakeImg,
    objectPosition: 'object-center',
  },
];

export const SHOP_INFO = {
  brandName: 'EMBER & BUN',
  tagline: 'Double-seared smashburgers over live oak embers',
  addressLine1: '418 Mercer Foundry Alley',
  addressLine2: 'Arts District, Portland, OR 97209',
  phoneDisplay: '+1 (503) 555-0194',
  email: 'kitchen@emberandbun.com',
  /** International digits only (no +, spaces, or dashes) for wa.me links */
  whatsappNumber: '15035550194',
  hours: [
    { days: 'Mon – Thu', time: '11:30 AM – 10:30 PM' },
    { days: 'Fri – Sat', time: '11:30 AM – 12:30 AM' },
    { days: 'Sunday', time: '12:00 PM – 9:30 PM' },
  ],
};

export const ABOUT_STORY = {
  eyebrow: '03 · Our Story',
  foundedMeta: 'Est. 2019 · Mercer Foundry Alley · Live-Oak Kitchen',
  headline: 'BUILT AROUND LIVE OAK & CAST IRON',
  intro:
    'Ember & Bun began with a single half-inch steel griddle welded over a white-oak firebox in Portland’s Arts District—built around 45-day dry-aged beef, blazing wood heat, and zero shortcuts.',
  metrics: [
    { value: '45 Days', label: 'Dry-aged chuck & brisket blend', chapterIdx: 0 },
    { value: '620°F', label: 'Live-oak heated steel griddle', chapterIdx: 1 },
    { value: '6:00 AM', label: 'Daily house brioche & sauce prep', chapterIdx: 2 },
    { value: '90 Sec', label: 'Smash-to-plate sear per stack', chapterIdx: 1 },
  ],
  chapters: [
    {
      index: '01',
      shortLabel: 'Dry-Aged Grind',
      kicker: 'Whole-Muscle Butcher Blend · Morning Grind',
      title: '45-DAY DRY-AGED CHUCK & BRISKET',
      description:
        'We partner with Pacific Northwest pastures for bone-in chuck and fatty deckle brisket aged 45 days on the rack. Ground coarse every morning right before service, never frozen and never pre-pressed.',
      statValue: '45 Days',
      statLabel: 'Dry-aged on the bone for rich crust',
      image: aboutDryAgedCraftImg,
      imageAlt:
        'Thickly marbled 45-day dry-aged prime beef chuck and brisket cuts resting on a dark walnut butcher block with coarse sea salt and forged cleaver',
      caption: 'Butcher block · Pacific Northwest chuck & brisket',
      accentColor: '#C93326',
    },
    {
      index: '02',
      shortLabel: 'Live-Oak Fire',
      kicker: '620°F Seasoned Steel · Oregon White Oak',
      title: 'SMASHED HARD OVER LIVE OAK COALS',
      description:
        'Instead of gas flames, kiln-dried Oregon white oak burns beneath our half-inch cast-iron hearth. Each double patty hits screaming-hot steel to order, locking in juices behind crisp caramelized lace in 90 seconds.',
      statValue: '620°F',
      statLabel: 'Oak-fired flat-top cast-iron sear',
      image: aboutGrillCraftImg,
      imageAlt:
        'Chef smashing a dry-aged beef patty with a heavy cast-iron press onto a smoking flat-top griddle above glowing live-oak embers',
      caption: 'Mercer Foundry hearth · White-oak coals under steel',
      accentColor: '#E86A17',
    },
    {
      index: '03',
      shortLabel: 'Dawn Brioche',
      kicker: '6:00 AM Deck Ovens · House Emulsions',
      title: 'SCRATCH BRIOCHE & SMOKY SAUCES',
      description:
        'Before doors open, our bakers pull brown-butter brioche dusted with toasted white and black sesame straight from the ovens—paired with roasted-chili ember sauce, black garlic truffle aioli, and house-brined pickles.',
      statValue: '6:00 AM',
      statLabel: 'Baked & whisked from scratch daily',
      image: aboutBriocheCraftImg,
      imageAlt:
        'Freshly baked glossy golden sesame butter brioche buns beside a stoneware bowl of smoky ember sauce and flaky sea salt',
      caption: 'Bakery counter · Sesame brioche & smoky ember sauce',
      accentColor: '#F4B41A',
    },
  ],
} as const;

export interface CartEntry {
  item: MenuItem;
  quantity: number;
}

export function buildWhatsAppOrderText(
  entries: CartEntry[],
  customerNote: string,
): string {
  if (entries.length === 0) {
    return `Hi ${SHOP_INFO.brandName}! I'd like to place a burger order.`;
  }

  const lines = [
    `Hi ${SHOP_INFO.brandName}, I'd like to place an order:`,
    '',
    ...entries.map(
      ({ item, quantity }) =>
        `- ${quantity}x ${item.name} ($${(item.price * quantity).toFixed(2)})`,
    ),
    '',
    `Subtotal: $${entries
      .reduce((sum, e) => sum + e.item.price * e.quantity, 0)
      .toFixed(2)}`,
  ];

  const trimmed = customerNote.trim();
  if (trimmed) {
    lines.push(`Notes: ${trimmed}`);
  }

  lines.push('', 'Please confirm prep time. Thanks!');
  return lines.join('\n');
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${SHOP_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
