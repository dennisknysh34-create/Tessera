export const MAX_DICE = 8;
export const MAX_RELICS = 6;
export const FINAL_BOSS_ROUND = 12;

export const DICE_TYPES = ["d4", "d6", "d8", "d10", "d12", "d20", "d36", "d64"];

export const DICE_META = {
  d4:  { label: "d4",  name: "Тетраэдр",     max: 4,  dim: 3, special: "" },
  d6:  { label: "d6",  name: "Гексаэдр",     max: 6,  dim: 3, special: "" },
  d8:  { label: "d8",  name: "Октаэдр",      max: 8,  dim: 3, special: "" },
  d10: { label: "d10", name: "Декаэдр",      max: 10, dim: 3, special: "" },
  d12: { label: "d12", name: "Додекаэдр",    max: 12, dim: 3, special: "" },
  d20: { label: "d20", name: "Икосаэдр",     max: 20, dim: 3, special: "" },
  d36: { label: "4D",  name: "Тессеракт",    max: 36, dim: 4, special: "1–36 • Эхо измерения ×1.45 (×1.75 в круге)" },
  d64: { label: "5D",  name: "Сингулярность",max: 64, dim: 5, special: "1–64 • Петля памяти (+60% рекорда кости) и ×1.85" }
};

export const MATERIAL_ORDER = ["wood", "bronze", "ruby", "obsidian", "aether"];

export const MATERIAL_META = {
  wood: {
    name: "Дуб",
    swatch: "#7c4e2a",
    ink: "#f6ebd0",
    inkStroke: "#140802",
    sparkColor: 0xf4c873,
    weightLabel: "Лёгкий",
    bonusDesc: "Прыгучий и быстрый старт без модификаторов."
  },
  bronze: {
    name: "Бронза",
    swatch: "#c79248",
    ink: "#fff5d4",
    inkStroke: "#241305",
    sparkColor: 0xffd27a,
    weightLabel: "Тяжёлый",
    bonusDesc: "+4 к базе, +0.3 к множ. • Тяжёлый удар сдвигает другие кости."
  },
  ruby: {
    name: "Рубин",
    swatch: "#d91643",
    ink: "#fff4d1",
    inkStroke: "#240208",
    sparkColor: 0xff547c,
    weightLabel: "Средний",
    bonusDesc: "+0.9 к множ. • При Крите даёт ещё +0.6 к множ."
  },
  obsidian: {
    name: "Обсидиан",
    swatch: "#1c1c29",
    ink: "#ffd86e",
    inkStroke: "#040407",
    sparkColor: 0xffb845,
    weightLabel: "Массивный",
    bonusDesc: "×1.48 к общему множителю (перемножается с другими!)."
  },
  aether: {
    name: "Эфир",
    swatch: "#58d5ff",
    ink: "#ffffff",
    inkStroke: "#09182e",
    sparkColor: 0x7ce8ff,
    weightLabel: "Парящий",
    bonusDesc: "×2.0 к множителю • Всегда считается внутри Рунного круга."
  }
};

export const REALMS = [
  {
    id: 1,
    act: "Акт I",
    name: "Таверна «У Старой Кости»",
    shortRule: "Рунный круг в центре даёт +50% к грани",
    bossRound: 3,
    bossName: "Трактирный Шут",
    bossNote: "Босс I • Сундук реликвий за победу",
    accent: "#f3cd66",
    bgHex: 0x09080c,
    gravity: -40,
    dustColor: [255, 224, 150],
    dustRise: 0,
    lightKey: 0xffe7c2,
    lightTorch: 0xff9a3d,
    lightRim: 0x88b4ff
  },
  {
    id: 2,
    act: "Акт II",
    name: "Гномья Кузня",
    shortRule: "Раскалённые борта: отскок от стенки даёт +30% к кости",
    bossRound: 6,
    bossName: "Каменный Колосс",
    bossNote: "Босс II • Сундук реликвий за победу",
    accent: "#fb923c",
    bgHex: 0x100807,
    gravity: -42,
    dustColor: [255, 130, 52],
    dustRise: 0.45,
    lightKey: 0xffd2a6,
    lightTorch: 0xff5e1a,
    lightRim: 0xffa64d
  },
  {
    id: 3,
    act: "Акт III",
    name: "Хрустальный Склеп",
    shortRule: "Усиленный круг: центр даёт ×2.0 к грани!",
    bossRound: 9,
    bossName: "Древний Дракон",
    bossNote: "Босс III • Сундук реликвий за победу",
    accent: "#67e8f9",
    bgHex: 0x070c12,
    gravity: -38,
    dustColor: [110, 232, 255],
    dustRise: 0.18,
    lightKey: 0xdff6ff,
    lightTorch: 0x38bdf8,
    lightRim: 0xa78bfa
  },
  {
    id: 4,
    act: "Акт IV",
    name: "Астральный Разлом",
    shortRule: "Низкая гравитация • Рунный круг ×2.0 • Старшие измерения",
    bossRound: 12,
    bossName: "Архитектор Граней",
    bossNote: "Финальный Босс • Откроет Бесконечность",
    accent: "#c084fc",
    bgHex: 0x090614,
    gravity: -19,
    dustColor: [204, 152, 255],
    dustRise: 0.12,
    lightKey: 0xf0e4ff,
    lightTorch: 0xc084fc,
    lightRim: 0x38bdf8
  }
];

export function getRealmForRound(round) {
  if (round <= 3) return REALMS[0];
  if (round <= 6) return REALMS[1];
  if (round <= 9) return REALMS[2];
  return REALMS[3];
}

export function getRoundTarget(round) {
  const table = [
    0,
    30,
    58,
    110,
    210,
    390,
    720,
    1400,
    2800,
    5600,
    12000,
    28000,
    68000
  ];
  if (round < table.length) return table[round];
  return Math.round(68000 * Math.pow(2.5, round - 12));
}

export const RELICS = [
  {
    id: "mirror_pair",
    name: "Зеркало Шулера",
    desc: "Пары дают дополнительно +1.3 к множителю (две пары: +2.4).",
    color: "#c4b5fd",
    icon: "mirror",
    rarity: "common"
  },
  {
    id: "triple_seal",
    name: "Тройная Печать",
    desc: "Тройка, Фулл-хаус и Каре умножают множитель на ×2.0.",
    color: "#a78bfa",
    icon: "tri",
    rarity: "rare"
  },
  {
    id: "sky_ladder",
    name: "Лестница в Небо",
    desc: "Любая Лесенка или Стрит умножает множитель на ×2.2.",
    color: "#93c5fd",
    icon: "stairs",
    rarity: "rare"
  },
  {
    id: "crowd_echo",
    name: "Эхо Толпы",
    desc: "Каждая кость в мешочке сверх 3-й даёт +0.55 к множителю.",
    color: "#6ee7b7",
    icon: "dots",
    rarity: "common"
  },
  {
    id: "heavy_clash",
    name: "Вес Костей",
    desc: "Каждое столкновение костей при броске добавляет +4 к базе.",
    color: "#fbbf24",
    icon: "clash",
    rarity: "common"
  },
  {
    id: "ricochet",
    name: "Рикошет",
    desc: "Каждый удар о борт стола даёт +0.15 к множителю (до +2.4).",
    color: "#fb923c",
    icon: "bounce",
    rarity: "common"
  },
  {
    id: "nat_luck",
    name: "Натуральная Удача",
    desc: "Криты умножают множитель на ×1.6 вместо +0.65.",
    color: "#fde047",
    icon: "star",
    rarity: "epic"
  },
  {
    id: "bless_one",
    name: "Благословение Единицы",
    desc: "Единица больше не провал: каждая «1» даёт +12 к базе и +1.6 к множ.",
    color: "#fca5a5",
    icon: "one",
    rarity: "rare"
  },
  {
    id: "near_crit",
    name: "Подкрученный Край",
    desc: "Грань на 1 меньше максимума (например 19 на d20) тоже считается Критом.",
    color: "#fcd34d",
    icon: "crown",
    rarity: "rare"
  },
  {
    id: "rogue_clover",
    name: "Клевер Плута",
    desc: "Первый бросок в каждом раунде получает ×1.75 к множителю.",
    color: "#4ade80",
    icon: "clover",
    rarity: "common"
  },
  {
    id: "last_chance",
    name: "Последний Шанс",
    desc: "Последний бросок в раунде получает ×2.6 к множителю.",
    color: "#f87171",
    icon: "flame",
    rarity: "rare"
  },
  {
    id: "parity_harmony",
    name: "Чётная Гармония",
    desc: "Если все кости выпали чётными или все нечётными — ×2.6 к множителю.",
    color: "#e879f9",
    icon: "balance",
    rarity: "rare"
  },
  {
    id: "rune_magnet",
    name: "Магнит Рун",
    desc: "Рунный круг расширяется на +25%, а его бонус растёт (+50% → ×2.0, ×2.0 → ×2.5).",
    color: "#38bdf8",
    icon: "rune",
    rarity: "rare"
  },
  {
    id: "rune_resonance",
    name: "Рунный Резонанс",
    desc: "Каждая кость внутри Рунного круга даёт ×1.3 к общему множителю.",
    color: "#22d3ee",
    icon: "waves",
    rarity: "epic"
  },
  {
    id: "forge_hearth",
    name: "Кузнечный Горн",
    desc: "Бронзовые кости дают +9 к базе и дополнительно ×1.22 каждая.",
    color: "#d99b43",
    icon: "anvil",
    rarity: "rare"
  },
  {
    id: "gem_heart",
    name: "Сердце Самоцвета",
    desc: "Каждая рубиновая кость дополнительно даёт ×1.3 к множителю.",
    color: "#fb7185",
    icon: "gem",
    rarity: "rare"
  },
  {
    id: "kintsugi",
    name: "Кинцуги",
    desc: "Обсидиановые кости усиливаются с ×1.48 до ×1.75 каждая.",
    color: "#facc15",
    icon: "bolt",
    rarity: "epic"
  },
  {
    id: "alloy",
    name: "Алхимический Сплав",
    desc: "Если в мешочке есть 3 и более разных материала — ×1.9 к множителю.",
    color: "#a3e635",
    icon: "flask",
    rarity: "rare"
  },
  {
    id: "greed_bank",
    name: "Копилка Жадности",
    desc: "Навсегда добавляет +0.55 к множителю за каждый пройденный раунд.",
    color: "#f59e0b",
    icon: "coin",
    rarity: "common"
  },
  {
    id: "master_anvil",
    name: "Наковальня Мастера",
    desc: "Каждый выбранный апгрейд в Кузнице навсегда даёт +5 к базе броска.",
    color: "#94a3b8",
    icon: "hammer",
    rarity: "common"
  },
  {
    id: "crit_eater",
    name: "Пожиратель Критов",
    desc: "Каждый выпавший Крит навсегда усиливает множитель на +0.25 до конца забега.",
    color: "#fbbf24",
    icon: "eye",
    rarity: "epic"
  },
  {
    id: "time_shard",
    name: "Осколок Времени",
    desc: "+1 бросок на раунд. Каждый сэкономленный бросок даёт ×1.18 на весь забег.",
    color: "#818cf8",
    icon: "hourglass",
    rarity: "epic"
  },
  {
    id: "dim_prism",
    name: "Призма Измерений",
    desc: "Каждая кость от d12 и выше (включая 4D и 5D) даёт ×1.38 к множителю.",
    color: "#c084fc",
    icon: "prism",
    rarity: "epic"
  },
  {
    id: "supernova",
    name: "Сверхновая",
    desc: "Когда общий множитель броска достигает ×10 и выше — он удваивается (×2.0)!",
    color: "#f472b6",
    icon: "nova",
    rarity: "epic"
  }
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function isRelicEligible(relicId, run) {
  if (run.relics.includes(relicId)) return false;
  const mats = new Set(run.dice.map((d) => d.material));
  const maxFaces = Math.max(...run.dice.map((d) => (DICE_META[d.type] ? DICE_META[d.type].max : 4)));
  if (relicId === "forge_hearth") return mats.has("bronze");
  if (relicId === "gem_heart") return mats.has("ruby");
  if (relicId === "kintsugi") return mats.has("obsidian");
  if (relicId === "alloy") return mats.size >= 2;
  if (relicId === "dim_prism") return maxFaces >= 10 || run.round >= 6;
  if (relicId === "supernova") return run.round >= 5;
  return true;
}

export function renderIconSvg(icon, color = "#f3d27a", size = 22) {
  const c = color;
  const paths = {
    plus: `<path d="M12 5v14M5 12h14" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`,
    poly: `<polygon points="12,3 20,8 20,16 12,21 4,16 4,8" fill="none" stroke="${c}" stroke-width="2"/><path d="M12 3v18M4 8l8 4 8-4" stroke="${c}" stroke-width="1.3" opacity="0.7"/>`,
    anvil: `<path d="M4 10h16l-2 5H6l-2-5zM8 15l-1 4h10l-1-4M12 4v4M9 6l3 2 3-2" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    spark: `<path d="M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`,
    rune: `<circle cx="12" cy="12" r="8" fill="none" stroke="${c}" stroke-width="1.8"/><polygon points="12,5 18,16 6,16" fill="none" stroke="${c}" stroke-width="1.8"/>`,
    flame: `<path d="M12 3c3 3.5 5 6.3 5 9.5a5 5 0 0 1-10 0c0-2.2 1.2-4.4 2.5-6 .3 1.4 1.2 2.2 2.2 2.2-.3-2.2.3-4.1.3-5.7z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`,
    mirror: `<rect x="5" y="4" width="6" height="16" rx="2" fill="none" stroke="${c}" stroke-width="1.9"/><rect x="13" y="4" width="6" height="16" rx="2" fill="none" stroke="${c}" stroke-width="1.9" opacity="0.65"/>`,
    tri: `<polygon points="12,3 21,19 3,19" fill="none" stroke="${c}" stroke-width="2"/><circle cx="12" cy="14" r="2.2" fill="${c}"/>`,
    stairs: `<path d="M4 18h4v-4h4v-4h4V6h4" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    dots: `<circle cx="7" cy="8" r="2.2" fill="${c}"/><circle cx="17" cy="8" r="2.2" fill="${c}"/><circle cx="12" cy="12" r="2.2" fill="${c}"/><circle cx="7" cy="16" r="2.2" fill="${c}"/><circle cx="17" cy="16" r="2.2" fill="${c}"/>`,
    clash: `<path d="M4 12h5l3-5 3 10 3-5h2" fill="none" stroke="${c}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`,
    bounce: `<path d="M4 17l5-9 5 6 6-9" fill="none" stroke="${c}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 5h4v4" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`,
    star: `<polygon points="12,2.5 14.8,8.7 21.5,9.3 16.4,13.8 18,20.5 12,17 6,20.5 7.6,13.8 2.5,9.3 9.2,8.7" fill="none" stroke="${c}" stroke-width="1.9" stroke-linejoin="round"/>`,
    one: `<circle cx="12" cy="12" r="8.5" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M10.5 9.2L12.5 7.5V16.5M10 16.5h5" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`,
    crown: `<path d="M3 17l2-9 5 4 2-6 2 6 5-4 2 9H3z" fill="none" stroke="${c}" stroke-width="1.9" stroke-linejoin="round"/>`,
    clover: `<circle cx="12" cy="7.5" r="3" fill="none" stroke="${c}" stroke-width="1.8"/><circle cx="7.5" cy="12" r="3" fill="none" stroke="${c}" stroke-width="1.8"/><circle cx="16.5" cy="12" r="3" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M12 13v7" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`,
    balance: `<path d="M12 4v16M5 8h14M6 8l-2 5h4l-2-5zM18 8l-2 5h4l-2-5z" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>`,
    waves: `<circle cx="12" cy="12" r="3" fill="${c}"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="9.5" fill="none" stroke="${c}" stroke-width="1.3" opacity="0.6"/>`,
    gem: `<polygon points="12,3 20,9 12,21 4,9" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><path d="M4 9h16M12 3l-3 6 3 12 3-12-3-6z" fill="none" stroke="${c}" stroke-width="1.2" opacity="0.75"/>`,
    bolt: `<polygon points="13,2 5,13 11,13 10,22 19,10 13,10" fill="none" stroke="${c}" stroke-width="1.9" stroke-linejoin="round"/>`,
    flask: `<path d="M9 3h6M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3" fill="none" stroke="${c}" stroke-width="1.9" stroke-linejoin="round"/><path d="M7.5 15h9" stroke="${c}" stroke-width="1.6"/>`,
    coin: `<circle cx="12" cy="12" r="8.5" fill="none" stroke="${c}" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="none" stroke="${c}" stroke-width="1.3" opacity="0.7"/>`,
    hammer: `<path d="M5 19l8-8M11 5l8 8-3 3-8-8 3-3z" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    eye: `<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" fill="none" stroke="${c}" stroke-width="1.9"/><circle cx="12" cy="12" r="2.8" fill="${c}"/>`,
    hourglass: `<path d="M6 3h12M6 21h12M7 3v4l5 5 5-5V3M7 21v-4l5-5 5 5v4" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>`,
    prism: `<rect x="4" y="4" width="16" height="16" fill="none" stroke="${c}" stroke-width="1.7"/><rect x="8.5" y="8.5" width="7" height="7" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M4 4l4.5 4.5M20 4l-4.5 4.5M4 20l4.5-4.5M20 20l-4.5-4.5" stroke="${c}" stroke-width="1.3" opacity="0.8"/>`,
    nova: `<circle cx="12" cy="12" r="4" fill="${c}"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M19.1 4.9l-2.8 2.8M7.7 16.3l-2.8 2.8" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`
  };
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${paths[icon] || paths.spark}</svg>`;
}
