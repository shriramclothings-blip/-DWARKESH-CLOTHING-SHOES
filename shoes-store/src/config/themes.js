export const FREE_SHIPPING_THRESHOLD = 1999;

export const BRAND_NAME = 'DWARKESH CLOTHING & SHOES';
export const BRAND_SHORT = 'DWARKESH SHOES';
export const OPERATION_PARTNER = 'Dinesh Global Enterprises Private Limited';

/**
 * 13 colour-morphing stage themes.
 * Registered via CSS @property so switching shoes smoothly morphs the entire stage.
 */
export const THEMES = {
  ember: {
    label: 'Ember',
    bgA: '#EC8961', bgB: '#FBCDAA', bgDeep: '#CD5C34', glow: '#FFE2C8',
    ink: '#2A1A14', sub: '#5A3426', esp: '#3A1D0E', gold: '#F6A35C',
    burnt: '#C2461A', tip: '#FF8A3C', pale: '#FCE4D4', sh: '#78280E',
    disc: '#F4E9E2', keyInk: '#2A1A14', hexS: '#3A1D0E',
  },
  dwarkesh: {
    label: 'Royal Navy & Gold',
    bgA: '#133154', bgB: '#3A5E8A', bgDeep: '#0B1D33', glow: '#89A7CB',
    ink: '#F5F1E8', sub: '#C7D3E3', esp: '#0F2A47', gold: '#D4B46A',
    burnt: '#B89347', tip: '#D4B46A', pale: '#F5F1E8', sh: '#050C17',
    disc: '#E9EEF4', keyInk: '#0F2A47', hexS: '#D4B46A',
  },
  glacier: {
    label: 'Glacier',
    bgA: '#9AA8BD', bgB: '#E2E8F1', bgDeep: '#6F7F99', glow: '#F2F6FB',
    ink: '#1E2A44', sub: '#3E4E6A', esp: '#1E2A44', gold: '#A9C3E6',
    burnt: '#5E7690', tip: '#7FA6D6', pale: '#EEF2F8', sh: '#1E2A44',
    disc: '#EAF0F7', keyInk: '#1E2A44', hexS: '#1E2A44',
  },
  aqua: {
    label: 'Aqua',
    bgA: '#7DB4D6', bgB: '#DDEFF8', bgDeep: '#4C8DB8', glow: '#F0FAFF',
    ink: '#12304A', sub: '#2D5470', esp: '#12304A', gold: '#6FE0DE',
    burnt: '#1E6E74', tip: '#3CC1C0', pale: '#EAF6FC', sh: '#12304A',
    disc: '#E6F4FA', keyInk: '#12304A', hexS: '#12304A',
  },
  olive: {
    label: 'Olive',
    bgA: '#BFAF78', bgB: '#EFE6C6', bgDeep: '#9A8A50', glow: '#FBF6E2',
    ink: '#33300F', sub: '#57532A', esp: '#33300F', gold: '#D9D08A',
    burnt: '#5F6A2E', tip: '#A3B04E', pale: '#F8F3DE', sh: '#3D3510',
    disc: '#F3EEDB', keyInk: '#33300F', hexS: '#33300F',
  },
  volt: {
    label: 'Volt',
    bgA: '#2B2D2A', bgB: '#4A4D47', bgDeep: '#1A1B19', glow: '#5E625A',
    ink: '#F1F0E6', sub: '#B9BBAE', esp: '#1E1E1E', gold: '#C8F04A',
    burnt: '#C8F04A', tip: '#C8F04A', pale: '#E4F5A8', sh: '#000000',
    disc: '#ECEDE6', keyInk: '#1E1E1E', hexS: '#C8F04A',
  },
  sandstone: {
    label: 'Sandstone',
    bgA: '#D2A47A', bgB: '#F4DEC4', bgDeep: '#B07E52', glow: '#FFF0DE',
    ink: '#3B2416', sub: '#6A4630', esp: '#3B2416', gold: '#E8BE8C',
    burnt: '#7A4A2A', tip: '#C98A55', pale: '#FBEBDA', sh: '#5A3418',
    disc: '#F6ECE2', keyInk: '#3B2416', hexS: '#3B2416',
  },
  coral: {
    label: 'Coral',
    bgA: '#E9705F', bgB: '#FCCBC0', bgDeep: '#C94A3C', glow: '#FFE4DC',
    ink: '#4A1410', sub: '#7A2C24', esp: '#4A1410', gold: '#FF9C88',
    burnt: '#B8322A', tip: '#FF6F5B', pale: '#FDE3DC', sh: '#7A1E14',
    disc: '#FAEAE6', keyInk: '#4A1410', hexS: '#4A1410',
  },
  rose: {
    label: 'Rose',
    bgA: '#E99CB1', bgB: '#FBDDE6', bgDeep: '#CC6F8A', glow: '#FFF0F4',
    ink: '#4A1626', sub: '#7A3A4E', esp: '#4A1626', gold: '#F7A9BE',
    burnt: '#D0607A', tip: '#E57D98', pale: '#FDEAF0', sh: '#6E2238',
    disc: '#FBEFF3', keyInk: '#4A1626', hexS: '#4A1626',
  },
  burgundy: {
    label: 'Burgundy',
    bgA: '#B5586B', bgB: '#EDB5C0', bgDeep: '#8E3446', glow: '#F8DDE3',
    ink: '#3A0E18', sub: '#5E2232', esp: '#3A0E18', gold: '#F3C3C8',
    burnt: '#6E1F2E', tip: '#D9707F', pale: '#F6DCE1', sh: '#4A0E1C',
    disc: '#F6E8EB', keyInk: '#3A0E18', hexS: '#3A0E18',
  },
  lavender: {
    label: 'Lavender',
    bgA: '#AA97DD', bgB: '#E8DFF8', bgDeep: '#8670C4', glow: '#F6F1FF',
    ink: '#2A1E52', sub: '#4C3E7A', esp: '#2A1E52', gold: '#C9B8F2',
    burnt: '#6A4FB8', tip: '#9A80E0', pale: '#F1ECFC', sh: '#2A1E52',
    disc: '#F1ECFA', keyInk: '#2A1E52', hexS: '#2A1E52',
  },
  navy: {
    label: 'Dusk Navy',
    bgA: '#22305E', bgB: '#3E5191', bgDeep: '#141D3E', glow: '#5468A8',
    ink: '#F4EFE2', sub: '#B9C0D8', esp: '#1D2C5A', gold: '#F4C430',
    burnt: '#F4C430', tip: '#F4C430', pale: '#F4D35E', sh: '#05091A',
    disc: '#E9ECF4', keyInk: '#1D2C5A', hexS: '#F4C430',
  },
  panda: {
    label: 'Mono Panda',
    bgA: '#A9A9A9', bgB: '#EFEFEF', bgDeep: '#858585', glow: '#FFFFFF',
    ink: '#151515', sub: '#444444', esp: '#151515', gold: '#E6E6E6',
    burnt: '#151515', tip: '#5A5A5A', pale: '#F4F4F4', sh: '#111111',
    disc: '#F2F2F2', keyInk: '#151515', hexS: '#151515',
  },
};

export const THEME_KEYS = Object.keys(THEMES);

export function applyTheme(themeKey, instant = false) {
  const t = THEMES[themeKey] || THEMES.ember;
  const r = document.documentElement;
  if (instant) r.classList.add('notr');
  for (const k in t) {
    if (k === 'label') continue;
    r.style.setProperty(`--${k}`, t[k]);
  }
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.content = t.bgA;
  if (instant) {
    void r.offsetWidth;
    r.classList.remove('notr');
  }
}

export function inferThemeForProduct(product = {}, index = 0) {
  const explicit = product?.specifications?.showcase_theme || product?.attributes?.showcase_theme;
  if (explicit && THEMES[explicit]) return explicit;
  const text = `${product.primary_colour || ''} ${product.title || ''} ${product.category_name || ''}`.toLowerCase();
  if (/orange|ember|rust|copper|terracotta/.test(text)) return 'ember';
  if (/navy|royal|indigo|midnight/.test(text)) return 'dwarkesh';
  if (/white|ice|glacier|silver|sky|frost/.test(text)) return 'glacier';
  if (/aqua|teal|cyan|turquoise/.test(text)) return 'aqua';
  if (/olive|moss|green|khaki|sage/.test(text)) return 'olive';
  if (/volt|lime|neon|yellow|chartreuse/.test(text)) return 'volt';
  if (/beige|tan|sand|brown|camel|cream/.test(text)) return 'sandstone';
  if (/coral|salmon|peach/.test(text)) return 'coral';
  if (/pink|rose|blush/.test(text)) return 'rose';
  if (/burgundy|maroon|wine|red|crimson/.test(text)) return 'burgundy';
  if (/lavender|purple|lilac|violet/.test(text)) return 'lavender';
  if (/black|charcoal|mono|panda|grey|gray/.test(text)) return 'panda';
  return THEME_KEYS[index % THEME_KEYS.length];
}

/**
 * Curated high-resolution sneaker cut-outs used as Studio Showcase items
 * when live DB footwear products are empty or fewer than 4.
 * Once products are created/uploaded in Admin Studio, they automatically take priority on the stage.
 */
export const SHOWCASE_FALLBACK_SHOES = [
  { key: 'glacier', modelName: 'Polar Glide', colorName: 'Glacier', price: 2499, category: 'SNEAKERS', url: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_111544_6033edfa-72b6-4565-bea5-98af606a7577.png', w: 3504, h: 2336, bbox: [0.3516, 0.0582, 0.6364, 0.4401], isNew: false, sheet: true, cushion: 'Plushfoam sole', upper: 'Breathable knit', eco: 'Recycled laces', desc: 'Featherlight knit upper on a sculpted foam sole. Built for long runs and everyday city miles.' },
  { key: 'aqua', modelName: 'Wave Shift', colorName: 'Aqua', price: 2699, category: 'RUNNING', url: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png', w: 3504, h: 2336, bbox: [0.6815, 0.5214, 0.9823, 0.9264], isNew: true, sheet: true, cushion: 'Cloudwave sole', upper: 'Airflow mesh', eco: 'Eco EVA footbed', desc: 'Responsive energy-return midsole with cooling mesh panels engineered for effortless stride transitions.' },
  { key: 'olive', modelName: 'Moss Trail', colorName: 'Olive', price: 2799, category: 'TRAIL', url: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png', w: 3504, h: 2336, bbox: [0.3482, 0.0539, 0.6501, 0.4572], isNew: false, sheet: true, cushion: 'Dual-density EVA', upper: 'Ripstop weave', eco: 'Recycled rubber lug', desc: 'All-terrain grip paired with tailored earth tones made for weekend trails and street commutes.' },
  { key: 'volt', modelName: 'Volt Surge', colorName: 'Volt', price: 2999, category: 'PERFORMANCE', url: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_064931_d6df0d15-119a-4b3c-92ab-fa3f5edaa476.png', w: 2048, h: 1360, bbox: [0.166, 0.0824, 0.832, 0.9294], isNew: false, sheet: false, cushion: 'Turbofoam core', upper: 'Engineered knit', eco: 'Bio-based heel cup', desc: 'High-contrast speed runner tuned for track intervals, gym sessions, and bold evening looks.' },
  { key: 'sandstone', modelName: 'Dune Pacer', colorName: 'Sandstone', price: 2399, category: 'CASUAL', url: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png', w: 3504, h: 2336, bbox: [0.016, 0.0557, 0.3168, 0.4572], isNew: false, sheet: true, cushion: 'Memory insole', upper: 'Suede & mesh', eco: 'Vegetable-tanned trim', desc: 'Warm neutral layering built to pair cleanly with beige chinos, denim, and relaxed shirts.' },
  { key: 'ember', modelName: 'Aero Drift', colorName: 'Ember', price: 2599, category: 'SNEAKERS', url: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_111544_6033edfa-72b6-4565-bea5-98af606a7577.png', w: 3504, h: 2336, bbox: [0.0297, 0.0591, 0.3162, 0.4392], isNew: false, sheet: true, cushion: 'Plushfoam sole', upper: 'Breathable knit', eco: 'Recycled laces', desc: 'Signature sunset silhouette from DWARKESH Footwear Studio with all-day arch support.' },
  { key: 'coral', modelName: 'Reef Dash', colorName: 'Coral', price: 2499, category: 'LIFESTYLE', url: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_111544_6033edfa-72b6-4565-bea5-98af606a7577.png', w: 3504, h: 2336, bbox: [0.0291, 0.5248, 0.3162, 0.9084], isNew: true, sheet: true, cushion: 'Airflow foam', upper: 'Soft flex knit', eco: 'Zero-dye lining', desc: 'Lightweight everyday trainer crafted with buoyant rebound and fresh seasonal energy.' },
  { key: 'rose', modelName: 'Bloom Rise', colorName: 'Rose', price: 2299, category: 'WOMEN', url: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png', w: 3504, h: 2336, bbox: [0.3482, 0.5214, 0.6501, 0.9255], isNew: true, sheet: true, cushion: 'Cloudlift heel', upper: 'Silky micro-mesh', eco: 'Recycled knit yarn', desc: 'Refined blush palette balanced on an ultra-soft rocker sole for effortless all-day wear.' },
  { key: 'burgundy', modelName: 'Ruby Pulse', colorName: 'Burgundy', price: 2899, category: 'EDITION', url: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png', w: 3504, h: 2336, bbox: [0.6809, 0.0539, 0.9823, 0.4572], isNew: false, sheet: true, cushion: 'Plushfoam Pro', upper: 'Woven textile', eco: 'Recycled outsole', desc: 'Deep wine accents tailored for festive streetwear, smart-casual outings, and evening wear.' },
  { key: 'lavender', modelName: 'Lilac Float', colorName: 'Lavender', price: 2399, category: 'STUDIO', url: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_111544_6033edfa-72b6-4565-bea5-98af606a7577.png', w: 3504, h: 2336, bbox: [0.6747, 0.0591, 0.9623, 0.4401], isNew: false, sheet: true, cushion: 'Feather cushion', upper: 'Stretch knit', eco: 'Eco foam sockliner', desc: 'Soft pastel runner with seamless collar comfort and weightless city-ready grip.' },
  { key: 'navy', modelName: 'Dusk Racer', colorName: 'Navy', price: 2799, category: 'SIGNATURE', url: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_111544_6033edfa-72b6-4565-bea5-98af606a7577.png', w: 3504, h: 2336, bbox: [0.3527, 0.524, 0.6364, 0.9092], isNew: false, sheet: true, cushion: 'Reactive foam', upper: 'Navy Jacquard', eco: 'Recycled gold eyelets', desc: 'Our Royal Navy & Gold signature colorway crafted exclusively for DWARKESH CLOTHING & SHOES.' },
  { key: 'panda', modelName: 'Mono Flux', colorName: 'Panda', price: 2499, category: 'CLASSIC', url: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png', w: 3504, h: 2336, bbox: [0.016, 0.5231, 0.3168, 0.9264], isNew: true, sheet: true, cushion: 'Bounce rubber', upper: 'Crisp leather & knit', eco: 'Recycled packaging', desc: 'Timeless monochrome silhouette that pairs seamlessly with every wardrobe staple.' },
];

export const FOOTWEAR_WHOLE_SIZES = ['3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
export const FOOTWEAR_HALF_SIZES = ['3.5', '4.5', '5.5', '6.5', '7.5', '8.5', '9.5', '10.5', '11.5'];
export const FOOTWEAR_ALL_SIZES = ['3', '3.5', '4', '4.5', '5', '5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11', '11.5', '12'];

export const FOOTWEAR_INTL_MAP = {
  '3':    { us_m: '4',    us_w: '5',    eu: '36',   cm: 22.0 },
  '3.5':  { us_m: '4.5',  us_w: '5.5',  eu: '36.5', cm: 22.5 },
  '4':    { us_m: '5',    us_w: '6',    eu: '37',   cm: 23.0 },
  '4.5':  { us_m: '5.5',  us_w: '6.5',  eu: '37.5', cm: 23.3 },
  '5':    { us_m: '6',    us_w: '7',    eu: '38',   cm: 23.5 },
  '5.5':  { us_m: '6.5',  us_w: '7.5',  eu: '38.5', cm: 24.0 },
  '6':    { us_m: '7',    us_w: '8',    eu: '39',   cm: 24.5 },
  '6.5':  { us_m: '7.5',  us_w: '8.5',  eu: '40',   cm: 24.8 },
  '7':    { us_m: '8',    us_w: '9',    eu: '40',   cm: 25.0 },
  '7.5':  { us_m: '8.5',  us_w: '9.5',  eu: '41',   cm: 25.5 },
  '8':    { us_m: '9',    us_w: '10',   eu: '42',   cm: 26.0 },
  '8.5':  { us_m: '9.5',  us_w: '10.5', eu: '42.5', cm: 26.5 },
  '9':    { us_m: '10',   us_w: '11',   eu: '43',   cm: 27.0 },
  '9.5':  { us_m: '10.5', us_w: '11.5', eu: '43.5', cm: 27.5 },
  '10':   { us_m: '11',   us_w: '12',   eu: '44',   cm: 28.0 },
  '10.5': { us_m: '11.5', us_w: '12.5', eu: '44.5', cm: 28.5 },
  '11':   { us_m: '12',   us_w: '13',   eu: '45',   cm: 29.0 },
  '11.5': { us_m: '12.5', us_w: '13.5', eu: '45.5', cm: 29.5 },
  '12':   { us_m: '13',   us_w: '14',   eu: '46',   cm: 30.0 },
};

export const DISPLAY_SECTIONS = [
  { key: 'footwear_featured', label: 'Footwear Spotlight', group: 'Footwear' },
  { key: 'footwear_new',      label: 'New Footwear Launch', group: 'Footwear' },
  { key: 'footwear_trending', label: 'Trending Footwear', group: 'Footwear' },
  { key: 'featured',          label: 'Homepage Featured', group: 'Homepage' },
  { key: 'trending',          label: 'Trending Now', group: 'Homepage' },
  { key: 'new_arrivals',      label: 'New Arrivals', group: 'Homepage' },
  { key: 'bestsellers',       label: 'Best Sellers', group: 'Homepage' },
  { key: 'offers',            label: 'Offers & Deals', group: 'Homepage' },
  { key: 'men_spotlight',     label: "Men's Spotlight", group: 'Segment' },
  { key: 'women_spotlight',   label: "Women's Spotlight", group: 'Segment' },
  { key: 'casual_edit',       label: 'Casual & Everyday', group: 'Occasion' },
  { key: 'formal_edit',       label: 'Formal & Office', group: 'Occasion' },
  { key: 'sports_edit',       label: 'Sports & Active', group: 'Occasion' },
  { key: 'ethnic_festive',    label: 'Ethnic & Wedding', group: 'Occasion' },
];

export const COLOUR_SWATCHES = [
  { name: 'Black', hex: '#111827' },
  { name: 'White', hex: '#F9FAFB' },
  { name: 'Navy Blue', hex: '#0F2A47' },
  { name: 'Ember Orange', hex: '#EC8961' },
  { name: 'Burgundy', hex: '#7F1D1D' },
  { name: 'Olive Green', hex: '#4D5D3B' },
  { name: 'Sandstone Beige', hex: '#D2A47A' },
  { name: 'Grey', hex: '#6B7280' },
  { name: 'Aqua Blue', hex: '#38BDF8' },
  { name: 'Brown', hex: '#78350F' },
  { name: 'Rose Pink', hex: '#E99CB1' },
  { name: 'Lavender', hex: '#AA97DD' },
];
