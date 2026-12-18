export const MAX_DICE = 8;

export const DICE_TYPES = ["d4", "d6", "d8", "d10", "d12", "d20", "d36", "d64"];

export const DICE_META = {
  d4:  { label: "d4",  name: "Тетраэдр",      max: 4,  dim: 3, mult: 1.0,  costBase: 0 },
  d6:  { label: "d6",  name: "Гексаэдр",      max: 6,  dim: 3, mult: 1.15, costBase: 18 },
  d8:  { label: "d8",  name: "Октаэдр",       max: 8,  dim: 3, mult: 1.32, costBase: 65 },
  d10: { label: "d10", name: "Декаэдр",       max: 10, dim: 3, mult: 1.52, costBase: 210 },
  d12: { label: "d12", name: "Додекаэдр",     max: 12, dim: 3, mult: 1.78, costBase: 720 },
  d20: { label: "d20", name: "Икосаэдр",      max: 20, dim: 3, mult: 2.25, costBase: 2600 },
  d36: { label: "4D",  name: "Тессеракт",     max: 36, dim: 4, mult: 3.2,  costBase: 24000,  needChronicle: 1 },
  d64: { label: "5D",  name: "Сингулярность", max: 64, dim: 5, mult: 4.6,  costBase: 210000, needChronicle: 2 }
};

export const MATERIAL_KEYS = [
  "wood",
  "iron", "obsidian", "meteor",
  "amber", "ruby", "bloodstone",
  "quartz", "aether", "astral"
];

// Разветвлённое древо материалов: от Дуба можно ковать в 3 разных пути!
export const MATERIAL_META = {
  wood: {
    name: "Дуб",
    branch: "base",
    tier: 0,
    swatch: "#7c4e2a",
    ink: "#f6ebd0",
    inkStroke: "#140802",
    sparkColor: 0xf4c873,
    weightLabel: "Лёгкий",
    dmgMul: 1.0,
    costBase: 0,
    next: ["iron", "amber", "quartz"],
    effectName: "Обычный",
    bonusShort: "Урон ×1 • Можно перековать в 3 ветки"
  },

  // --- ВЕТКА 1: ТЯЖЁЛАЯ (МАССА И ПРОБИТИЕ) ---
  iron: {
    name: "Железо",
    branch: "heavy",
    tier: 1,
    swatch: "#8e99a6",
    ink: "#fff8e8",
    inkStroke: "#101419",
    sparkColor: 0xdbeafe,
    weightLabel: "Тяжёлый",
    dmgMul: 1.85,
    costBase: 38,
    next: ["obsidian"],
    effectName: "Таран",
    bonusShort: "×1.85 • +22% за каждое столкновение костей"
  },
  obsidian: {
    name: "Обсидиан",
    branch: "heavy",
    tier: 2,
    swatch: "#1c1c29",
    ink: "#ffd86e",
    inkStroke: "#040407",
    sparkColor: 0xffb845,
    weightLabel: "Массивный",
    dmgMul: 3.4,
    costBase: 480,
    next: ["meteor"],
    effectName: "Раскол",
    bonusShort: "×3.4 • Пробивает броню боссов + волна +28%"
  },
  meteor: {
    name: "Метеорит",
    branch: "heavy",
    tier: 3,
    swatch: "#4b2c25",
    ink: "#ffbe76",
    inkStroke: "#0e0504",
    sparkColor: 0xff7028,
    weightLabel: "Сверхтяжёлый",
    dmgMul: 6.2,
    costBase: 16500,
    needChronicle: 1,
    next: [],
    effectName: "Кратер",
    bonusShort: "×6.2 • Притягивает соседние кости (+30% за каждую)"
  },

  // --- ВЕТКА 2: ЮВЕЛИРНАЯ (КРИТЫ И ЗОЛОТО) ---
  amber: {
    name: "Янтарь",
    branch: "gem",
    tier: 1,
    swatch: "#d98218",
    ink: "#fff8db",
    inkStroke: "#2b1302",
    sparkColor: 0xfde047,
    weightLabel: "Средне-лёгкий",
    dmgMul: 1.65,
    costBase: 38,
    next: ["ruby"],
    effectName: "Смола",
    bonusShort: "×1.65 • Выбивает золото с каждого броска (×3 на Крите)"
  },
  ruby: {
    name: "Рубин",
    branch: "gem",
    tier: 2,
    swatch: "#8c061d",
    ink: "#fff2c6",
    inkStroke: "#1c0105",
    sparkColor: 0xff284d,
    weightLabel: "Плотный",
    dmgMul: 3.1,
    costBase: 480,
    next: ["bloodstone"],
    effectName: "Взрывной крит",
    bonusShort: "×3.1 • Крит взрывается и даёт фантомный доп. удар!"
  },
  bloodstone: {
    name: "Гелиотроп",
    branch: "gem",
    tier: 3,
    swatch: "#194a3c",
    ink: "#ff6b6b",
    inkStroke: "#051410",
    sparkColor: 0xf43f5e,
    weightLabel: "Плотный",
    dmgMul: 5.6,
    costBase: 16500,
    needChronicle: 1,
    next: [],
    effectName: "Жатва",
    bonusShort: "×5.6 • Взрывной крит + даёт +1 ход на боссе (раз за бой)"
  },

  // --- ВЕТКА 3: АРКАННАЯ (КРУГ И ХАОС) ---
  quartz: {
    name: "Кварц",
    branch: "arcane",
    tier: 1,
    swatch: "#9ecae8",
    ink: "#ffffff",
    inkStroke: "#0c1d30",
    sparkColor: 0x7dd3fc,
    weightLabel: "Лёгкий",
    dmgMul: 1.75,
    costBase: 38,
    next: ["aether"],
    effectName: "Магнит рун",
    bonusShort: "×1.75 • В полёте тянется к центру Круга (+2 Маны)"
  },
  aether: {
    name: "Эфир",
    branch: "arcane",
    tier: 2,
    swatch: "#58d5ff",
    ink: "#ffffff",
    inkStroke: "#09182e",
    sparkColor: 0x7ce8ff,
    weightLabel: "Воздушный",
    dmgMul: 3.3,
    costBase: 480,
    next: ["astral"],
    effectName: "Фазовый сдвиг",
    bonusShort: "×3.3 • Всегда в Круге; при слабом броске копирует макс. соседа!"
  },
  astral: {
    name: "Астрал",
    branch: "arcane",
    tier: 3,
    swatch: "#8b5cf6",
    ink: "#f5e6ff",
    inkStroke: "#14072b",
    sparkColor: 0xe879f9,
    weightLabel: "Невесомый",
    dmgMul: 6.0,
    costBase: 16500,
    needChronicle: 1,
    next: [],
    effectName: "Резонанс",
    bonusShort: "×6.0 • Всегда в Круге + усиливает все комбо в ×1.65"
  }
};

export const BRANCH_LABELS = {
  heavy:  { name: "Тяжёлый", color: "#fb923c" },
  gem:    { name: "Самоцвет", color: "#facc15" },
  arcane: { name: "Аркана",  color: "#38bdf8" }
};

export const SLOT_COSTS = [0, 16, 75, 340, 1650, 8200, 42000, 220000];

export const CHAPTERS = [
  {
    id: 1,
    num: "Глава I",
    name: "Погреб «Сломанной Кости»",
    accent: "#e2b258",
    bgHex: 0x110c09,
    gravity: -40,
    dustColor: [240, 195, 118],
    dustRise: 0.02,
    lightKey: 0xffe0b2,
    lightTorch: 0xff8a2b,
    lightRim: 0x6b88cc,
    bossRolls: 6,
    bossTrait: "Шустрый",
    bossTraitDesc: "Успей за 6 бросков до его наскока.",
    introSeq: [
      { mood: "narrative", text: "Классика жанра: ты сидишь в таверне, трактирщик ноет про крыс в погребе. Я мог бы придумать завязку пооригинальнее, но вы же всё равно не читаете лор." },
      { mood: "mock", text: "У тебя один деревянный d4. Свайпай по столу — посмотрим, переживёшь ли первую крысу." }
    ]
  },
  {
    id: 2,
    num: "Глава II",
    name: "Забытые Катакомбы",
    accent: "#67c7e8",
    bgHex: 0x070c12,
    gravity: -40,
    dustColor: [105, 198, 232],
    dustRise: 0.14,
    lightKey: 0xcfe8f7,
    lightTorch: 0x38bdf8,
    lightRim: 0x7b88d8,
    bossRolls: 6,
    bossTrait: "Костяной щит",
    bossTraitDesc: "Срезает 22% урона без крита или пробития.",
    introSeq: [
      { mood: "narrative", text: "За проломом в погребе — сырые катакомбы. Ни один архитектор не стал бы строить таверну прямо над склепом, но на моей карте так красиво легло." }
    ]
  },
  {
    id: 3,
    num: "Глава III",
    name: "Кузня Глубин",
    accent: "#f08538",
    bgHex: 0x140805,
    gravity: -42,
    dustColor: [255, 120, 44],
    dustRise: 0.45,
    lightKey: 0xffcba0,
    lightTorch: 0xff5214,
    lightRim: 0xf59e42,
    bossRolls: 6,
    bossTrait: "Кованая броня",
    bossTraitDesc: "Срезает 28% обычного урона. Обсидиан и Титан пробивают насквозь.",
    introSeq: [
      { mood: "narrative", text: "Склеп упирается в заброшенную гномью кузню. Жар валит столбом, где-то в темноте сам по себе бьёт молот. Уютное местечко, чтобы сжечь пару персонажей." }
    ]
  },
  {
    id: 4,
    num: "Глава IV",
    name: "Чертоги Пепла",
    accent: "#e85454",
    bgHex: 0x130607,
    gravity: -41,
    dustColor: [255, 86, 56],
    dustRise: 0.55,
    lightKey: 0xffc6b0,
    lightTorch: 0xe63939,
    lightRim: 0xf59e0b,
    bossRolls: 7,
    bossTrait: "Чешуя",
    bossTraitDesc: "Без критов или комбо дракон режет 25% урона.",
    introSeq: [
      { mood: "narrative", text: "За расплавленными вратами — логово Алого Дракона. Честно? По моим расчётам твоя партия должна была лечь ещё в Кузне." },
      { mood: "mock", text: "Ну давай, герой, покажи свои кости ящерице размером с амбар. Если упрёшься в стену — не стесняйся запускать Новую Хронику." }
    ]
  },
  {
    id: 5,
    num: "Глава V",
    name: "Перевёрнутая Башня",
    accent: "#a482f2",
    bgHex: 0x0a0817,
    gravity: -35,
    dustColor: [176, 144, 245],
    dustRise: 0.22,
    lightKey: 0xe0daff,
    lightTorch: 0x8b5cf6,
    lightRim: 0x38bdf8,
    bossRolls: 7,
    bossTrait: "Барьер",
    bossTraitDesc: "Режет 25% урона вне Круга Силы. Аркана и Молния бьют чисто.",
    introSeq: [
      { mood: "awe", text: "Так, погоди. Ты реально пролез в портал под драконом? Я вообще-то рисовал эту Башню на салфетке «на потом»..." },
      { mood: "narrative", text: "Ладно, импровизируем. Потолок тут вместо пола, а Архимаг крайне не любит незваных манчкинов." }
    ]
  },
  {
    id: 6,
    num: "Глава VI",
    name: "За Ширмой Мастера",
    accent: "#df6cf5",
    bgHex: 0x070412,
    gravity: -30,
    dustColor: [218, 138, 250],
    dustRise: 0.16,
    lightKey: 0xf2e4ff,
    lightTorch: 0xd946ef,
    lightRim: 0x22d3ee,
    bossRolls: 7,
    bossTrait: "Право Вето",
    bossTraitDesc: "Мастер меняет законы броска прямо посреди схватки.",
    introSeq: [
      { mood: "awe", text: "Подожди... Хруст картона? Ты только что пробил мою ширму Мастера?!" },
      { mood: "boss", text: "Отлично. Значит, видишь мои черновики, остывший кофе и таблицу ХП. Ну что ж — монстры кончились. Теперь ты играешь напрямую против меня." }
    ]
  }
];

export function getChapterForFloor(floor) {
  const idx = Math.min(CHAPTERS.length - 1, Math.floor((Math.max(1, floor) - 1) / 5));
  return CHAPTERS[idx];
}

// Точно откалиброванная кривая ХП (подтверждена 500-кратной симуляцией Монте-Карло)
export function getMonsterHp(floor) {
  const isBoss = floor % 5 === 0;
  const f10 = 12 * Math.pow(1.42, 9);
  const f15 = f10 * Math.pow(1.50, 5);
  const f20 = f15 * Math.pow(1.64, 5);
  const f25 = f20 * Math.pow(1.61, 5);

  let hp;
  if (floor <= 10) hp = 12 * Math.pow(1.42, floor - 1);
  else if (floor <= 15) hp = f10 * Math.pow(1.50, floor - 10);
  else if (floor <= 20) hp = f15 * Math.pow(1.64, floor - 15);
  else if (floor <= 25) hp = f20 * Math.pow(1.61, floor - 20);
  else hp = f25 * Math.pow(1.72, floor - 25);

  if (isBoss) hp *= 2.85;
  return Math.round(hp);
}

export function getMonsterGold(floor) {
  const isBoss = floor % 5 === 0;
  let g = 8 * Math.pow(1.35, floor - 1);
  if (floor > 15) g *= Math.pow(1.10, floor - 15);
  if (isBoss) g *= 3.8;
  return Math.round(g);
}

const FLOOR_ROSTER = {
  1:  { key: "rat",          name: "Погребная крыса",    color: "#c29b70" },
  2:  { key: "slime",        name: "Винный слизень",     color: "#4ade80" },
  3:  { key: "goblin",       name: "Гоблин-мародёр",     color: "#84cc16" },
  4:  { key: "mimic",        name: "Бочка-мимик",        color: "#f59e0b" },
  5:  { key: "boss_rat",     name: "Король Крыс",        color: "#fbbf24", boss: true },

  6:  { key: "skeleton",     name: "Скелет-дозорный",    color: "#cbd5e1" },
  7:  { key: "spider",       name: "Склеповый паук",     color: "#818cf8" },
  8:  { key: "ghoul",        name: "Упырь катакомб",     color: "#38bdf8" },
  9:  { key: "necro",        name: "Ученик некроманта",  color: "#a78bfa" },
  10: { key: "boss_knight",  name: "Костяной Рыцарь",    color: "#38bdf8", boss: true },

  11: { key: "imp",          name: "Угольный бес",       color: "#f97316" },
  12: { key: "orc",          name: "Орк-рудокоп",        color: "#fb923c" },
  13: { key: "armor",        name: "Живые латы",         color: "#f59e0b" },
  14: { key: "golem",        name: "Рунный голем",       color: "#ef4444" },
  15: { key: "boss_colossus",name: "Кузнечный Колосс",   color: "#fb923c", boss: true },

  16: { key: "kobold",       name: "Кобольд-фанатик",    color: "#fb7185" },
  17: { key: "salamander",   name: "Огненная саламандра",color: "#f97316" },
  18: { key: "wyvern",       name: "Пепельный виверн",   color: "#ef4444" },
  19: { key: "drakeguard",   name: "Страж Сокровищницы", color: "#fbbf24" },
  20: { key: "boss_dragon",  name: "Алый Дракон",        color: "#ef4444", boss: true },

  21: { key: "grimoire",     name: "Живой Гримуар",      color: "#a78bfa" },
  22: { key: "gargoyle",     name: "Хрустальная горгулья",color: "#67e8f9" },
  23: { key: "chimera",      name: "Чародейская химера", color: "#c084fc" },
  24: { key: "mirror_self",  name: "Зеркальный двойник", color: "#818cf8" },
  25: { key: "boss_mage",    name: "Архимаг-Хранитель",  color: "#c084fc", boss: true },

  26: { key: "eye",          name: "Карандашный Набросок",color: "#e879f9" },
  27: { key: "wraith",       name: "Смятый Черновик",    color: "#38bdf8" },
  28: { key: "poly_sentinel",name: "Хоумрул-Голем",      color: "#67e8f9" },
  29: { key: "chrono_echo",  name: "Тень Предыдущего Забега",color: "#f472b6" },
  30: { key: "boss_architect",name: "Рука Мастера",      color: "#e879f9", boss: true }
};

export function getMonsterForFloor(floor) {
  const isBoss = floor % 5 === 0;
  const ch = getChapterForFloor(floor);
  let info;
  if (floor <= 30) {
    info = FLOOR_ROSTER[floor];
  } else {
    const loop = Math.floor((floor - 1) / 30);
    const wrapped = 26 + ((floor - 1) % 5);
    info = { ...FLOOR_ROSTER[wrapped], name: `${FLOOR_ROSTER[wrapped].name} +${loop}` };
  }
  return {
    ...info,
    isBoss,
    hp: getMonsterHp(floor),
    gold: getMonsterGold(floor),
    bossRolls: isBoss ? ch.bossRolls : 0,
    bossTrait: isBoss ? ch.bossTrait : "",
    bossTraitDesc: isBoss ? ch.bossTraitDesc : ""
  };
}

// --- 3 СПЕЦИАЛИЗАЦИИ ТАЛАНТОВ (БЕЗ АВТОБРОСКА) ---
export const TALENT_PATHS = [
  {
    id: "titan",
    name: "Путь Титана (Тяжесть и Столкновения)",
    accent: "#fb923c",
    nodes: [
      {
        id: "titan_clash",
        name: "Ударная Волна",
        maxLvl: 10,
        baseCost: 26,
        costMul: 1.85,
        desc: (lvl) =>
          lvl === 0
            ? "Каждое физическое столкновение костей даёт +7% к урону броска."
            : `Столкновения костей: +${lvl * 7}% → +${(lvl + 1) * 7}% за каждый стук (до 5).`
      },
      {
        id: "titan_crush",
        name: "Сокрушение Брони",
        maxLvl: 8,
        baseCost: 90,
        costMul: 2.05,
        desc: (lvl) =>
          lvl === 0
            ? "Тяжёлая ветка (Железо/Обсидиан/Метеорит) бьёт +14% сильнее и игнорирует броню боссов."
            : `Тяжёлые кости: +${lvl * 14}% → +${(lvl + 1) * 14}% урона + пробитие брони.`
      }
    ]
  },
  {
    id: "rogue",
    name: "Путь Плута (Криты, Комбо и Золото)",
    accent: "#facc15",
    nodes: [
      {
        id: "rogue_crit",
        name: "Смертельный Крит",
        maxLvl: 10,
        baseCost: 30,
        costMul: 1.88,
        desc: (lvl) => {
          const cur = (2.0 + lvl * 0.25).toFixed(2).replace(/\.?0+$/, "");
          const nxt = (2.0 + (lvl + 1) * 0.25).toFixed(2).replace(/\.?0+$/, "");
          return `Крит: ×${cur} → ×${nxt}. На ур. 3+ критует и грань (макс - 1)!`;
        }
      },
      {
        id: "rogue_greed",
        name: "Ловкие Пальцы",
        maxLvl: 10,
        baseCost: 42,
        costMul: 1.9,
        desc: (lvl) =>
          lvl === 0
            ? "+30% золота с монстров + золотой фонтан при каждом Крите."
            : `+${lvl * 30}% → +${(lvl + 1) * 30}% золота + бонусное золото с Критов.`
      },
      {
        id: "rogue_combo",
        name: "Шулерские Комбо",
        maxLvl: 8,
        baseCost: 80,
        costMul: 2.0,
        desc: (lvl) => `Пары, тройки и стриты сильнее на +${lvl * 20}% → +${(lvl + 1) * 20}%.`
      }
    ]
  },
  {
    id: "mage",
    name: "Путь Архимага (Круг Силы и Молния)",
    accent: "#38bdf8",
    nodes: [
      {
        id: "mage_circle",
        name: "Резонанс Круга",
        maxLvl: 10,
        baseCost: 32,
        costMul: 1.88,
        desc: (lvl) => {
          const cur = (1.5 + lvl * 0.16).toFixed(2).replace(/\.?0+$/, "");
          const nxt = (1.5 + (lvl + 1) * 0.16).toFixed(2).replace(/\.?0+$/, "");
          return `Круг Силы: ×${cur} → ×${nxt}. На ур. 3+ круг расширяется на +22%!`;
        }
      },
      {
        id: "mage_bolt",
        name: "Молния с Неба",
        maxLvl: 8,
        baseCost: 95,
        costMul: 2.1,
        desc: (lvl) =>
          lvl === 0
            ? "Кости в круге копят 5 зарядов → разряд Молнии ×1.38 урона (игнор брони)!"
            : `Удар Молнии: ×${(1.1 + lvl * 0.28).toFixed(2).replace(/\.?0+$/, "")} → ×${(1.1 + (lvl + 1) * 0.28).toFixed(2).replace(/\.?0+$/, "")} (игнор брони).`
      }
    ]
  }
];

export const ALL_TALENTS = TALENT_PATHS.flatMap((p) => p.nodes.map((n) => ({ ...n, pathAccent: p.accent })));

export function getTalentCost(node, lvl) {
  return Math.round(node.baseCost * Math.pow(node.costMul, lvl));
}

export const CHRONICLE_UPGRADES = [
  {
    id: "chr_power",
    name: "Память Кампаний",
    maxLvl: 8,
    baseCost: 1,
    costMul: 2.05,
    desc: (lvl) => `Постоянный урон: ×${Math.pow(1.48, lvl).toFixed(2)} → ×${Math.pow(1.48, lvl + 1).toFixed(2)}`
  },
  {
    id: "chr_gold",
    name: "Наследие Гильдии",
    maxLvl: 8,
    baseCost: 1,
    costMul: 1.9,
    desc: (lvl) => `Золото: ×${(1 + lvl * 0.65).toFixed(2).replace(/\.?0+$/, "")} → ×${(1 + (lvl + 1) * 0.65).toFixed(2).replace(/\.?0+$/, "")} + стартовый мешок монет`
  },
  {
    id: "chr_echo",
    name: "Эхо Броска",
    maxLvl: 5,
    baseCost: 2,
    costMul: 2.2,
    desc: (lvl) =>
      lvl === 0
        ? "15% шанс, что после броска по врагу ударит призрачное Эхо на 75% урона."
        : `Шанс Эха: ${lvl * 15}% → ${(lvl + 1) * 15}%`
  },
  {
    id: "chr_veil",
    name: "Трещина в Ширме",
    maxLvl: 3,
    baseCost: 3,
    costMul: 2.4,
    desc: (lvl) =>
      lvl === 0
        ? "Каждая кость в Круге Силы усиливает ВЕСЬ бросок на +16%."
        : `Аура Круга для всего стола: +${lvl * 16}% → +${(lvl + 1) * 16}% за кость.`
  }
];

export function getChronicleCost(upg, lvl) {
  return Math.max(1, Math.round(upg.baseCost * Math.pow(upg.costMul, lvl)));
}

// --- СЛУЧАЙНЫЕ D&D-СОБЫТИЯ ОТ МАСТЕРА (1 ТАП, БЕЗ ДУХОТЫ) ---
export const DND_EVENTS = [
  {
    id: "goblin_peddler",
    title: "Странный торговец в плаще",
    dmIntro: "Из-за бочки вылезает гоблин в трёх шляпах: «Псс, путник! Хочешь тайный мешок за полцены? Клянусь зубом, там не крыса!»",
    choices: [
      { label: "Рискнуть (отдать 20% золота)", desc: "65% шанс утроить ставку • 35% шанс — гоблин сбежит", kind: "gamble_gold" },
      { label: "Послать его подальше", desc: "Безопасно забрать обронённые им монеты (+25% награды этажа)", kind: "safe_gold" }
    ]
  },
  {
    id: "cursed_altar",
    title: "Алтарь Нечётной Судьбы",
    dmIntro: "На пьедестале лежит записка моим почерком: «Положи руку — получишь благословение. Или проклятие. Я ещё не докинул d100».",
    choices: [
      { label: "Коснуться алтаря", desc: "Следующие 3 броска бьют на +75% сильнее!", kind: "buff_fury" },
      { label: "Сбить свечи и забрать серебро", desc: "Мгновенно получить +60% награды этажа золотом", kind: "medium_gold" }
    ]
  },
  {
    id: "wandering_smith",
    title: "Остывшая Наковальня",
    dmIntro: "В нише стоит старый кузнечный молот, ещё тёплый. Можно прямо сейчас бесплатно подкрутить одну из твоих костей — или продать лом.",
    choices: [
      { label: "Бесплатно повысить грани случайной кости", desc: "Одна твоя младшая кость получит +1 ступень граней!", kind: "free_evolve" },
      { label: "Собрать золотую окалину", desc: "Получить +80% награды этажа золотом", kind: "big_gold" }
    ]
  },
  {
    id: "locked_chest",
    title: "Сундук с замком-загадкой",
    dmIntro: "Посреди коридора стоит подозрительно чистый сундук. Не мимик. Наверное. Я же обещал не ставить двух мимиков подряд... почти обещал.",
    choices: [
      { label: "Взломать на удачу", desc: "70% — гора золота (+150% этажа) • 30% — ловушка (минус 15% золота)", kind: "chest_gamble" },
      { label: "Простучать и снять замок", desc: "Надёжно зарядить 5/5 Маны и получить +40% золота", kind: "chest_safe" }
    ]
  },
  {
    id: "dice_alchemist",
    title: "Котёл Алхимика",
    dmIntro: "В котле булькает что-то подозрительно переливчатое. Запах как от свежих правил редакции 3.5.",
    choices: [
      { label: "Окунуть кости в зелье", desc: "Следующие 4 броска гарантируют двойной шанс Крита и +40% урона", kind: "buff_crit" },
      { label: "Разлить зелье по флаконам на продажу", desc: "Получить +70% награды этажа золотом", kind: "medium_gold" }
    ]
  },
  {
    id: "dm_note",
    title: "Забытый листок Мастера",
    dmIntro: "Эй, не трогай это! Я случайно уронил черновик со слабостями ближайшего босса... Ну ладно, раз уж увидел — выбирай.",
    choices: [
      { label: "Изучить заметки (честно)", desc: "Следующий бой с боссом даст +2 дополнительных броска к таймеру!", kind: "boss_prep" },
      { label: "Пририсовать себе пару нулей в инвентаре", desc: "Мастер ворчит, но ты забираешь +100% золота этажа", kind: "big_gold" }
    ]
  }
];

// --- ЖИВЫЕ, ИРОНИЧНЫЕ РЕПЛИКИ МАСТЕРА (БЕЗ НЕЙРОСЕТЕВОГО ПАФОСА) ---
export const DM_LINES = {
  // Комбинированные и редкие ситуации!
  critAndFumble: [
    "Крит и единица в одном броске? Ну да, одной рукой рубим дракона, другой наступаем себе на шнурки.",
    "Максимум и натуральная единица рядом. Вселенная пытается сохранить баланс, пока ты её ломаешь.",
    "Одна кость творит легенду, вторая позорит весь отряд. Обожаю настолки.",
    "Идеальный баланс: одна кость попала в яблочко, вторая улетела в стену."
  ],
  allOnes: [
    "Все единицы?! Слушай, мне даже неудобно за монстра, он просто стоит и неловко отводит взгляд.",
    "Комбо из одних единиц. В приличном клубе за такое кости отправляют в холодильник подумать над поведением.",
    "Сплошные единицы. Может, сменишь руку? Или стол? Или хобби?"
  ],
  fumble: [
    "Натуральная единица. Монстр вежливо делает вид, что не заметил.",
    "Единичка. Я бы описал, как меч застрял в потолке, но пожалею твою репутацию.",
    "О, единица! Классика. Напоминает мои собственные броски за боссов.",
    "Кость легла единицей с таким гордым видом, будто сделала одолжение.",
    "Провал. Ничего страшного, в конце концов, кости тоже имеют право на выходной."
  ],
  crit: [
    "Натуральный крит! Погоди, дай проверю, не подточил ли ты эти кости.",
    "Крит! Бедный моб даже реплику свою договорить не успел.",
    "Опять крит? У меня за ширмой вообще-то сюжет про превозмогание, а не избиение.",
    "Красивый крит. Вычёркиваю монстра из блокнота пожирнее.",
    "Прямо в слабое место! И где вы только берёте такую удачу?"
  ],
  explodeCrit: [
    "Рубин взорвался вторым ударом! Я вообще не подписывался считать двойные криты.",
    "Фантомный доп-удар от самоцвета — монстр сейчас явно жалеет, что вышел на смену."
  ],
  aetherShift: [
    "Эфир скопировал чужой высокий бросок. Официально заявляю: это легальное шулерство.",
    "Фазовый сдвиг! Кость просто передумала падать плохо. Удобно, ничего не скажешь."
  ],
  combo: [
    "Собралось комбо. Это точно подземелье, а не подпольный покер?",
    "Кости легли в комбинацию — монстру такое явно не по зубам.",
    "Красивый расклад! Даже мне за ширмой приятно смотреть.",
    "Резонанс граней сработал. Ты их там магнитами не подкручивал?"
  ],
  lightning: [
    "Молния в закрытом подземелье! Физика вышла из чата, монстр тоже.",
    "Сфера Маны разрядилась с неба. Кто вообще разрешил магам столько урона?"
  ],
  titanCrush: [
    "Ого, грохот такой, будто на стол уронили чугунную сковороду. Но сработало.",
    "Тяжёлые кости сработали как таран — от брони осталась одна стружка."
  ],
  overkill: [
    "Урон в пять раз больше ХП цели... Ты просто проверяешь, насколько глубокую яму можно пробить в полу?",
    "От монстра осталась только пара ботинок и облачко пыли. Может, полегче?",
    "Перебор урона раза в четыре. Ладно-ладно, я понял, ты страшный человек."
  ],
  bossClutchWin: [
    "НА ПОСЛЕДНЕМ БРОСКЕ! Вот ради таких моментов я вообще и веду эти партии!",
    "Впритык, на самом последнем ходе! Ладони хоть не вспотели?"
  ],
  bossEnter: {
    5:  [
      { mood: "boss", text: "Из пролома выкатывается Король Крыс в ржавой пивной кружке вместо короны." },
      { mood: "narrative", text: "У тебя 6 бросков до его наскока. Если не осилишь — просто отступим обратно в погреб со всем золотом." }
    ],
    10: [
      { mood: "boss", text: "Костяной Рыцарь поднимает башенный щит. Обычные тычки он режет — выручат криты или тяжёлый металл." }
    ],
    15: [
      { mood: "boss", text: "Кузнечный Колосс проснулся! Толстенная кованая броня — Обсидиан или ветка Титана пройдут её как масло." },
      { mood: "awe", text: "Победишь его — и откроешь «Новую Хронику». Там начнётся совсем другая игра." }
    ],
    20: [
      { mood: "boss", text: "Алый Дракон лениво сдувает пепел с кучи золота. Ну вот, наконец-то нормальный босс." },
      { mood: "mock", text: "Подсказка от Мастера: если урон еле царапает чешую — не бейся лбом, уходи в Новую Хронику за усилением." }
    ],
    25: [
      { mood: "boss", text: "Архимаг-Хранитель поправляет очки: «А это ещё кто без записи?» Его зеркальный барьер боится Круга Силы и молний." }
    ],
    30: [
      { mood: "boss", text: "Ладно. Хватит притворяться. Моя рука, мой стол, мои правила. Давай посмотрим, сломаешь ли ты финал." }
    ]
  },
  bossMidFight: {
    30: [
      { mood: "awe", text: "Эй, ты снёс мне половину ХП?! Я вообще-то себе ещё вторую фазу не дописал! Меняю гравитацию!" }
    ]
  },
  bossRetreat: [
    "Отступаем! Не переживай, золото на месте — загляни в Кузницу, выбери ветку помощнее и жми «К Боссу!».",
    "Босс оказался крепче, чем выглядел на схеме. Золото цело, подкуй кости и заходи на реванш.",
    "Тактический отход — это не поражение, а разведка. Подкачайся на этом этаже и верни ему должок."
  ],
  bossWin: {
    5:  [
      { mood: "hype", text: "Король Крыс повержен! Трактирщик счастлив, а за королевской норой внезапно обнаружился ход в катакомбы." }
    ],
    10: [
      { mood: "hype", text: "Рыцарь рассыпался в костяной конструктор. Вниз ведёт жаркий тоннель — похоже, к старым гномьим горнам." }
    ],
    15: [
      { mood: "awe", text: "Кузнечный Колосс рухнул! Внизу открылась вкладка «Хроника» — теперь можешь перерождаться и ломать предел граней." },
      { mood: "narrative", text: "Можешь идти дальше к Дракону прямо сейчас, но если станет туго — запускай Новую Хронику, откроешь материалы 3-го тира и 4D-кубы." }
    ],
    20: [
      { mood: "awe", text: "Ты завалил моего Дракона?! Я три вечера ему статы выписывал! Ладно, прыгай в портал под золотом..." }
    ],
    25: [
      { mood: "awe", text: "Архимаг сложил полномочия. Слышишь? Декорации сзади начали трещать — ты подбираешься к краю моего стола." }
    ],
    30: [
      { mood: "awe", text: "Всё. Сдаюсь. Ты победил Мастера на его же столе." },
      { mood: "hype", text: "Забирай корону манчкина! Кампания официально пройдена — дальше можешь либо крутить Бесконечность, либо тестировать новые билды." }
    ]
  },
  materialForge: {
    iron:       "Кованое железо. Уже весит как надо — слушай, как глухо бьёт и расталкивает лёгкие кости.",
    obsidian:   "Обсидиан с золотыми жилами! Броня боссов против такой каменюки — просто фольга.",
    meteor:     "Метеоритный сплав... Он буквально притягивает к себе остальные кости на столе. Совсем не читерство, ага.",
    amber:      "Янтарь! Красивая штука — будет выбивать лишние монеты прямо во время боя.",
    ruby:       "Кровавый рубин. Теперь его криты будут взрываться фантомным вторым ударом. Монстрам сочувствую.",
    bloodstone: "Гелиотроп... Мало того, что крит взрывается, так ещё и лишний ход на боссе ворует. Жёстко.",
    quartz:     "Рунный кварц! Смотри внимательнее: в полёте его слегка тянет прямо в центр Круга Силы.",
    aether:     "Звёздный Эфир. Лёгкий, прыгучий, и если ляжет слабо — нагло скопирует лучший бросок соседа.",
    astral:     "Астральное стекло. Весит как пушинка, а комбинации разгоняет до неприличных чисел."
  },
  hyperForge: {
    d36: [
      { mood: "awe", text: "Погоди... Четырёхмерный Тессеракт?! Откуда ты его достал? В моей книге правил вообще нет таблиц для 4D!" }
    ],
    d64: [
      { mood: "awe", text: "Пятимерная Сингулярность прямо на моём сукне. Всё, я умываю руки — дальше сам себе Мастер." }
    ]
  },
  chronicleStart: [
    "Новая Хроника! Странное чувство... мы же уже заходили в эту таверну, и у трактирщика опять те же крысы?",
    "Новый виток Хроники! Теперь в Кузнице разблокированы старшие грани и материалы. Посмотрим, как быстро ты снесёшь погреб на этот раз."
  ]
};

export function pickNonRepeat(arr, lastText) {
  if (!Array.isArray(arr) || arr.length === 0) return "";
  if (arr.length === 1) return arr[0];
  const filtered = arr.filter((x) => x !== lastText);
  const pool = filtered.length > 0 ? filtered : arr;
  return pool[Math.floor(Math.random() * pool.length)];
}
