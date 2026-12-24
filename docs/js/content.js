export const MAX_DICE = 5;
export const MAX_SPECIAL_SKILLS = 3;
export const ROOMS_PER_ACT = 6;

export const DICE_TYPES = ["d4", "d6", "d8", "d10", "d12", "d20", "d36"];

export const DICE_META = {
  d4:  { label: "d4",  name: "Тетраэдр",   max: 4,  dim: 3, towerLvl: 1, desc: "Снайпер для низких слотов (1–4)." },
  d6:  { label: "d6",  name: "Гексаэдр",   max: 6,  dim: 3, towerLvl: 0, desc: "Надёжная основа любого билда." },
  d8:  { label: "d8",  name: "Октаэдр",    max: 8,  dim: 3, towerLvl: 1, desc: "Уверенно берёт пороги 6+ и 7+." },
  d10: { label: "d10", name: "Декаэдр",    max: 10, dim: 3, towerLvl: 2, desc: "Берёт 8+ и солидно бьёт по «Сумме»." },
  d12: { label: "d12", name: "Додекаэдр",  max: 12, dim: 3, towerLvl: 2, desc: "Пробивает пороги 9+ и 10+." },
  d20: { label: "d20", name: "Икосаэдр",   max: 20, dim: 3, towerLvl: 3, desc: "Сносит «Суммы» одним броском." },
  d36: { label: "4D",  name: "Тессеракт",  max: 36, dim: 4, towerLvl: 4, desc: "Пробитие II • При 19–36 закрывает ЛЮБОЙ слот (макс. 1 за забег)!" }
};

export const MATERIAL_KEYS = [
  "wood",
  "iron", "obsidian", "meteor",
  "amber", "ruby", "bloodstone",
  "quartz", "aether", "astral"
];

export const MATERIAL_META = {
  wood: {
    name: "Дуб", branch: "base", tier: 0, forgeLvl: 0,
    swatch: "#7c4e2a", ink: "#f6ebd0", inkStroke: "#140802", sparkColor: 0xf4c873,
    next: ["iron", "amber", "quartz"],
    tag: "База",
    desc: "Обычная кость. Можно перековать в одну из 3 веток."
  },
  // Тяжёлая ветка
  iron: {
    name: "Железо", branch: "heavy", tier: 1, forgeLvl: 1,
    swatch: "#8e99a6", ink: "#fff8e8", inkStroke: "#101419", sparkColor: 0xdbeafe,
    next: ["obsidian"],
    tag: "Пробитие I",
    desc: "Пробивает 1 слой Брони и закрывает слот одним ударом."
  },
  obsidian: {
    name: "Обсидиан", branch: "heavy", tier: 2, forgeLvl: 3,
    swatch: "#1c1c29", ink: "#ffd86e", inkStroke: "#040407", sparkColor: 0xffb845,
    next: ["meteor"],
    tag: "Пробитие I+",
    desc: "Пробивает 1 слой Брони + даёт +2 к «Сумме» и +1 к Щиту."
  },
  meteor: {
    name: "Метеорит", branch: "heavy", tier: 3, forgeLvl: 4,
    swatch: "#4b2c25", ink: "#ffbe76", inkStroke: "#0e0504", sparkColor: 0xff7028,
    next: [],
    tag: "Кратер",
    desc: "Пробитие II + при ударе снимает 1 слой Брони со ВСЕХ слотов врага!"
  },
  // Самоцветная ветка
  amber: {
    name: "Янтарь", branch: "gem", tier: 1, forgeLvl: 1,
    swatch: "#d98218", ink: "#fff8db", inkStroke: "#2b1302", sparkColor: 0xfde047,
    next: ["ruby"],
    tag: "Золото",
    desc: "Даёт +5 золота каждый раз, когда закрывает слот."
  },
  ruby: {
    name: "Рубин", branch: "gem", tier: 2, forgeLvl: 3,
    swatch: "#8c061d", ink: "#fff2c6", inkStroke: "#1c0105", sparkColor: 0xff284d,
    next: ["bloodstone"],
    tag: "Рикошет",
    desc: "При закрытии слота снимает 3 очка с «Суммы» или ломает 1 Броню соседа."
  },
  bloodstone: {
    name: "Гелиотроп", branch: "gem", tier: 3, forgeLvl: 4,
    swatch: "#194a3c", ink: "#ff6b6b", inkStroke: "#051410", sparkColor: 0xf43f5e,
    next: [],
    tag: "Вампир",
    desc: "Восстанавливает +2 ХП при сбитии слота атаки врага (1 раз за бой)."
  },
  // Арканная ветка
  quartz: {
    name: "Кварц", branch: "arcane", tier: 1, forgeLvl: 1,
    swatch: "#9ecae8", ink: "#ffffff", inkStroke: "#0c1d30", sparkColor: 0x7dd3fc,
    next: ["aether"],
    tag: "Магнит",
    desc: "В полёте тянется в Круг Силы (+1 доп. Фокус раз в ход при попадании)."
  },
  aether: {
    name: "Эфир", branch: "arcane", tier: 2, forgeLvl: 3,
    swatch: "#58d5ff", ink: "#ffffff", inkStroke: "#09182e", sparkColor: 0x7ce8ff,
    next: ["astral"],
    tag: "Призрак",
    desc: "Воздушная, всегда даёт +1 Фокус и игнорирует требования Чёт/Нечёт."
  },
  astral: {
    name: "Астрал", branch: "arcane", tier: 3, forgeLvl: 4,
    swatch: "#8b5cf6", ink: "#f5e6ff", inkStroke: "#14072b", sparkColor: 0xe879f9,
    next: [],
    tag: "Джокер",
    desc: "Всегда даёт Фокус и закрывает ЛЮБОЙ одиночный слот независимо от числа!"
  }
};

export const BRANCH_LABELS = {
  heavy:  { name: "Тяжёлый", color: "#fb923c" },
  gem:    { name: "Самоцвет", color: "#facc15" },
  arcane: { name: "Аркана",  color: "#38bdf8" }
};

// --- ЗАКРЕПЛЁННЫЕ БАЗОВЫЕ НАВЫКИ (+1 / -1) + 3 ОТДЕЛЬНЫХ СЛОТА СПЕЦНАВЫКОВ ---
export const BASE_SKILLS = {
  nudge_up:   { id: "nudge_up",   label: "+1", name: "Докрутка +1", cost: 1, color: "#fde047", desc: "Увеличивает выбранную грань на +1." },
  nudge_down: { id: "nudge_down", label: "−1", name: "Сдвиг −1",    cost: 1, color: "#93c5fd", desc: "Уменьшает выбранную грань на −1 (мин. 1)." }
};

export const SPECIAL_SKILLS = {
  flip:    { id: "flip",    label: "⇄ Перев.",  name: "Переворот",     cost: 1, color: "#c4b5fd", desc: "Переворачивает кость на противоположную грань (на d6: 1↔6)." },
  reroll:  { id: "reroll",  label: "🎲 Перебр.", name: "Переброс",      cost: 1, color: "#6ee7b7", desc: "Перебрасывает одну выбранную кость прямо на арене." },
  boost2:  { id: "boost2",  label: "⚒ +2",      name: "Удар Молота",   cost: 1, color: "#fb923c", desc: "Поднимает выбранную грань сразу на +2." },
  temper:  { id: "temper",  label: "🛡 Пробой",  name: "Закалка",       cost: 1, color: "#f59e0b", desc: "Даёт выбранной кости Пробитие II (ломает 2 Брони) на этот ход!" },
  split:   { id: "split",   label: "✂ Раскол",  name: "Раскол Грани",  cost: 2, color: "#f472b6", desc: "Делит грань (≥4) на ДВЕ кости с бонусом +1 и Пробитием I (6 → 4 и 4)!" },
  ace:     { id: "ace",     label: "♠ Туз",     name: "Карманный Туз", cost: 2, color: "#facc15", desc: "Выставляет выбранную кость на МАКСИМУМ и даёт Пробитие II!" },
  surge:   { id: "surge",   label: "⚡ +3",      name: "Форсаж",        cost: 2, color: "#fde047", desc: "Поднимает грань на +3 (может пробить порог выше максимума на +1)!" },
  clone:   { id: "clone",   label: "◈ Копия",   name: "Отражение",     cost: 3, color: "#38bdf8", desc: "Создаёт временную копию выбранной кости на этот ход!" }
};

export const ALL_SKILLS = { ...BASE_SKILLS, ...SPECIAL_SKILLS };

// --- 5 ИГРОВЫХ КЛАССОВ (4 В ГИЛЬДИИ + 5-Й ПРЕСТИЖНЫЙ АРКАНИСТ ЗА 1-Ю ПОБЕДУ!) ---
export const CLASSES = [
  {
    id: "wanderer",
    name: "Путник",
    guildLvl: 0,
    needVictory: false,
    hpBonus: 1,
    focusBonus: 0,
    shieldBonus: 0,
    freeFlipPassive: false,
    accent: "#e2b258",
    desc: "Сбалансированный универсал: 3 дубовых d6 + «Переворот», «Переброс» и «Удар +2».",
    dice: [
      { type: "d6", material: "wood" },
      { type: "d6", material: "wood" },
      { type: "d6", material: "wood" }
    ],
    specials: ["flip", "reroll", "boost2"]
  },
  {
    id: "smith",
    name: "Кузнец",
    guildLvl: 1,
    needVictory: false,
    hpBonus: 0,
    focusBonus: 0,
    shieldBonus: 0,
    freeFlipPassive: false,
    accent: "#fb923c",
    desc: "Стартует с Железом + «Закалка» (Пробитие II). Специалист по тяжёлой броне.",
    dice: [
      { type: "d6", material: "iron" },
      { type: "d6", material: "wood" },
      { type: "d6", material: "wood" }
    ],
    specials: ["flip", "temper", "reroll"]
  },
  {
    id: "rogue",
    name: "Шулер",
    guildLvl: 2,
    needVictory: false,
    hpBonus: 1,
    focusBonus: 1,
    shieldBonus: 0,
    freeFlipPassive: true,
    accent: "#facc15",
    desc: "Янтарь + бесплатный 1-й Переворот в ходу, «Карманный Туз» и «Раскол Грани».",
    dice: [
      { type: "d6", material: "amber" },
      { type: "d6", material: "wood" },
      { type: "d6", material: "wood" }
    ],
    specials: ["flip", "ace", "split"]
  },
  {
    id: "warden",
    name: "Страж",
    guildLvl: 3,
    needVictory: false,
    hpBonus: 2,
    focusBonus: 0,
    shieldBonus: 1,
    freeFlipPassive: false,
    accent: "#60a5fa",
    desc: "Железо + Кварц со старта, +2 ХП и +1 к силе Щита. Надёжный ветеран перед эндгеймом.",
    dice: [
      { type: "d6", material: "iron" },
      { type: "d6", material: "quartz" },
      { type: "d6", material: "wood" }
    ],
    specials: ["flip", "boost2", "temper"]
  },
  {
    id: "arcanist",
    name: "Арканист",
    guildLvl: 0,
    needVictory: true,
    hpBonus: 0,
    focusBonus: 1,
    shieldBonus: 0,
    freeFlipPassive: false,
    accent: "#c084fc",
    desc: "Престижный класс за 1-ю победу! Кварц + «Отражение» (клон лучшей кости) для штурма Печатей.",
    dice: [
      { type: "d6", material: "quartz" },
      { type: "d6", material: "wood" },
      { type: "d6", material: "wood" }
    ],
    specials: ["flip", "clone", "reroll"]
  }
];

export const CLASS_BY_ID = Object.fromEntries(CLASSES.map((c) => [c.id, c]));

// --- 16 РОГАЛИК-РЕЛИКВИЙ ---
export const RELICS = [
  { id: "lucky_one",    name: "Медальон Единицы",  color: "#fca5a5", desc: "Первая выпавшая «1» в ходу даёт +2 Фокуса." },
  { id: "free_flip",    name: "Монета Шулера",     color: "#c4b5fd", desc: "Первый «Переворот» в каждом ходу бесплатен (0✦)." },
  { id: "iron_buckler", name: "Башенный Щит",      color: "#93c5fd", desc: "Вложение кости в Щит даёт дополнительно +2 к защите." },
  { id: "vamp_fang",    name: "Клык Охотника",     color: "#fb7185", desc: "Победа в бою восстанавливает +2 ХП." },
  { id: "focus_lens",   name: "Линза Круга",       color: "#38bdf8", desc: "Круг Силы расширяется на +20% и даёт +1 Фокус на 1-й ход боя." },
  { id: "gold_tooth",   name: "Золотой Зуб",       color: "#facc15", desc: "+40% золота с каждого боя и сундука." },
  { id: "heavy_gloves", name: "Перчатки Титана",   color: "#fb923c", desc: "Любая грань 6+ получает Пробитие I против Брони." },
  { id: "echo_spark",   name: "Искра Эха",         color: "#a78bfa", desc: "Сбитие слота атаки врага даёт +1 Фокус (раз в ход)." },
  { id: "six_fury",     name: "Печать Шестёрки",   color: "#fde047", desc: "Когда вкладываешь грань 6+, слот «Сумма» теряет ещё 2 очка." },
  { id: "stone_bag",    name: "Кирка Старателя",   color: "#cbd5e1", desc: "+2 Камня Руин после каждого пройденного боя." },
  { id: "shard_eye",    name: "Око Осколков",      color: "#e879f9", desc: "+2 Осколка Грани с каждой Элиты и Босса." },
  { id: "calm_mind",    name: "Хладнокровие",      color: "#6ee7b7", desc: "До 2 непотраченных единиц Фокуса переносятся на следующий ход." },
  { id: "thorns",       name: "Шипастая Броня",    color: "#f87171", desc: "Когда враг бьёт по тебе, его слот «Сумма» теряет 4 очка." },
  { id: "twin_dice",    name: "Зеркало Пар",       color: "#67e8f9", desc: "Если на столе выпала пара одинаковых граней — сразу +1 Фокус." },
  { id: "whetstone",    name: "Точильный Камень",  color: "#fdba74", desc: "В начале каждого боя сбивает 1 слой Брони со случайного слота врага." },
  { id: "second_wind",  name: "Второе Дыхание",    color: "#86efac", desc: "Если после боя осталось ≤4 ХП — восстанавливаешь +3 ХП." }
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// --- СЛОЙ 1 МЕТАПРОГРЕССИИ: 5 СТРОЕНИЙ ЗАСТАВЫ × 4 УРОВНЯ (1 372 🪨, 581 ✦) ---
export const BUILDINGS = [
  {
    id: "tavern",
    name: "Таверна «Последняя Грань»",
    icon: "🍺",
    accent: "#f59e0b",
    maxLvl: 4,
    costs: [
      { stone: 12,  shards: 0 },
      { stone: 32,  shards: 8 },
      { stone: 68,  shards: 24 },
      { stone: 120, shards: 48 }
    ],
    tierDescs: [
      "Починить крышу: +2 Макс. ХП и +1 к лечению у костра.",
      "Фахверковый зал: +2 Макс. ХП и +25 стартового золота в забег.",
      "Золотая вывеска: +2 Макс. ХП и +2 Щита на 1-й ход каждого боя.",
      "Зал Героев: +2 Макс. ХП (макс. 20+) и +55 стартового золота."
    ],
    dmBuild: [
      "Крыша больше не течёт! Ну, почти. Зато теперь хоть выспишься перед спуском.",
      "Второй этаж и тёплый очаг — пахнет жарким, а не сырыми крысами.",
      "Золотая вывеска поскрипывает на ветру! На первый ход каждого боя заходишь с твёрдым щитом.",
      "Настоящий Зал Героев! За таким столом и мне не стыдно раскладывать ширму."
    ]
  },
  {
    id: "forge",
    name: "Кузница Мастера",
    icon: "⚒",
    accent: "#fb923c",
    maxLvl: 4,
    costs: [
      { stone: 14,  shards: 2 },
      { stone: 38,  shards: 12 },
      { stone: 80,  shards: 30 },
      { stone: 140, shards: 60 }
    ],
    tierDescs: [
      "Разжечь горн: в забегах открывается 1-й тир перековки (Железо, Янтарь, Кварц).",
      "Личная наковальня: 1 стартовая дубовая кость сразу приходит железной!",
      "Древние тигли: открывается 2-й тир материалов (Обсидиан, Рубин, Эфир).",
      "Горн Богов: открывается 3-й тир (Метеорит, Гелиотроп, Астрал) + скидка 20% в Кузне."
    ],
    dmBuild: [
      "Кузница ожила! Железо, Янтарь и Кварц теперь в деле.",
      "Одна кость сразу с закалкой со старта — не ломает баланс, но даёт уверенность.",
      "Обсидиан, Рубин и Эфир открыты! Крепкое усиление перед глубокими актами.",
      "Горн Богов полыхает! Метеорит, Гелиотроп и Астрал — боссы уже пишут жалобы."
    ]
  },
  {
    id: "shrine",
    name: "Святилище Фокуса",
    icon: "✦",
    accent: "#38bdf8",
    maxLvl: 4,
    costs: [
      { stone: 12,  shards: 3 },
      { stone: 36,  shards: 14 },
      { stone: 76,  shards: 32 },
      { stone: 135, shards: 64 }
    ],
    tierDescs: [
      "Поднять обелиск: Круг Силы на арене становится шире на +15%.",
      "Рунный алтарь: +1 базовый Фокус каждый ход (итого 2).",
      "Поток граней: кап Фокуса растёт до 7 и первый навык за 1✦ на Боссе бесплатен.",
      "Око Концентрации: начинаешь каждый бой с +1 доп. Фокусом на 1-й ход."
    ],
    dmBuild: [
      "Обелиск загудел, Круг Силы стал шире. Целься точнее!",
      "Два базовых Фокуса каждый ход — теперь плохой бросок почти всегда можно спасти головой.",
      "Кап Фокуса 7 и бесплатный трюк на Боссе. Грамотное вложение.",
      "Святилище сияет во всю мощь! Первый ход каждого боя теперь за тобой."
    ]
  },
  {
    id: "guild",
    name: "Ротонда Испытаний",
    icon: "⚔",
    accent: "#facc15",
    maxLvl: 4,
    costs: [
      { stone: 15,  shards: 4 },
      { stone: 42,  shards: 16 },
      { stone: 88,  shards: 40 },
      { stone: 150, shards: 76 }
    ],
    tierDescs: [
      "Повесить стяг: открывает класс «Кузнец» и 1 реролл наград за забег.",
      "Доска контрактов: открывает класс «Шулер» и +20% Камня Руин с комнат.",
      "Зал Ветеранов: открывает класс «Страж» и 1 стартовую реликвию в забеге.",
      "Зал Печатей: открывает Печати Испытаний (досрочно) и даёт +20% Осколков Грани."
    ],
    dmBuild: [
      "Кузнец подсел к костру — любишь крушить броню, попробуй его в деле.",
      "Шулер заглянул в Заставу! С ним единицы и шестёрки танцуют под твою дудку.",
      "Страж занял пост у ворот, да ещё и реликвия со старта. Солидный отряд!",
      "Зал Печатей открыт! Готов испытать себя на настоящем хардкоре?"
    ]
  },
  {
    id: "tower",
    name: "Сторожевая Башня",
    icon: "🗼",
    accent: "#c084fc",
    maxLvl: 4,
    costs: [
      { stone: 16,  shards: 4 },
      { stone: 44,  shards: 18 },
      { stone: 94,  shards: 44 },
      { stone: 160, shards: 82 }
    ],
    tierDescs: [
      "Фундамент башни: в забегах начинают попадаться кости d4 и d8!",
      "Каменный ярус: открываются d10 и d12 + на развилках видна 3-я дверь.",
      "Готический шпиль: в забегах открывается могучий d20!",
      "Маяк За Гранью: в наградах может явиться запретный 4D Тессеракт!"
    ],
    dmBuild: [
      "Башня растёт! В подземельях теперь можно добыть d4 и d8 — без них в поздних актах туго.",
      "d10 и d12 разблокированы, а с высоты видны тайные тропы на развилках!",
      "d20 в деле! Классика настолок — теперь «Суммы» на 30+ будут трещать по швам.",
      "Маяк пробил облака... В наградах теперь мелькает четырёхмерный Тессеракт."
    ]
  }
];

export const BUILDING_BY_ID = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));

// --- СЛОЙ 2 МЕТАПРОГРЕССИИ: АЛТАРЬ ГРАНЕЙ (6 ПАРНЫХ ПЕРЕКЛЮЧАТЕЛЕЙ A / B КАК ЗЕРКАЛО НОЧИ В HADES!) ---
export const ALTAR_PAIRS = [
  {
    id: "sustain",
    name: "Стойкость",
    unlockCost: 8,
    a: { name: "Крепкий старт", desc: "+2 к Щиту в 1-й ход боя (складывается с Таверной)." },
    b: { name: "Живая кровь",   desc: "Восстанавливаешь +1 ХП после каждой победы в бою." }
  },
  {
    id: "trick",
    name: "Ловкость рук",
    unlockCost: 14,
    a: { name: "Дар Прозрения", desc: "+1 к капу Фокуса (позволяет копить на дорогие приёмы)." },
    b: { name: "Вольный жест",  desc: "Первый «Переброс» в каждом бою бесплатен (0✦)." }
  },
  {
    id: "circle",
    name: "Резонанс",
    unlockCost: 20,
    a: { name: "Широкий Круг",  desc: "Круг Силы на арене расширяется ещё на +15%." },
    b: { name: "Урок провала",  desc: "Первая выпавшая «1» в ходу даёт +1 Фокус." }
  },
  {
    id: "greed",
    name: "Промысел",
    unlockCost: 26,
    a: { name: "Выбор судьбы",  desc: "+1 бесплатный реролл наград на каждый забег." },
    b: { name: "Тяжёлый кошель",desc: "+30% золота со всех боёв и сундуков в забеге." }
  },
  {
    id: "steel",
    name: "Закалка",
    unlockCost: 34,
    a: { name: "Острая шестёрка",desc: "Любая грань 6+ получает Пробитие I против Брони." },
    b: { name: "Тяжёлая защита", desc: "Вложение кости в Щит даёт дополнительно +1 к блоку." }
  },
  {
    id: "fates",
    name: "Наследие",
    unlockCost: 44,
    a: { name: "Охота на Элит", desc: "+25% к добыче Камня и Осколков с Элит и Боссов." },
    b: { name: "Благословение", desc: "У костра можно выбрать сразу ДВА действия (например, лечение + ковка)!" }
  }
];

// --- 4 ПЕЧАТИ ИСПЫТАНИЙ (HADES HEAT) ---
export const SEALS = [
  {
    id: "seal_dmg",
    name: "Печать Ярости",
    icon: "🔥",
    bonusPct: 25,
    desc: "Враги бьют на +35% больнее; на Элитах и Боссах открытая атака пробивает минимум 2 урона сквозь Щит."
  },
  {
    id: "seal_armor",
    name: "Печать Панциря",
    icon: "🛡",
    bonusPct: 30,
    desc: "Элиты, Боссы и мобы Акта IV+ получают +1 слой Брони на 2 слота и +Акт×2 к слотам «Сумма»."
  },
  {
    id: "seal_cold",
    name: "Печать Стужи",
    icon: "❄",
    bonusPct: 35,
    desc: "Костры лечат на 50% меньше, кап Фокуса −1, а Ярость врагов растёт со 2-го хода (+2/ход)."
  },
  {
    id: "seal_master",
    name: "Печать Мастера",
    icon: "👁",
    bonusPct: 45,
    desc: "Боссы с Акта III получают доп. атаку с Бронёй (Элиты с Акта IV — без), а неиспользованные «1» на Элитах/Боссах ранят тебя!"
  }
];

// --- 30 РАЗНООБРАЗНЫХ ДОСТИЖЕНИЙ (ЧИСТЫЕ ТРОФЕИ БЕЗ НАГРАД В ЭКОНОМИКУ) ---
export const ACHIEVEMENTS = [
  // I. Боевое мастерство (7)
  { id: "blitz",        cat: "Бой",     icon: "⚡", name: "Блицкриг",            desc: "Победить любого противника за 1 ход." },
  { id: "untouchable",  cat: "Бой",     icon: "🛡", name: "Неприкасаемый",       desc: "Одолеть Босса любого акта, не получив ни 1 урона." },
  { id: "on_a_thread",  cat: "Бой",     icon: "❤",  name: "На волоске",          desc: "Выиграть бой, имея ровно 1 ХП." },
  { id: "rags_riches",  cat: "Бой",     icon: "⇄",  name: "Из грязи в князи",    desc: "Перевернуть «1» в максимум и закрыть ей слот атаки врага." },
  { id: "iron_wall",    cat: "Бой",     icon: "🏰", name: "Глухая оборона",      desc: "Заблокировать Щитом атаку силой 5+ за один ход." },
  { id: "precision",    cat: "Бой",     icon: "🎯", name: "Точный расчёт",       desc: "Потратить все кости и весь Фокус и добить врага последним кубом." },
  { id: "clean_split",  cat: "Бой",     icon: "✂",  name: "Ювелирный раскол",    desc: "Расколоть кость и обеими половинками закрыть 2 разных слота за ход." },

  // II. Кубики, материалы и билды (7)
  { id: "full_pouch",   cat: "Билд",    icon: "🎒", name: "Полный мешочек",      desc: "Собрать максимальный пул из 5 костей в одном забеге." },
  { id: "alchemist",    cat: "Билд",    icon: "⚗",  name: "Алхимик",             desc: "Иметь в мешочке одновременно кости всех трёх веток материалов." },
  { id: "anvil_crush",  cat: "Билд",    icon: "⚒",  name: "Молот по наковальне", desc: "Одним ударом пробить слот с двойной Бронёй (🛡🛡)." },
  { id: "collector",    cat: "Билд",    icon: "💎", name: "Коллекционер",        desc: "Собрать 6 и более реликвий за один забег." },
  { id: "master_forge", cat: "Билд",    icon: "🔥", name: "Высшая ковка",        desc: "Выковать кость 3-го тира (Метеорит, Гелиотроп или Астрал)." },
  { id: "d6_purist",    cat: "Билд",    icon: "🎲", name: "Пурист d6",           desc: "Пройти все 6 Актов, ни разу не взяв многогранник выше d6." },
  { id: "beyond_geo",   cat: "Билд",    icon: "💠", name: "За гранью геометрии", desc: "Добыть и применить в бою 4D Тессеракт." },

  // III. Застава и экономика (5)
  { id: "first_stone",  cat: "База",    icon: "🪨", name: "Первый камень",       desc: "Построить или улучшить первое здание в Заставе." },
  { id: "master_build", cat: "База",    icon: "🏛", name: "Мастер-строитель",    desc: "Довести любое здание Заставы до 4-го уровня." },
  { id: "citadel",      cat: "База",    icon: "👑", name: "Цитадель «Последняя Грань»", desc: "Полностью отстроить все 5 зданий Заставы до 4-го уровня." },
  { id: "full_squad",   cat: "База",    icon: "⚔",  name: "Полный отряд",        desc: "Разблокировать все 5 игровых классов." },
  { id: "scrooge",      cat: "База",    icon: "🪙", name: "Скрудж подземелий",   desc: "Накопить 150+ золота в кармане одновременно." },

  // IV. Кампания, классы и Печати (6)
  { id: "first_win",    cat: "Кампания",icon: "🏆", name: "Первый триумф",       desc: "Пройти все 6 Актов кампании в первый раз." },
  { id: "five_paths",   cat: "Кампания",icon: "🌟", name: "Пять путей",          desc: "Завершить кампанию каждым из 5 классов." },
  { id: "seal_one",     cat: "Кампания",icon: "🕯", name: "Проверка огнём",      desc: "Пройти кампанию минимум с 1 активной Печатью." },
  { id: "seal_two",     cat: "Кампания",icon: "⛓", name: "Двойная клятва",      desc: "Пройти кампанию минимум с 2 активными Печатями." },
  { id: "dm_nightmare", cat: "Кампания",icon: "💀", name: "Кошмар Мастера",      desc: "Пройти все 6 Актов со всеми 4 активными Печатями одновременно!" },
  { id: "spartan",      cat: "Кампания",icon: "🩸", name: "Спартанец",           desc: "Выиграть забег, ни разу не полечившись у костра." },

  // V. Курьёзы и Мастер (5)
  { id: "cursed_table", cat: "Курьёз",  icon: "🤡", name: "Проклятие стола",     desc: "Выбросить одновременно 3 или больше натуральные «1» за один бросок." },
  { id: "perfect_storm",cat: "Курьёз",  icon: "✦",  name: "Идеальный шторм",     desc: "Загнать за один бросок ВСЕ кости пула (≥3) внутрь Круга Силы." },
  { id: "yin_yang",     cat: "Курьёз",  icon: "☯",  name: "Инь и Ян",            desc: "Выбросить в одном броске «1» и максимум и выиграть этот бой." },
  { id: "gambler",      cat: "Курьёз",  icon: "🃏", name: "Азартная душа",       desc: "В одном забеге 3 раза выбрать рискованный исход в событиях Мастера." },
  { id: "break_screen", cat: "Скрытое", icon: "👁", name: "Взлом ширмы",         desc: "Одолеть 2-ю фазу Финального Босса с первого раза, не потеряв ХП во 2-й фазе!", secret: true }
];

export const ACH_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

// --- 6 СВЯЗНЫХ АКТОВ КАМПАНИИ (6 × 6 = 36 КОМНАТ!) ---
export const ACTS = [
  {
    id: 1, num: "Акт I", name: "Осаждённые Погреба", accent: "#e2b258",
    bgHex: 0x110c09, gravity: -40, lightKey: 0xffe0b2, lightTorch: 0xff8a2b, lightRim: 0x6b88cc,
    intro: [
      { mood: "narrative", text: "Садись поближе к огню. Под Заставой прорвало старые погреба — начинаем с трёх дубовых d6." },
      { mood: "mock", text: "Запомни два правила: красные атаки врага обновляются КАЖДЫЙ ход, а в Щит влезает только 1 кость. Думай головой!" }
    ]
  },
  {
    id: 2, num: "Акт II", name: "Забытые Катакомбы", accent: "#67c7e8",
    bgHex: 0x070c12, gravity: -40, lightKey: 0xcfe8f7, lightTorch: 0x38bdf8, lightRim: 0x7b88d8,
    intro: [
      { mood: "narrative", text: "За норой Короля Крыс открылся спуск в старые катакомбы. Тут у тварей появляется Броня и двойные атаки." }
    ]
  },
  {
    id: 3, num: "Акт III", name: "Гнилые Топи", accent: "#6ee7b7",
    bgHex: 0x06120c, gravity: -39, lightKey: 0xd8f7e4, lightTorch: 0x34d399, lightRim: 0x4ade80,
    intro: [
      { mood: "narrative", text: "Подземная река выносит тебя в затопленные Гнилые Топи. Туман густой, а местные твари бьют без передышки." }
    ]
  },
  {
    id: 4, num: "Акт IV", name: "Пылающая Кузня Глубин", accent: "#f08538",
    bgHex: 0x140805, gravity: -42, lightKey: 0xffcba0, lightTorch: 0xff5214, lightRim: 0xf59e42,
    intro: [
      { mood: "narrative", text: "За плотиной Топей — жар гномьей Кузни Глубин. Здесь пригодятся двойное пробитие и крупные грани d8–d12." }
    ]
  },
  {
    id: 5, num: "Акт V", name: "Замёрзший Собор", accent: "#93c5fd",
    bgHex: 0x070b18, gravity: -37, lightKey: 0xe4f0ff, lightTorch: 0x60a5fa, lightRim: 0xa78bfa,
    intro: [
      { mood: "awe", text: "За лавовыми вратами внезапно звенит лёд. Замёрзший Собор... сюда добираются единицы, а впереди уже виднеется край мира." }
    ]
  },
  {
    id: 6, num: "Акт VI", name: "За Ширмой Мастера", accent: "#df6cf5",
    bgHex: 0x070412, gravity: -32, lightKey: 0xf2e4ff, lightTorch: 0xd946ef, lightRim: 0x22d3ee,
    intro: [
      { mood: "awe", text: "Стой... Ты реально пробил витраж Собора и вылез ЗА мою ширму Мастера?!" },
      { mood: "boss", text: "Ладно, декорации кончились. Ты видишь мои черновики и остывший чай. Финальный акт играем всерьёз." }
    ]
  }
];

export function getActMeta(actId) {
  return ACTS[Math.min(ACTS.length - 1, Math.max(0, actId - 1))];
}

// --- 29 УНИКАЛЬНЫХ ПРОТИВНИКОВ (ОТКАЛИБРОВАНО СИМУЛЯЦИЕЙ + 2-ФАЗНЫЙ ФИНАЛЬНЫЙ БОСС!) ---
export const ENEMIES = {
  1: {
    mobs: [
      {
        key: "rat", name: "Погребная крыса", color: "#c29b70",
        slots:   [{ kind: "min", v: 3, armor: 0 }, { kind: "even", v: 0, armor: 0 }, { kind: "sum", v: 6, armor: 0 }],
        attacks: [{ kind: "min", v: 4, dmg: 3, armor: 0 }]
      },
      {
        key: "slime", name: "Винный слизень", color: "#4ade80",
        slots:   [{ kind: "odd", v: 0, armor: 0 }, { kind: "max", v: 3, armor: 0 }, { kind: "sum", v: 7, armor: 0 }],
        attacks: [{ kind: "even", v: 0, dmg: 3, armor: 0 }]
      },
      {
        key: "goblin", name: "Гоблин-налётчик", color: "#84cc16",
        slots:   [{ kind: "min", v: 4, armor: 0 }, { kind: "range", lo: 2, hi: 4, armor: 0 }, { kind: "sum", v: 6, armor: 0 }],
        attacks: [{ kind: "min", v: 4, dmg: 3, armor: 0 }]
      }
    ],
    elites: [
      {
        key: "mimic", name: "Бочка-мимик", color: "#f59e0b", isElite: true,
        slots:   [{ kind: "min", v: 5, armor: 0 }, { kind: "min", v: 4, armor: 1 }, { kind: "sum", v: 9, armor: 0 }],
        attacks: [{ kind: "min", v: 5, dmg: 4, armor: 0 }, { kind: "odd", v: 0, dmg: 2, armor: 0 }]
      }
    ],
    boss: {
      key: "boss_rat", name: "Король Крыс", color: "#fbbf24", isBoss: true,
      trait: "Двойной наскок • Копит Ярость после 2-го хода",
      slots:   [{ kind: "min", v: 5, armor: 1 }, { kind: "even", v: 0, armor: 0 }, { kind: "max", v: 3, armor: 0 }, { kind: "sum", v: 11, armor: 0 }],
      attacks: [{ kind: "min", v: 5, dmg: 5, armor: 1 }, { kind: "even", v: 0, dmg: 3, armor: 0 }]
    }
  },
  2: {
    mobs: [
      {
        key: "skeleton", name: "Скелет-страж", color: "#cbd5e1",
        slots:   [{ kind: "min", v: 5, armor: 1 }, { kind: "odd", v: 0, armor: 0 }, { kind: "sum", v: 10, armor: 0 }],
        attacks: [{ kind: "min", v: 5, dmg: 4, armor: 0 }, { kind: "max", v: 3, dmg: 2, armor: 0 }]
      },
      {
        key: "spider", name: "Склеповый паук", color: "#818cf8",
        slots:   [{ kind: "range", lo: 2, hi: 4, armor: 0 }, { kind: "min", v: 5, armor: 1 }, { kind: "sum", v: 10, armor: 0 }],
        attacks: [{ kind: "min", v: 5, dmg: 4, armor: 0 }, { kind: "odd", v: 0, dmg: 2, armor: 0 }]
      },
      {
        key: "ghoul", name: "Упырь катакомб", color: "#38bdf8",
        slots:   [{ kind: "min", v: 4, armor: 1 }, { kind: "max", v: 3, armor: 0 }, { kind: "sum", v: 11, armor: 0 }],
        attacks: [{ kind: "even", v: 0, dmg: 4, armor: 0 }, { kind: "max", v: 3, dmg: 2, armor: 0 }]
      }
    ],
    elites: [
      {
        key: "necro", name: "Тёмный некромант", color: "#a78bfa", isElite: true,
        slots:   [{ kind: "min", v: 6, armor: 1 }, { kind: "min", v: 5, armor: 1 }, { kind: "even", v: 0, armor: 0 }, { kind: "sum", v: 13, armor: 0 }],
        attacks: [{ kind: "min", v: 5, dmg: 5, armor: 1 }, { kind: "odd", v: 0, dmg: 3, armor: 0 }]
      }
    ],
    boss: {
      key: "boss_knight", name: "Костяной Рыцарь", color: "#38bdf8", isBoss: true,
      trait: "Каждый ход поднимает +1 Броню на свой открытый слот",
      slots:   [{ kind: "min", v: 6, armor: 1 }, { kind: "range", lo: 2, hi: 4, armor: 1 }, { kind: "odd", v: 0, armor: 0 }, { kind: "sum", v: 16, armor: 0 }],
      attacks: [{ kind: "min", v: 6, dmg: 6, armor: 1 }, { kind: "even", v: 0, dmg: 4, armor: 0 }]
    }
  },
  3: {
    mobs: [
      {
        key: "bog_dead", name: "Болотный мертвец", color: "#4ade80",
        slots:   [{ kind: "min", v: 5, armor: 1 }, { kind: "range", lo: 3, hi: 5, armor: 1 }, { kind: "even", v: 0, armor: 1 }, { kind: "sum", v: 14, armor: 0 }],
        attacks: [{ kind: "min", v: 5, dmg: 6, armor: 1 }, { kind: "odd", v: 0, dmg: 4, armor: 0 }]
      },
      {
        key: "leech", name: "Пиявка-кровосос", color: "#fb7185",
        slots:   [{ kind: "max", v: 3, armor: 1 }, { kind: "min", v: 5, armor: 1 }, { kind: "even", v: 0, armor: 1 }, { kind: "sum", v: 13, armor: 0 }],
        attacks: [{ kind: "even", v: 0, dmg: 6, armor: 1 }, { kind: "max", v: 3, dmg: 4, armor: 0 }]
      },
      {
        key: "swamp_troll", name: "Топкий тролль", color: "#34d399",
        slots:   [{ kind: "min", v: 6, armor: 1 }, { kind: "min", v: 4, armor: 1 }, { kind: "even", v: 0, armor: 1 }, { kind: "sum", v: 15, armor: 0 }],
        attacks: [{ kind: "min", v: 5, dmg: 6, armor: 1 }, { kind: "odd", v: 0, dmg: 4, armor: 0 }]
      }
    ],
    elites: [
      {
        key: "bog_witch", name: "Ведьма Трясины", color: "#a3e635", isElite: true,
        slots:   [{ kind: "min", v: 6, armor: 1 }, { kind: "min", v: 5, armor: 1 }, { kind: "max", v: 3, armor: 0 }, { kind: "sum", v: 17, armor: 0 }],
        attacks: [{ kind: "min", v: 6, dmg: 7, armor: 1 }, { kind: "even", v: 0, dmg: 5, armor: 1 }]
      }
    ],
    boss: {
      key: "boss_swamp", name: "Владыка Болот", color: "#10b981", isBoss: true,
      trait: "Регенерация тины: +3 к «Сумме» в конце хода",
      slots:   [{ kind: "min", v: 6, armor: 2 }, { kind: "min", v: 5, armor: 1 }, { kind: "even", v: 0, armor: 1 }, { kind: "min", v: 6, armor: 1 }, { kind: "sum", v: 21, armor: 0 }],
      attacks: [{ kind: "min", v: 6, dmg: 8, armor: 1 }, { kind: "range", lo: 3, hi: 5, dmg: 6, armor: 1 }]
    }
  },
  4: {
    mobs: [
      {
        key: "orc", name: "Орк-рудокоп", color: "#fb923c",
        slots:   [{ kind: "min", v: 6, armor: 1 }, { kind: "odd", v: 0, armor: 1 }, { kind: "min", v: 5, armor: 1 }, { kind: "sum", v: 17, armor: 0 }],
        attacks: [{ kind: "min", v: 6, dmg: 7, armor: 1 }, { kind: "even", v: 0, dmg: 5, armor: 0 }]
      },
      {
        key: "armor", name: "Живые латы", color: "#f59e0b",
        slots:   [{ kind: "min", v: 6, armor: 2 }, { kind: "max", v: 3, armor: 1 }, { kind: "min", v: 5, armor: 1 }, { kind: "sum", v: 17, armor: 0 }],
        attacks: [{ kind: "min", v: 6, dmg: 7, armor: 1 }, { kind: "odd", v: 0, dmg: 5, armor: 0 }]
      },
      {
        key: "golem", name: "Рунный голем", color: "#ef4444",
        slots:   [{ kind: "min", v: 7, armor: 1 }, { kind: "even", v: 0, armor: 1 }, { kind: "min", v: 5, armor: 1 }, { kind: "sum", v: 19, armor: 0 }],
        attacks: [{ kind: "min", v: 6, dmg: 7, armor: 1 }, { kind: "even", v: 0, dmg: 5, armor: 1 }]
      }
    ],
    elites: [
      {
        key: "wyvern", name: "Пепельный виверн", color: "#ef4444", isElite: true,
        slots:   [{ kind: "min", v: 7, armor: 2 }, { kind: "min", v: 5, armor: 1 }, { kind: "max", v: 3, armor: 0 }, { kind: "even", v: 0, armor: 1 }, { kind: "sum", v: 22, armor: 0 }],
        attacks: [{ kind: "min", v: 7, dmg: 8, armor: 1 }, { kind: "odd", v: 0, dmg: 6, armor: 1 }, { kind: "even", v: 0, dmg: 4, armor: 0 }]
      }
    ],
    boss: {
      key: "boss_dragon", name: "Алый Дракон", color: "#ef4444", isBoss: true,
      trait: "Жар: сжигает 1 перенесённый Фокус и бьёт в 3 захода!",
      slots:   [{ kind: "min", v: 7, armor: 2 }, { kind: "min", v: 6, armor: 1 }, { kind: "range", lo: 3, hi: 5, armor: 1 }, { kind: "odd", v: 0, armor: 1 }, { kind: "min", v: 6, armor: 1 }, { kind: "sum", v: 26, armor: 0 }],
      attacks: [{ kind: "min", v: 7, dmg: 9, armor: 2 }, { kind: "min", v: 5, dmg: 6, armor: 1 }, { kind: "odd", v: 0, dmg: 4, armor: 0 }]
    }
  },
  5: {
    mobs: [
      {
        key: "frost_templar", name: "Ледяной храмовник", color: "#60a5fa",
        slots:   [{ kind: "min", v: 7, armor: 2 }, { kind: "even", v: 0, armor: 1 }, { kind: "min", v: 6, armor: 1 }, { kind: "sum", v: 20, armor: 0 }],
        attacks: [{ kind: "min", v: 7, dmg: 9, armor: 1 }, { kind: "odd", v: 0, dmg: 6, armor: 1 }]
      },
      {
        key: "crystal_harpy", name: "Хрустальная гарпия", color: "#67e8f9",
        slots:   [{ kind: "min", v: 7, armor: 1 }, { kind: "max", v: 3, armor: 1 }, { kind: "odd", v: 0, armor: 1 }, { kind: "min", v: 6, armor: 1 }, { kind: "sum", v: 20, armor: 0 }],
        attacks: [{ kind: "min", v: 7, dmg: 9, armor: 1 }, { kind: "even", v: 0, dmg: 6, armor: 1 }]
      },
      {
        key: "mirror_acolyte", name: "Зеркальный послушник", color: "#a78bfa",
        slots:   [{ kind: "min", v: 6, armor: 2 }, { kind: "range", lo: 3, hi: 5, armor: 1 }, { kind: "min", v: 6, armor: 1 }, { kind: "sum", v: 21, armor: 0 }],
        attacks: [{ kind: "min", v: 7, dmg: 9, armor: 1 }, { kind: "odd", v: 0, dmg: 7, armor: 0 }]
      }
    ],
    elites: [
      {
        key: "frost_inquisitor", name: "Инквизитор Инея", color: "#38bdf8", isElite: true,
        slots:   [{ kind: "min", v: 8, armor: 2 }, { kind: "min", v: 6, armor: 1 }, { kind: "max", v: 3, armor: 1 }, { kind: "min", v: 7, armor: 1 }, { kind: "sum", v: 25, armor: 0 }],
        attacks: [{ kind: "min", v: 8, dmg: 10, armor: 2 }, { kind: "min", v: 5, dmg: 7, armor: 1 }, { kind: "even", v: 0, dmg: 5, armor: 0 }]
      }
    ],
    boss: {
      key: "boss_archbishop", name: "Архиепископ Пустоты", color: "#818cf8", isBoss: true,
      trait: "Ледяная печать: раз в 2 хода усиливает Броню слота",
      slots:   [{ kind: "min", v: 8, armor: 2 }, { kind: "min", v: 7, armor: 2 }, { kind: "min", v: 6, armor: 1 }, { kind: "even", v: 0, armor: 1 }, { kind: "min", v: 7, armor: 2 }, { kind: "sum", v: 31, armor: 0 }],
      attacks: [{ kind: "min", v: 8, dmg: 10, armor: 2 }, { kind: "min", v: 6, dmg: 8, armor: 1 }, { kind: "odd", v: 0, dmg: 6, armor: 1 }]
    }
  },
  6: {
    mobs: [
      {
        key: "eye", name: "Карандашный Набросок", color: "#e879f9",
        slots:   [{ kind: "min", v: 8, armor: 2 }, { kind: "min", v: 6, armor: 1 }, { kind: "odd", v: 0, armor: 1 }, { kind: "min", v: 7, armor: 2 }, { kind: "sum", v: 25, armor: 0 }],
        attacks: [{ kind: "min", v: 8, dmg: 10, armor: 2 }, { kind: "min", v: 5, dmg: 7, armor: 1 }]
      },
      {
        key: "wraith", name: "Смятый Черновик", color: "#38bdf8",
        slots:   [{ kind: "min", v: 8, armor: 2 }, { kind: "even", v: 0, armor: 1 }, { kind: "max", v: 3, armor: 1 }, { kind: "min", v: 7, armor: 2 }, { kind: "sum", v: 25, armor: 0 }],
        attacks: [{ kind: "min", v: 8, dmg: 10, armor: 2 }, { kind: "min", v: 6, dmg: 7, armor: 1 }]
      }
    ],
    elites: [
      {
        key: "boss_mage", name: "Хранитель Правил", color: "#c084fc", isElite: true,
        slots:   [{ kind: "min", v: 9, armor: 2 }, { kind: "min", v: 7, armor: 2 }, { kind: "max", v: 3, armor: 1 }, { kind: "min", v: 8, armor: 2 }, { kind: "sum", v: 31, armor: 0 }],
        attacks: [{ kind: "min", v: 9, dmg: 11, armor: 2 }, { kind: "min", v: 6, dmg: 8, armor: 1 }, { kind: "odd", v: 0, dmg: 6, armor: 1 }]
      }
    ],
    boss: {
      key: "boss_architect", name: "Рука Мастера", color: "#e879f9", isBoss: true,
      hasPhase2: true,
      trait: "Фаза I • Двойной панцирь и Право Вето",
      slots:   [{ kind: "min", v: 8, armor: 2 }, { kind: "min", v: 7, armor: 2 }, { kind: "max", v: 3, armor: 1 }, { kind: "min", v: 7, armor: 2 }, { kind: "sum", v: 29, armor: 0 }],
      attacks: [{ kind: "min", v: 9, dmg: 11, armor: 2 }, { kind: "min", v: 6, dmg: 8, armor: 1 }]
    }
  }
};

// ВТОРАЯ ФАЗА ФИНАЛЬНОГО БОССА (ЭФФЕКТ АИДА ИЗ HADES!)
export const FINAL_BOSS_PHASE2 = {
  name: "Рука Мастера — Истинный Стол",
  trait: "Фаза II • Выжигает 1 Фокус каждый ход, ломает гравитацию и запрещает случайную грань!",
  slots: [
    { kind: "min", v: 9, armor: 2 },
    { kind: "min", v: 8, armor: 2 },
    { kind: "even", v: 0, armor: 1 },
    { kind: "odd", v: 0, armor: 1 },
    { kind: "min", v: 8, armor: 2 },
    { kind: "sum", v: 34, armor: 0 }
  ],
  attacks: [
    { kind: "min", v: 9, dmg: 12, armor: 2 },
    { kind: "min", v: 7, dmg: 9, armor: 2 },
    { kind: "even", v: 0, dmg: 6, armor: 0 }
  ]
};

// --- 10 РАЗНООБРАЗНЫХ D&D-СОБЫТИЙ (risk: true отслеживается для ачивки «Азартная душа») ---
export const RUN_EVENTS = [
  {
    id: "goblin_dice",
    title: "Подпольный стол гоблинов",
    dm: "В углу коридора трое гоблинов катают крапленые кости на перевёрнутом щите. «Сыграешь на удачу?»",
    choices: [
      { label: "Поставить 20 золота", desc: "65% — забрать +35🪙 чистыми и +4🪨 • 35% — потерять 20🪙", kind: "gamble", risk: true },
      { label: "Забрать брошенный камень", desc: "Надёжно получить +4 Камня Руин 🪨 в Заставу", kind: "safe_stone", risk: false }
    ]
  },
  {
    id: "forgotten_shrine",
    title: "Трещина в Алтаре",
    dm: "В нише светится осколок старого камня Заставы. Можно выломать для стройки, а можно погреться его теплом.",
    choices: [
      { label: "Выломать Камень и Осколки", desc: "Потерять 3 ХП, но забрать +6🪨 и +4✦ в Заставу!", kind: "blood_meta", risk: true },
      { label: "Погреть руки (лечение)", desc: "Восстановить +5 ХП и получить +2 Фокуса на следующий бой", kind: "heal_focus", risk: false }
    ]
  },
  {
    id: "stray_smith",
    title: "Забытая Наковальня",
    dm: "Посреди зала стоит тёплая наковальня и молот. Гномы ушли давно, а жар ещё держится.",
    choices: [
      { label: "Перековать случайную кость", desc: "Бесплатно улучшить материал одной кости!", kind: "free_reforge", risk: false },
      { label: "Собрать добротный камень", desc: "Получить +6 Камня Руин 🪨 и +25 золота", kind: "stone_gold", risk: false }
    ]
  },
  {
    id: "dm_notebook",
    title: "Листок из-за ширмы",
    dm: "Эй, не подглядывай! Я уронил заметки к следующему залу... Ладно, бери что-то одно и забудь, что видел.",
    choices: [
      { label: "Выучить тайную реликвию", desc: "Получить случайную реликвию на этот забег", kind: "free_relic", risk: false },
      { label: "Стащить закладку из Осколков", desc: "Получить +5 Осколков Грани ✦ в Заставу", kind: "free_shards", risk: false }
    ]
  },
  {
    id: "cursed_fountain",
    title: "Фонтан Багровой Воды",
    dm: "Вода в чаше светится тусклым рубином. Запах железа... и лёгкой магии.",
    choices: [
      { label: "Выпить до дна (25🪙)", desc: "Навсегда +2 Макс. ХП в этом забеге и +4 лечения", kind: "fountain_hp", risk: true },
      { label: "Окунуть клинок и уйти", desc: "В следующем бою сразу +3 Фокуса на 1-й ход!", kind: "fountain_focus", risk: false }
    ]
  },
  {
    id: "trapped_vault",
    title: "Замурованный Схрон",
    dm: "За треснутой плитой звенит металл, но на полу натянута тонкая проволока-растяжка.",
    choices: [
      { label: "Рвануть напролом", desc: "Получить +60 золота и реликвию, но словить 3 урона ловушкой", kind: "vault_risk", risk: true },
      { label: "Аккуратно выбить пару камней", desc: "Безопасно забрать +5 Камня Руин 🪨 и +15 золота", kind: "stone_gold", risk: false }
    ]
  },
  {
    id: "blind_sculptor",
    title: "Слепой Резчик Костей",
    dm: "Старик сидит на ящике и точит многогранник ножом. «Дай-ка одну свою кость — наращу граней!»",
    choices: [
      { label: "Отдать кость на огранку (30🪙)", desc: "Повысить грани одной твоей кости на 1 ступень (если открыто в Башне)", kind: "sculpt_up", risk: false },
      { label: "Купить мешочек Осколков (30🪙)", desc: "Обменять 30 золота на +6 Осколков Грани ✦ для Заставы", kind: "buy_shards", risk: false }
    ]
  },
  {
    id: "abandoned_camp",
    title: "Брошенный Привал",
    dm: "Чей-то костёр ещё тлеет, а рядом валяется потрёпанный дневник и пара свитков.",
    choices: [
      { label: "Изучить свиток приёма", desc: "Выучить случайный спецнавык в свободный слот!", kind: "learn_skill", risk: false },
      { label: "Перевязать раны", desc: "Восстановить +6 ХП", kind: "heal_only", risk: false }
    ]
  },
  {
    id: "bog_ferryman",
    title: "Молчаливый Перевозчик",
    dm: "Фигура в мокром плаще протягивает костлявую ладонь. На дне лодки поблёскивают древние камни.",
    choices: [
      { label: "Заплатить 35 золота", desc: "Забрать груз со дна: +10 Камня Руин 🪨 и +5 Осколков ✦!", kind: "ferry_trade", risk: false },
      { label: "Промолчать и идти пешком", desc: "Восстановить +3 ХП и сохранить золото", kind: "heal_small", risk: false }
    ]
  },
  {
    id: "mirror_hall",
    title: "Зал Кривых Зеркал",
    dm: "В стекле отражаешься ты... только у отражения в руках кости потяжелее.",
    choices: [
      { label: "Разбить зеркало", desc: "Забрать +6🪨 и +4✦, но порезаться на 3 ХП", kind: "blood_meta", risk: true },
      { label: "Поклониться отражению", desc: "Получить +2 Фокуса на следующий бой и +20 золота", kind: "mirror_blessing", risk: false }
    ]
  }
];

// --- ЖИВОЙ МАСТЕР ПОДЗЕМЕЛИЙ ---
export const DM_LINES = {
  hubWelcomeFirst: [
    { mood: "narrative", text: "Ну здравствуй. Вот она — наша Застава «Последняя Грань». Крыша в дырах, кузница холодная, зато костёр горит." },
    { mood: "mock", text: "Хватай три дубовых d6 и ныряй в спуск. Не жди лёгкой прогулки: враги бьют каждый ход, а в Щит влезает только одна кость." }
  ],
  hubReturnDeath: [
    "Живой? Ну и славно, трактирщик тебя еле вытащил. Вытряхивай Камень и Осколки — пора отстраивать Заставу.",
    "Ладно, в этот раз подземелье взяло верх. Зато ресурсы при тебе — укрепи базу или переключи Алтарь Граней.",
    "Отлежался? Трать добытый Камень на Заставу — с каждым зданием спуск открывается с новой стороны."
  ],
  hubReturnVictory: [
    "Ты прошёл ВСЕ ШЕСТЬ АКТОВ?! Ну всё, наливаю за счёт заведения. Открыт класс Арканист и Печати Испытаний!",
    "С победой, чемпион! Застава гудит, а в Гильдии уже спорят, вытянешь ли ты спуск под Печатями."
  ],
  flipOneToSix: [
    "Единицу переворотом в максимум? Слушай, а ты точно не подсматривал за ширму?",
    "Раз — и из позорной единицы получился идеальный удар. Красиво выкрутился."
  ],
  splitSix: [
    "Расколол грань надвое! Люблю, когда игроки реально считают, а не просто тыкают.",
    "Из одной кости две — ловкий трюк. У меня так однажды игрок всю ловушку сломал."
  ],
  oneTurnKill: [
    "За один ход?! Я вообще-то этому монстру биографию писал!",
    "Чистая зачистка без царапины. Записываю: в следующем зале поставлю кого-то злее."
  ],
  closeCall: [
    "На паре ХП вытащил бой! Вот ради таких нервов мы и собираемся за столом.",
    "Фух... У меня даже ладони вспотели, а я вообще-то за монстров."
  ],
  shieldSave: [
    "Щит вовремя поднял — молодец. Живой авантюрист бьёт сильнее мёртвого.",
    "Грамотный блок! При лимите в одну кость нужно точно выбирать, чем прикрываться."
  ],
  tookDamage: [
    "Ай, больно прилетело! Красные атаки обновляются каждый ход — сбивай их или закрывайся Щитом.",
    "Пропустил удар. Ничего, пара шрамов только украшает лист персонажа.",
    "Враг честно пробил в открытое окно. В следующем ходу отыграешься!"
  ],
  rolledOnesNoFocus: [
    "Единицы, да ещё и Фокуса в обрез... Сочувствую. Прикрывайся лучшим, что есть.",
    "Кубы сегодня явно не в настроении. Переживи этот ход — следующий ляжет лучше."
  ],
  bossEnter: {
    1: [{ mood: "boss", text: "Король Крыс выползает из темноты! У него две атаки каждый ход — следи за красной полосой угроз." }],
    2: [{ mood: "boss", text: "Костяной Рыцарь опускает забрало. В конце хода он вешает Броню на слоты — выручит Железо или Закалка." }],
    3: [{ mood: "boss", text: "Из тины поднимается Владыка Болот! Он восстанавливает «Сумму» каждый ход — не затягивай бой!" }],
    4: [{ mood: "boss", text: "Алый Дракон! Тройная атака и двойная броня — без Обсидиана, Щита и d8+ тут будет жарко." }],
    5: [{ mood: "boss", text: "Архиепископ Пустоты поднимает ледяной посох. Пороги 8+ и тяжёлый панцирь — покажи всё, что собрал!" }],
    6: [
      { mood: "boss", text: "Ну что, дошёл прямо до моей Руки Мастера. Это не обычный босс — не трать весь запал раньше времени." },
      { mood: "mock", text: "Посмотрим, переиграешь ли ты своего ГМ-а!" }
    ]
  },
  finalBossPhase2: [
    { mood: "awe", text: "Погоди... ты правда решил, что на этом всё?!" },
    { mood: "boss", text: "ФАЗА II! Я сдвигаю ширму и переворачиваю стол: −1 Фокус каждый ход, новая гравитация и запрет на грань. Вот теперь — настоящий финал!" }
  ],
  bossWin: {
    1: [{ mood: "hype", text: "Король Крыс бит! Спускаемся в Забытые Катакомбы — там враги уже носят Броню." }],
    2: [{ mood: "hype", text: "Костяной Рыцарь рассыпался! Забирай +1 кость в мешочек — впереди Гнилые Топи." }],
    3: [{ mood: "hype", text: "Владыка Болот ушёл на дно! За дамбой уже полыхает Кузня Глубин." }],
    4: [{ mood: "awe",  text: "Алый Дракон пал! Забирай ещё +1 кость — за вратами стынет Замёрзший Собор." }],
    5: [{ mood: "awe",  text: "Архиепископ повержен! Погоди... витраж треснул. Там вообще-то моя ширма Мастера!" }],
    6: [
      { mood: "awe",  text: "Всё. Сдаюсь. Снимаю шляпу и закрываю блокнот." },
      { mood: "hype", text: "Обе фазы пройдены! В Заставе открыт престижный класс «Арканист» и Печати Испытаний!" }
    ]
  }
};

export function pickNonRepeat(arr, lastText) {
  if (!Array.isArray(arr) || arr.length === 0) return "";
  if (arr.length === 1) return arr[0];
  const filtered = arr.filter((x) => x !== lastText);
  const pool = filtered.length > 0 ? filtered : arr;
  return pool[Math.floor(Math.random() * pool.length)];
}
