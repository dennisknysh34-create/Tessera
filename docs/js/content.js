export const MAX_DICE = 8;

export const DICE_TYPES = ["d4", "d6", "d8", "d10", "d12", "d20", "d36", "d64"];

export const DICE_META = {
  d4:  { label: "d4",  name: "Тетраэдр",      max: 4,  dim: 3, mult: 1.0,  costBase: 0 },
  d6:  { label: "d6",  name: "Гексаэдр",      max: 6,  dim: 3, mult: 1.15, costBase: 16 },
  d8:  { label: "d8",  name: "Октаэдр",       max: 8,  dim: 3, mult: 1.35, costBase: 55 },
  d10: { label: "d10", name: "Декаэдр",       max: 10, dim: 3, mult: 1.65, costBase: 175 },
  d12: { label: "d12", name: "Додекаэдр",     max: 12, dim: 3, mult: 2.1,  costBase: 540 },
  d20: { label: "d20", name: "Икосаэдр",      max: 20, dim: 3, mult: 3.0,  costBase: 1850 },
  d36: { label: "4D",  name: "Тессеракт",     max: 36, dim: 4, mult: 6.0,  costBase: 12000, needChronicle: 1 },
  d64: { label: "5D",  name: "Сингулярность", max: 64, dim: 5, mult: 13.0, costBase: 85000, needChronicle: 2 }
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
    bonusShort: "Урон ×1 • Лёгкий и прыгучий"
  },
  bronze: {
    name: "Бронза",
    swatch: "#c79248",
    ink: "#fff5d4",
    inkStroke: "#241305",
    sparkColor: 0xffd27a,
    weightLabel: "Тяжёлый",
    dmgMul: 1.9,
    costBase: 36,
    bonusShort: "Урон ×1.9 • Тяжёлый удар (Путь Титана)"
  },
  ruby: {
    name: "Рубин",
    swatch: "#9e0a24",
    ink: "#fff4d1",
    inkStroke: "#240208",
    sparkColor: 0xff3054,
    weightLabel: "Плотный",
    dmgMul: 3.6,
    costBase: 220,
    bonusShort: "Урон ×3.6 • Усиленный Крит (Путь Плута)"
  },
  obsidian: {
    name: "Обсидиан",
    swatch: "#1c1c29",
    ink: "#ffd86e",
    inkStroke: "#040407",
    sparkColor: 0xffb845,
    weightLabel: "Массивный",
    dmgMul: 7.0,
    costBase: 1450,
    bonusShort: "Урон ×7 • Пробивает броню боссов"
  },
  aether: {
    name: "Эфир",
    swatch: "#58d5ff",
    ink: "#ffffff",
    inkStroke: "#09182e",
    sparkColor: 0x7ce8ff,
    weightLabel: "Звёздный",
    dmgMul: 14.0,
    costBase: 9800,
    bonusShort: "Урон ×14 • Всегда заряжает Рунный круг"
  }
};

export const SLOT_COSTS = [0, 14, 65, 280, 1250, 5600, 26000, 130000];

// 6 связных глав классического фэнтези-спуска -> космический финал
export const CHAPTERS = [
  {
    id: 1,
    num: "Глава I",
    name: "Погреб «Сломанной Кости»",
    subtitle: "Старт приключения под полом таверны",
    accent: "#f3cd66",
    bgHex: 0x16100c,
    gravity: -40,
    dustColor: [255, 218, 138],
    dustRise: 0.02,
    lightKey: 0xffe4b8,
    lightTorch: 0xff9436,
    lightRim: 0x86a8ff,
    bossRolls: 6,
    bossTrait: "Быстрый",
    bossTraitDesc: "Нужно одолеть за 6 бросков до его наскока.",
    introDM: "Добро пожаловать в «Сломанную Кость». Трактирщик бледен: в винном погребе кто-то прогрыз стену. Бери первую кость — поглядим, кто там скребётся."
  },
  {
    id: 2,
    num: "Глава II",
    name: "Забытые Катакомбы",
    subtitle: "Склепы старого города за проломом в стене",
    accent: "#7dd3fc",
    bgHex: 0x090f16,
    gravity: -40,
    dustColor: [110, 214, 255],
    dustRise: 0.14,
    lightKey: 0xd6eeff,
    lightTorch: 0x38bdf8,
    lightRim: 0x818cf8,
    bossRolls: 6,
    bossTrait: "Костяной щит",
    bossTraitDesc: "Срезает 20% урона от слабых бросков без крита или тяжести.",
    introDM: "За королевской норой зияет древний проход. Воздух пахнет сырым камнем и старой магией — под таверной прятались городские катакомбы."
  },
  {
    id: 3,
    num: "Глава III",
    name: "Заброшенная Кузня Глубин",
    subtitle: "Древние гномьи залы, где ещё тлеют горны",
    accent: "#fb923c",
    bgHex: 0x170a06,
    gravity: -42,
    dustColor: [255, 128, 48],
    dustRise: 0.45,
    lightKey: 0xffd2a0,
    lightTorch: 0xff5a18,
    lightRim: 0xffa84c,
    bossRolls: 6,
    bossTrait: "Кованая броня",
    bossTraitDesc: "Снижает обычный урон на 25%. Ударные волны и Обсидиан пробивают насквозь.",
    introDM: "Спуск за троном Костяного Рыцаря выводит к жару. Огромные гномьи меха до сих пор качают воздух сами по себе — здесь правят железо и огонь."
  },
  {
    id: 4,
    num: "Глава IV",
    name: "Чертоги Пепла",
    subtitle: "Вулканическое логово за вратами Кузни",
    accent: "#f87171",
    bgHex: 0x160708,
    gravity: -41,
    dustColor: [255, 96, 64],
    dustRise: 0.55,
    lightKey: 0xffcfb8,
    lightTorch: 0xef4444,
    lightRim: 0xf59e0b,
    bossRolls: 7,
    bossTrait: "Драконья чешуя",
    bossTraitDesc: "Грозный жар! Пробивается критами, молниями и мощными комбо.",
    introDM: "За расплавленными вратами Кузни открывается исполинский свод. Горы золота блестят в свете лавы... и одна из этих гор только что открыла глаз."
  },
  {
    id: 5,
    num: "Глава V",
    name: "Перевёрнутая Башня",
    subtitle: "Портал со дна сокровищницы в цитадель Архимага",
    accent: "#a78bfa",
    bgHex: 0x0c091a,
    gravity: -35,
    dustColor: [184, 152, 255],
    dustRise: 0.22,
    lightKey: 0xe6e0ff,
    lightTorch: 0x8b5cf6,
    lightRim: 0x38bdf8,
    bossRolls: 7,
    bossTrait: "Зеркальный барьер",
    bossTraitDesc: "Отражает 20% обычного урона; магия Рунного круга и молнии бьют в полную силу.",
    introDM: "Под телом дракона пульсирует синий разлом. Шаг внутрь — и гравитация дрожит: ты стоишь на потолке Башни того, кто населил все эти подземелья."
  },
  {
    id: 6,
    num: "Глава VI",
    name: "Стол Архитектора",
    subtitle: "За ширмой Мастера, где рождаются грани реальности",
    accent: "#e879f9",
    bgHex: 0x090516,
    gravity: -28,
    dustColor: [224, 148, 255],
    dustRise: 0.16,
    lightKey: 0xf5e8ff,
    lightTorch: 0xd946ef,
    lightRim: 0x22d3ee,
    bossRolls: 7,
    bossTrait: "Искажение граней",
    bossTraitDesc: "Финальное испытание за пределами трёх измерений.",
    introDM: "Погоди... декорации рассыпаются! Ты прошёл сквозь мою ширму Мастера прямо к истоку костей. Ну что ж — сыграем без правил!"
  }
];

export function getChapterForFloor(floor) {
  const idx = Math.min(CHAPTERS.length - 1, Math.floor((Math.max(1, floor) - 1) / 5));
  return CHAPTERS[idx];
}

export function getMonsterHp(floor) {
  const isBoss = floor % 5 === 0;
  let hp = 12 * Math.pow(1.42, floor - 1);
  if (floor > 15) hp *= Math.pow(1.06, floor - 15);
  if (floor > 25) hp *= Math.pow(1.10, floor - 25);
  if (isBoss) hp *= 2.75;
  return Math.round(hp);
}

export function getMonsterGold(floor) {
  const isBoss = floor % 5 === 0;
  let g = 8 * Math.pow(1.34, floor - 1);
  if (floor > 15) g *= Math.pow(1.06, floor - 15);
  if (floor > 25) g *= Math.pow(1.08, floor - 25);
  if (isBoss) g *= 4.0;
  return Math.round(g);
}

// 30 уникальных встреч (24 монстра + 6 боссов глав)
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

  26: { key: "eye",          name: "Око Разлома",        color: "#e879f9" },
  27: { key: "wraith",       name: "Астральный жнец",    color: "#38bdf8" },
  28: { key: "poly_sentinel",name: "Страж Многогранника",color: "#67e8f9" },
  29: { key: "chrono_echo",  name: "Эхо Хроники",        color: "#f472b6" },
  30: { key: "boss_architect",name: "Архитектор Граней", color: "#e879f9", boss: true }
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
    info = FLOOR_ROSTER[wrapped];
    info = { ...info, name: `${info.name} (За Гранью +${loop})` };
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

// --- 3 ОСМЫСЛЕННЫЕ ВЕТКИ ТАЛАНТОВ + АВТОБРОСОК ---
export const TALENT_PATHS = [
  {
    id: "utility",
    name: "Подручные Мастера",
    accent: "#6ee7b7",
    nodes: [
      {
        id: "auto_roll",
        name: "Рука Голема",
        maxLvl: 6,
        baseCost: 26,
        costMul: 2.45,
        desc: (lvl) =>
          lvl === 0
            ? "Сама бросает кости каждые 2.5 сек — чистый релакс."
            : `Автобросок каждые ${Math.max(0.75, 2.5 - (lvl - 1) * 0.34).toFixed(2)} сек.`
      }
    ]
  },
  {
    id: "titan",
    name: "Путь Титана (Сила и Вес)",
    accent: "#fb923c",
    nodes: [
      {
        id: "titan_clash",
        name: "Ударная Волна",
        maxLvl: 12,
        baseCost: 24,
        costMul: 1.72,
        desc: (lvl) =>
          lvl === 0
            ? "Каждое физическое столкновение костей высекает +18% доп. урона!"
            : `Каждое столкновение костей даёт +${lvl * 18}% → +${(lvl + 1) * 18}% к урону броска.`
      },
      {
        id: "titan_crush",
        name: "Сокрушение Брони",
        maxLvl: 10,
        baseCost: 85,
        costMul: 1.95,
        desc: (lvl) =>
          lvl === 0
            ? "Тяжёлые кости (Бронза/Обсидиан) бьют +35% сильнее и игнорируют броню боссов."
            : `Тяжёлые кости: +${lvl * 35}% → +${(lvl + 1) * 35}% урона и пробитие брони.`
      }
    ]
  },
  {
    id: "rogue",
    name: "Путь Плута (Криты и Золото)",
    accent: "#facc15",
    nodes: [
      {
        id: "rogue_crit",
        name: "Смертельный Крит",
        maxLvl: 12,
        baseCost: 30,
        costMul: 1.78,
        desc: (lvl) => {
          const cur = (2.0 + lvl * 0.6).toFixed(1);
          const nxt = (2.0 + (lvl + 1) * 0.6).toFixed(1);
          return `Максимальная грань: ×${cur} → ×${nxt} урона. На ур. 3+ критует и грань (макс - 1)!`;
        }
      },
      {
        id: "rogue_greed",
        name: "Карманная Кража",
        maxLvl: 12,
        baseCost: 42,
        costMul: 1.82,
        desc: (lvl) =>
          lvl === 0
            ? "+35% золота с монстров, а каждый Крит выбивает золото прямо во время боя!"
            : `+${lvl * 35}% → +${(lvl + 1) * 35}% золота + золотой фонтан при каждом Крите.`
      },
      {
        id: "rogue_combo",
        name: "Шулерские Комбо",
        maxLvl: 10,
        baseCost: 75,
        costMul: 1.95,
        desc: (lvl) =>
          `Пары, тройки и лесенки усиливаются на +${lvl * 45}% → +${(lvl + 1) * 45}%.`
      }
    ]
  },
  {
    id: "mage",
    name: "Путь Архимага (Рунный Круг)",
    accent: "#38bdf8",
    nodes: [
      {
        id: "mage_circle",
        name: "Резонанс Круга",
        maxLvl: 12,
        baseCost: 34,
        costMul: 1.85,
        desc: (lvl) => {
          const cur = (1.5 + lvl * 0.35).toFixed(2).replace(/\.?0+$/, "");
          const nxt = (1.5 + (lvl + 1) * 0.35).toFixed(2).replace(/\.?0+$/, "");
          return `Урон в центре круга: ×${cur} → ×${nxt}. На ур. 3+ сам круг расширяется на +22%!`;
        }
      },
      {
        id: "mage_bolt",
        name: "Молния Архимага",
        maxLvl: 10,
        baseCost: 95,
        costMul: 2.05,
        desc: (lvl) =>
          lvl === 0
            ? "Кости в круге заряжают Сферу Маны (5 зарядов) → удар Молнией ×2.5 урона!"
            : `Разряд Молнии с неба: ×${(2.5 + (lvl - 1) * 0.9).toFixed(1)} → ×${(2.5 + lvl * 0.9).toFixed(1)} урона (игнор брони).`
      }
    ]
  }
];

export const ALL_TALENTS = TALENT_PATHS.flatMap((p) => p.nodes.map((n) => ({ ...n, pathAccent: p.accent })));

export function getTalentCost(node, lvl) {
  return Math.round(node.baseCost * Math.pow(node.costMul, lvl));
}

// --- НОВАЯ ХРОНИКА (ОСМЫСЛЕННЫЙ ПРЕСТИЖ) ---
export const CHRONICLE_UPGRADES = [
  {
    id: "chr_power",
    name: "Память Кампаний",
    maxLvl: 10,
    baseCost: 1,
    costMul: 2.1,
    desc: (lvl) => `Постоянный урон всех костей: ×${Math.pow(2, lvl)} → ×${Math.pow(2, lvl + 1)}`
  },
  {
    id: "chr_gold",
    name: "Наследие Гильдии",
    maxLvl: 10,
    baseCost: 1,
    costMul: 1.95,
    desc: (lvl) => `Постоянное золото: ×${(1 + lvl * 0.85).toFixed(2).replace(/\.?0+$/, "")} → ×${(1 + (lvl + 1) * 0.85).toFixed(2).replace(/\.?0+$/, "")} + стартовый капитал`
  },
  {
    id: "chr_echo",
    name: "Эхо Броска",
    maxLvl: 5,
    baseCost: 2,
    costMul: 2.3,
    desc: (lvl) =>
      lvl === 0
        ? "18% шанс, что после броска по врагу ударит призрачное Эхо на 100% урона!"
        : `Шанс призрачного Эха: ${lvl * 18}% → ${Math.min(90, (lvl + 1) * 18)}%`
  },
  {
    id: "chr_veil",
    name: "Взлом Ширмы",
    maxLvl: 3,
    baseCost: 4,
    costMul: 2.6,
    desc: (lvl) =>
      lvl === 0
        ? "Каждая кость внутри Рунного круга усиливает ВСЕ кости на столе на +20%!"
        : `Аура круга для всего стола: +${lvl * 20}% → +${(lvl + 1) * 20}% за кость в круге.`
  }
];

export function getChronicleCost(upg, lvl) {
  return Math.max(1, Math.round(upg.baseCost * Math.pow(upg.costMul, lvl)));
}

// --- РЕПЛИКИ МАСТЕРА ПОДЗЕМЕЛИЙ (DM) ---
export const DM_LINES = {
  fumble: [
    "Натуральная единица! Кость словно подмигнула монстру.",
    "Эпический промах! В таверне бы над этим смеялись неделю.",
    "Единица... Я даже записывать это не буду, просто кидай ещё.",
    "Кость легла единицей вверх. Хорошо, что здесь нет дружественного огня!"
  ],
  crit: [
    "НАТУРАЛЬНЫЙ КРИТ! Блестящий удар прямо в уязвимое место!",
    "Вот это бросок! Даже за ширмой почувствовал ударную волну.",
    "Чистый крит! Монстр явно не подписывался на такой приём.",
    "Идеальная грань! Запишем это в летопись кампании."
  ],
  combo: [
    "Красивая комбинация! Кости сами складываются в узор.",
    "Похоже, у тебя сегодня рука шулера — отличное комбо!",
    "Резонанс граней! Монстр пошатнулся от такого залпа."
  ],
  lightning: [
    "Сфера Маны переполнена — небесная молния бьёт прямо по арене!",
    "Гром среди подземелья! Отличный заряд Рунного круга."
  ],
  titanCrush: [
    "Тяжёлый металл решает! Звон столкновения сотряс весь стол.",
    "Ударная волна! Противник едва устоял на ногах."
  ],
  bossEnter: {
    5:  "Из пролома выползает Король Крыс в кривой медной короне! Одолей его за 6 бросков, иначе придётся отступить в погреб.",
    10: "Тяжёлые шаги эхом бьют по склепу: Костяной Рыцарь поднимает щит! 6 бросков до его сокрушительного удара.",
    15: "Горн вспыхивает добела — Кузнечный Колосс проснулся! Пробей его кованую броню за 6 бросков.",
    20: "Золотая гора приходит в движение. Алый Дракон расправляет крылья! У тебя 7 бросков до его огненного дыхания.",
    25: "Архимаг-Хранитель захлопывает фолиант: «Как ты вообще добрался сюда?» 7 бросков, чтобы разбить его барьер!",
    30: "Сам Архитектор Граней выходит из-за моей ширмы. Реальность трещит — покажи всё, чему научился!"
  },
  bossRetreat: [
    "Босс отбросил тебя назад! Всё золото цело — зайди в Кузницу или прокачай Таланты и жми «К Боссу», когда будешь готов.",
    "Тактическое отступление! Золото при тебе. Подкуй кости или возьми пару талантов и возвращайся за реваншем.",
    "Неплохая разведка боем! Пока зализываешь раны на прошлом этаже — потрать золото и ударь по боссу вдвое сильнее."
  ],
  bossWin: {
    5:  "Король Крыс повержен! За его троном зияет древний спуск в Забытые Катакомбы.",
    10: "Костяной Рыцарь рассыпается прахом! Путь вниз, к жару старой гномьей Кузни, открыт.",
    15: "Колосс рухнул! Осколки магии открыли «Новую Хронику» — теперь ты можешь перерождаться и ломать предел граней!",
    20: "Алый Дракон пал! Под горой его золота пульсирует портал в Перевёрнутую Башню.",
    25: "Архимаг повержен! Стены мира истончились... ты буквально видишь край моего стола Мастера.",
    30: "НЕВЕРОЯТНО! Архитектор Граней пал. Кампания пройдена, но за ширмой открыта Бесконечность!"
  },
  materialForge: {
    bronze:   "Бронза! Чувствуешь этот глухой тяжёлый стук? Такой костью можно расталкивать всё на столе.",
    ruby:     "Настоящий кровавый рубин! Теперь твои криты будут по-настоящему болезненными.",
    obsidian: "Обсидиан с золотыми жилами... Массивный камень, который крошит даже броню боссов.",
    aether:   "Звёздный Эфир! Эта кость вообще не признаёт границ и всегда заряжает Рунный круг."
  },
  hyperForge: {
    d36: "Стоп... ЧЕТЫРЁХМЕРНЫЙ ТЕССЕРАКТ?! У меня в правилах вообще нет таблицы для 4D-кубиков!",
    d64: "Пять измерений... Сингулярность прямо на моём сукне. Похоже, теперь здесь Мастер — ты."
  },
  chronicleStart: [
    "Новая Хроника началась! Хм... у меня стойкое дежавю — мы уже заходили в эту таверну, верно?",
    "Новый виток Хроники! Кости помнят прошлую мощь, а теперь в Кузнице открыты запретные грани."
  ]
};

export function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
