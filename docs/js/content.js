export const MAX_DICE = 8;

export const DICE_TYPES = ["d4", "d6", "d8", "d10", "d12", "d20", "d36", "d64"];

export const DICE_META = {
  d4:  { label: "d4",  name: "Тетраэдр",      max: 4,  dim: 3, mult: 1.0,  costBase: 0 },
  d6:  { label: "d6",  name: "Гексаэдр",      max: 6,  dim: 3, mult: 1.15, costBase: 14 },
  d8:  { label: "d8",  name: "Октаэдр",       max: 8,  dim: 3, mult: 1.35, costBase: 45 },
  d10: { label: "d10", name: "Декаэдр",       max: 10, dim: 3, mult: 1.65, costBase: 140 },
  d12: { label: "d12", name: "Додекаэдр",     max: 12, dim: 3, mult: 2.1,  costBase: 420 },
  d20: { label: "d20", name: "Икосаэдр",      max: 20, dim: 3, mult: 3.0,  costBase: 1350 },
  d36: { label: "4D",  name: "Тессеракт",     max: 36, dim: 4, mult: 5.5,  costBase: 9000,  needAscend: true },
  d64: { label: "5D",  name: "Сингулярность", max: 64, dim: 5, mult: 11.0, costBase: 55000, needAscend: true }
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
    dmgMul: 1.0,
    costBase: 0,
    bonusShort: "Базовый урон ×1"
  },
  bronze: {
    name: "Бронза",
    swatch: "#c79248",
    ink: "#fff5d4",
    inkStroke: "#241305",
    sparkColor: 0xffd27a,
    weightLabel: "Тяжёлый",
    dmgMul: 1.85,
    costBase: 32,
    bonusShort: "Урон ×1.85 • Тяжёлый удар"
  },
  ruby: {
    name: "Рубин",
    swatch: "#d91643",
    ink: "#fff4d1",
    inkStroke: "#240208",
    sparkColor: 0xff547c,
    weightLabel: "Средний",
    dmgMul: 3.4,
    costBase: 185,
    bonusShort: "Урон ×3.4 • Двойной крит"
  },
  obsidian: {
    name: "Обсидиан",
    swatch: "#1c1c29",
    ink: "#ffd86e",
    inkStroke: "#040407",
    sparkColor: 0xffb845,
    weightLabel: "Массивный",
    dmgMul: 6.5,
    costBase: 1100,
    bonusShort: "Урон ×6.5 • Ударная волна"
  },
  aether: {
    name: "Эфир",
    swatch: "#58d5ff",
    ink: "#ffffff",
    inkStroke: "#09182e",
    sparkColor: 0x7ce8ff,
    weightLabel: "Парящий",
    dmgMul: 13.0,
    costBase: 7500,
    bonusShort: "Урон ×13 • Всегда в круге"
  }
};

export const SLOT_COSTS = [0, 12, 55, 220, 950, 4200, 18000, 85000];

export const REALMS = [
  {
    id: 1,
    name: "Подвал Таверны",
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
    name: "Гномья Кузня",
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
    name: "Хрустальный Склеп",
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
    name: "Астральный Разлом",
    accent: "#c084fc",
    bgHex: 0x090614,
    gravity: -20,
    dustColor: [204, 152, 255],
    dustRise: 0.12,
    lightKey: 0xf0e4ff,
    lightTorch: 0xc084fc,
    lightRim: 0x38bdf8
  }
];

export function getRealmForFloor(floor) {
  const idx = Math.min(3, Math.floor((Math.max(1, floor) - 1) / 5));
  return REALMS[idx];
}

export function getMonsterHp(floor) {
  const isBoss = floor % 5 === 0;
  let hp = 10 * Math.pow(1.48, floor - 1);
  if (isBoss) hp *= 2.4;
  return Math.round(hp);
}

export function getMonsterGold(floor) {
  const isBoss = floor % 5 === 0;
  let g = 6 * Math.pow(1.36, floor - 1);
  if (isBoss) g *= 3.5;
  return Math.round(g);
}

const MONSTER_POOL = {
  1: [
    { key: "rat", name: "Подвальная крыса", color: "#c29b70" },
    { key: "slime", name: "Болотный слизень", color: "#4ade80" },
    { key: "goblin", name: "Гоблин-ворюга", color: "#84cc16" },
    { key: "mimic", name: "Жадный мимик", color: "#f59e0b" }
  ],
  2: [
    { key: "orc", name: "Орк-наёмник", color: "#f97316" },
    { key: "golem", name: "Угольный голем", color: "#fb923c" },
    { key: "goblin", name: "Гоблин-пироман", color: "#ef4444" },
    { key: "mimic", name: "Кованый мимик", color: "#fbbf24" }
  ],
  3: [
    { key: "skeleton", name: "Скелет-страж", color: "#94a3b8" },
    { key: "wraith", name: "Призрак склепа", color: "#38bdf8" },
    { key: "gargoyle", name: "Хрустальная горгулья", color: "#67e8f9" },
    { key: "lich", name: "Ученик лича", color: "#a78bfa" }
  ],
  4: [
    { key: "eye", name: "Око Разлома", color: "#c084fc" },
    { key: "wraith", name: "Астральная тень", color: "#e879f9" },
    { key: "golem", name: "Квантовый страж", color: "#67e8f9" },
    { key: "lich", name: "Хранитель Граней", color: "#f472b6" }
  ]
};

const BOSS_POOL = [
  { key: "boss_king_rat", name: "Король Крыс", color: "#f59e0b" },
  { key: "boss_colossus", name: "Железный Колосс", color: "#fb923c" },
  { key: "boss_dragon", name: "Древний Дракон", color: "#ef4444" },
  { key: "boss_architect", name: "Архитектор Граней", color: "#c084fc" }
];

export function getMonsterForFloor(floor) {
  const isBoss = floor % 5 === 0;
  const realm = getRealmForFloor(floor);
  let info;
  if (isBoss) {
    const bIdx = Math.min(BOSS_POOL.length - 1, Math.floor(floor / 5) - 1);
    info = BOSS_POOL[bIdx];
    const loopNum = Math.floor((floor - 1) / 20);
    const suffix = loopNum > 0 ? ` +${loopNum}` : "";
    return { ...info, name: info.name + suffix, isBoss: true, hp: getMonsterHp(floor), gold: getMonsterGold(floor) };
  }
  const list = MONSTER_POOL[realm.id] || MONSTER_POOL[1];
  info = list[(floor - 1) % list.length];
  return { ...info, isBoss: false, hp: getMonsterHp(floor), gold: getMonsterGold(floor) };
}

// Стилизованная тёмно-фэнтезийная векторная графика монстров
export function getMonsterSvg(key, accent = "#f3cd66") {
  const svgs = {
    rat: `
      <ellipse cx="42" cy="54" rx="22" ry="15" fill="#4a382c" stroke="#8a6c54" stroke-width="2"/>
      <circle cx="26" cy="36" r="8" fill="#5c4637" stroke="#8a6c54" stroke-width="2"/>
      <circle cx="26" cy="36" r="4" fill="#9e6358"/>
      <circle cx="48" cy="34" r="8" fill="#5c4637" stroke="#8a6c54" stroke-width="2"/>
      <circle cx="48" cy="34" r="4" fill="#9e6358"/>
      <ellipse cx="38" cy="48" rx="16" ry="12" fill="#5e4839"/>
      <circle cx="32" cy="45" r="2.8" fill="#ff3b3b"/>
      <circle cx="44" cy="45" r="2.8" fill="#ff3b3b"/>
      <polygon points="36,52 40,52 38,56" fill="#e5989b"/>
      <path d="M58 56 Q72 48 68 34" fill="none" stroke="#9e6358" stroke-width="3" stroke-linecap="round"/>
      <path d="M24 51 L15 48 M24 54 L15 56 M52 51 L61 48 M52 54 L61 56" stroke="#d4c5b4" stroke-width="1.4" opacity="0.7"/>
    `,
    slime: `
      <path d="M16 58 Q14 30 40 24 Q66 30 64 58 Q52 65 40 64 Q28 65 16 58 Z" fill="#166534" stroke="#4ade80" stroke-width="2.2"/>
      <path d="M23 53 Q24 36 40 31 Q55 36 57 53" fill="#22c55e" opacity="0.45"/>
      <circle cx="31" cy="46" r="3.5" fill="#ecfccb"/>
      <circle cx="49" cy="46" r="3.5" fill="#ecfccb"/>
      <circle cx="31" cy="46" r="1.5" fill="#052e16"/>
      <circle cx="49" cy="46" r="1.5" fill="#052e16"/>
      <circle cx="52" cy="36" r="3" fill="#bbf7d0" opacity="0.6"/>
      <circle cx="27" cy="56" r="2.2" fill="#bbf7d0" opacity="0.45"/>
    `,
    goblin: `
      <polygon points="10,36 28,40 26,48" fill="#4d7c0f" stroke="#84cc16" stroke-width="1.8"/>
      <polygon points="70,36 52,40 54,48" fill="#4d7c0f" stroke="#84cc16" stroke-width="1.8"/>
      <ellipse cx="40" cy="44" rx="18" ry="17" fill="#3f6212" stroke="#84cc16" stroke-width="2"/>
      <path d="M28 40 L37 43 L29 45 Z" fill="#fde047"/>
      <path d="M52 40 L43 43 L51 45 Z" fill="#fde047"/>
      <path d="M31 53 Q40 58 49 53" fill="none" stroke="#1a2e05" stroke-width="2.5"/>
      <polygon points="34,53 36,57 38,54" fill="#fefce8"/>
      <polygon points="46,53 44,57 42,54" fill="#fefce8"/>
    `,
    mimic: `
      <rect x="18" y="34" width="44" height="28" rx="4" fill="#5c3416" stroke="#d97706" stroke-width="2.2"/>
      <path d="M18 34 L22 22 L58 22 L62 34 Z" fill="#78350f" stroke="#f59e0b" stroke-width="2"/>
      <rect x="18" y="34" width="44" height="10" fill="#1c0808"/>
      <polygon points="22,34 26,41 30,34 34,41 38,34 42,41 46,34 50,41 54,34 58,41 58,34" fill="#fef3c7"/>
      <circle cx="31" cy="28" r="3" fill="#ff3b3b"/>
      <circle cx="49" cy="28" r="3" fill="#ff3b3b"/>
      <path d="M36 42 Q40 52 46 47" fill="none" stroke="#f43f5e" stroke-width="4" stroke-linecap="round"/>
    `,
    orc: `
      <rect x="22" y="24" width="36" height="36" rx="11" fill="#365314" stroke="#f97316" stroke-width="2"/>
      <path d="M24 34 L36 39 M56 34 L44 39" stroke="#1a2e05" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="32" cy="40" r="2.8" fill="#ff4d2e"/>
      <circle cx="48" cy="40" r="2.8" fill="#ff4d2e"/>
      <polygon points="29,56 32,46 35,56" fill="#fef3c7"/>
      <polygon points="45,56 48,46 51,56" fill="#fef3c7"/>
      <path d="M26 24 L20 18 M54 24 L60 18" stroke="#fb923c" stroke-width="3" stroke-linecap="round"/>
    `,
    golem: `
      <polygon points="40,14 62,28 58,58 22,58 18,28" fill="#292524" stroke="#fb923c" stroke-width="2.2"/>
      <path d="M40 14 L40 58 M18 28 L62 28" stroke="#fb923c" stroke-width="1.4" opacity="0.5"/>
      <polygon points="28,36 36,38 29,42" fill="#ff7028"/>
      <polygon points="52,36 44,38 51,42" fill="#ff7028"/>
      <path d="M30 49 L40 46 L50 49" fill="none" stroke="#ff7028" stroke-width="2.4"/>
    `,
    skeleton: `
      <ellipse cx="40" cy="36" rx="18" ry="16" fill="#cbd5e1" stroke="#64748b" stroke-width="2"/>
      <rect x="30" y="48" width="20" height="12" rx="3" fill="#cbd5e1" stroke="#64748b" stroke-width="2"/>
      <circle cx="33" cy="36" r="4.5" fill="#0f172a"/>
      <circle cx="47" cy="36" r="4.5" fill="#0f172a"/>
      <circle cx="33" cy="36" r="1.8" fill="#38bdf8"/>
      <circle cx="47" cy="36" r="1.8" fill="#38bdf8"/>
      <polygon points="40,41 37,46 43,46" fill="#0f172a"/>
      <path d="M34 52 V59 M40 52 V59 M46 52 V59" stroke="#334155" stroke-width="1.8"/>
    `,
    wraith: `
      <path d="M20 62 Q18 22 40 16 Q62 22 60 62 L52 54 L46 62 L40 54 L34 62 L28 54 Z" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
      <ellipse cx="40" cy="36" rx="11" ry="13" fill="#020617"/>
      <circle cx="36" cy="35" r="2.6" fill="#38bdf8"/>
      <circle cx="44" cy="35" r="2.6" fill="#38bdf8"/>
    `,
    gargoyle: `
      <path d="M8 26 Q20 18 30 34 L22 48 Z" fill="#1e293b" stroke="#67e8f9" stroke-width="1.8"/>
      <path d="M72 26 Q60 18 50 34 L58 48 Z" fill="#1e293b" stroke="#67e8f9" stroke-width="1.8"/>
      <polygon points="40,20 53,36 48,58 32,58 27,36" fill="#334155" stroke="#67e8f9" stroke-width="2"/>
      <circle cx="35" cy="37" r="2.5" fill="#67e8f9"/>
      <circle cx="45" cy="37" r="2.5" fill="#67e8f9"/>
    `,
    lich: `
      <path d="M24 26 L30 14 L36 22 L40 11 L44 22 L50 14 L56 26 Z" fill="#581c87" stroke="#c084fc" stroke-width="1.8"/>
      <ellipse cx="40" cy="40" rx="16" ry="17" fill="#1e1b4b" stroke="#a78bfa" stroke-width="2"/>
      <circle cx="34" cy="39" r="3.2" fill="#e879f9"/>
      <circle cx="46" cy="39" r="3.2" fill="#e879f9"/>
      <path d="M33 50 L40 54 L47 50" fill="none" stroke="#c084fc" stroke-width="2"/>
    `,
    eye: `
      <path d="M12 40 Q40 14 68 40 Q40 66 12 40 Z" fill="#1e1035" stroke="#c084fc" stroke-width="2.4"/>
      <circle cx="40" cy="40" r="12" fill="#7c3aed" stroke="#e9d5ff" stroke-width="1.6"/>
      <ellipse cx="40" cy="40" rx="4" ry="10" fill="#090414"/>
      <circle cx="44" cy="36" r="2.2" fill="#ffffff"/>
    `,
    boss_king_rat: `
      <path d="M26 24 L30 14 L36 21 L40 12 L44 21 L50 14 L54 24 Z" fill="#f59e0b" stroke="#fef08a" stroke-width="1.8"/>
      <ellipse cx="40" cy="44" rx="22" ry="17" fill="#451a03" stroke="#f59e0b" stroke-width="2.4"/>
      <circle cx="31" cy="41" r="3.5" fill="#ff2e2e"/>
      <circle cx="49" cy="41" r="3.5" fill="#ff2e2e"/>
      <polygon points="34,52 37,58 40,52 43,58 46,52" fill="#fef3c7"/>
    `,
    boss_colossus: `
      <polygon points="40,10 66,24 62,62 18,62 14,24" fill="#1c1917" stroke="#fb923c" stroke-width="2.8"/>
      <polygon points="40,18 56,28 53,54 27,54 24,28" fill="#431407" stroke="#f97316" stroke-width="1.6"/>
      <rect x="27" y="33" width="26" height="6" rx="2" fill="#ff5500"/>
      <path d="M29 48 H51" stroke="#fb923c" stroke-width="3" stroke-linecap="round"/>
    `,
    boss_dragon: `
      <path d="M12 20 L28 32 L22 14 Z" fill="#7f1d1d" stroke="#ef4444" stroke-width="2"/>
      <path d="M68 20 L52 32 L58 14 Z" fill="#7f1d1d" stroke="#ef4444" stroke-width="2"/>
      <polygon points="40,18 60,34 52,60 40,65 28,60 20,34" fill="#450a0a" stroke="#ef4444" stroke-width="2.4"/>
      <polygon points="28,37 37,40 30,44" fill="#fde047"/>
      <polygon points="52,37 43,40 50,44" fill="#fde047"/>
      <polygon points="34,54 37,61 40,55 43,61 46,54" fill="#fef3c7"/>
    `,
    boss_architect: `
      <rect x="18" y="18" width="44" height="44" fill="none" stroke="#c084fc" stroke-width="2.4" transform="rotate(45 40 40)"/>
      <rect x="25" y="25" width="30" height="30" fill="#1e1038" stroke="#67e8f9" stroke-width="2"/>
      <circle cx="40" cy="40" r="8" fill="#e879f9"/>
      <circle cx="40" cy="40" r="3.5" fill="#ffffff"/>
    `
  };
  return `<svg viewBox="0 0 80 76" width="68" height="64" class="monster-svg">${svgs[key] || svgs.rat}</svg>`;
}

// Улучшения Алтаря (пассивная инкрементальная прокачка)
export const ALTAR_UPGRADES = [
  {
    id: "auto_roll",
    name: "Рука Голема (Автобросок)",
    desc: (lvl) =>
      lvl === 0
        ? "Сама бросает кости каждые 2.8 сек. Можно просто смотреть и качаться!"
        : `Автобросок каждые ${Math.max(0.75, 2.8 - (lvl - 1) * 0.32).toFixed(2)} сек.`,
    maxLvl: 7,
    baseCost: 22,
    costMul: 2.35,
    accent: "#6ee7b7"
  },
  {
    id: "power",
    name: "Заточка Граней",
    desc: (lvl) => `Общий урон всех костей +${lvl * 25}% → +${(lvl + 1) * 25}%`,
    maxLvl: 25,
    baseCost: 18,
    costMul: 1.55,
    accent: "#f3cd66"
  },
  {
    id: "rune_power",
    name: "Сила Рунного Круга",
    desc: (lvl) => {
      const cur = (1.5 + lvl * 0.25).toFixed(2).replace(/\.?0+$/, "");
      const nxt = (1.5 + (lvl + 1) * 0.25).toFixed(2).replace(/\.?0+$/, "");
      return `Бонус в центре стола: ×${cur} → ×${nxt}`;
    },
    maxLvl: 10,
    baseCost: 35,
    costMul: 1.95,
    accent: "#38bdf8"
  },
  {
    id: "crit_power",
    name: "Ярость Крита",
    desc: (lvl) => `Максимальная грань бьёт в ×${(2.0 + lvl * 0.5).toFixed(1)} → ×${(2.5 + lvl * 0.5).toFixed(1)} сильнее`,
    maxLvl: 10,
    baseCost: 45,
    costMul: 2.0,
    accent: "#fde047"
  },
  {
    id: "gold_greed",
    name: "Золотая Жила",
    desc: (lvl) => `Золото с монстров +${lvl * 30}% → +${(lvl + 1) * 30}%`,
    maxLvl: 15,
    baseCost: 40,
    costMul: 1.75,
    accent: "#fbbf24"
  },
  {
    id: "combo_amp",
    name: "Резонанс Комбо",
    desc: (lvl) => `Пары, тройки и лесенки усиливаются на +${lvl * 40}% → +${(lvl + 1) * 40}%`,
    maxLvl: 10,
    baseCost: 75,
    costMul: 2.1,
    accent: "#c4b5fd"
  }
];

export function getAltarCost(upg, lvl) {
  return Math.round(upg.baseCost * Math.pow(upg.costMul, lvl));
}

// Улучшения Вознесения (постоянные, за Осколки Грани)
export const ASCEND_UPGRADES = [
  {
    id: "shard_dmg",
    name: "Печать Вечности",
    desc: (lvl) => `Постоянный урон ×${Math.pow(2, lvl)} → ×${Math.pow(2, lvl + 1)}`,
    maxLvl: 10,
    baseCost: 1,
    costMul: 2.2
  },
  {
    id: "shard_gold",
    name: "Алхимия Веков",
    desc: (lvl) => `Постоянное золото ×${(1 + lvl * 0.75).toFixed(2).replace(/\.?0+$/, "")} → ×${(1 + (lvl + 1) * 0.75).toFixed(2).replace(/\.?0+$/, "")}`,
    maxLvl: 10,
    baseCost: 1,
    costMul: 2.0
  },
  {
    id: "unlock_hyper",
    name: "Ключ Старших Измерений",
    desc: (lvl) => (lvl === 0 ? "Открывает эволюцию d20 → 4D Тессеракт и 5D Сингулярность!" : "Старшие измерения открыты!"),
    maxLvl: 1,
    baseCost: 2,
    costMul: 1
  }
];

export function getAscendCost(upg, lvl) {
  return Math.max(1, Math.round(upg.baseCost * Math.pow(upg.costMul, lvl)));
}
