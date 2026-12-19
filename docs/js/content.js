export const MAX_DICE = 6;
export const MAX_SKILLS = 4;

export const DICE_TYPES = ["d4", "d6", "d8", "d10", "d12", "d20", "d36"];

export const DICE_META = {
  d4:  { label: "d4",  name: "Тетраэдр",   max: 4,  dim: 3, towerLvl: 1, desc: "Снайпер для низких слотов (1–4)." },
  d6:  { label: "d6",  name: "Гексаэдр",   max: 6,  dim: 3, towerLvl: 0, desc: "Надёжная основа любого билда." },
  d8:  { label: "d8",  name: "Октаэдр",    max: 8,  dim: 3, towerLvl: 1, desc: "Легко берёт пороги 5+ и 6+." },
  d10: { label: "d10", name: "Декаэдр",    max: 10, dim: 3, towerLvl: 2, desc: "Солидный запас на слоты «Сумма»." },
  d12: { label: "d12", name: "Додекаэдр",  max: 12, dim: 3, towerLvl: 2, desc: "Пробивает тяжёлые пороги 7+ и 8+." },
  d20: { label: "d20", name: "Икосаэдр",   max: 20, dim: 3, towerLvl: 3, desc: "Одним ударом сносит слоты «Сумма»." },
  d36: { label: "4D",  name: "Тессеракт",  max: 36, dim: 4, towerLvl: 3, desc: "Ломает геометрию: закрывает ЛЮБОЙ слот (включая Броню)!" }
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
    tag: "Бронебой",
    desc: "Сносит слот с Бронёй за 1 удар вместо двух."
  },
  obsidian: {
    name: "Обсидиан", branch: "heavy", tier: 2, forgeLvl: 2,
    swatch: "#1c1c29", ink: "#ffd86e", inkStroke: "#040407", sparkColor: 0xffb845,
    next: ["meteor"],
    tag: "Раскол",
    desc: "Бронебой + даёт +3 бонуса к слотам «Сумма» и Щиту."
  },
  meteor: {
    name: "Метеорит", branch: "heavy", tier: 3, forgeLvl: 3,
    swatch: "#4b2c25", ink: "#ffbe76", inkStroke: "#0e0504", sparkColor: 0xff7028,
    next: [],
    tag: "Кратер",
    desc: "Бронебой + при вложении сбивает Броню со ВСЕХ слотов врага!"
  },
  // Самоцветная ветка
  amber: {
    name: "Янтарь", branch: "gem", tier: 1, forgeLvl: 1,
    swatch: "#d98218", ink: "#fff8db", inkStroke: "#2b1302", sparkColor: 0xfde047,
    next: ["ruby"],
    tag: "Золото",
    desc: "Даёт +4 золота каждый раз, когда закрывает слот."
  },
  ruby: {
    name: "Рубин", branch: "gem", tier: 2, forgeLvl: 2,
    swatch: "#8c061d", ink: "#fff2c6", inkStroke: "#1c0105", sparkColor: 0xff284d,
    next: ["bloodstone"],
    tag: "Рикошет",
    desc: "При закрытии слота снимает 3 очка с «Суммы» или ломает 1 Броню соседа."
  },
  bloodstone: {
    name: "Гелиотроп", branch: "gem", tier: 3, forgeLvl: 3,
    swatch: "#194a3c", ink: "#ff6b6b", inkStroke: "#051410", sparkColor: 0xf43f5e,
    next: [],
    tag: "Вампир",
    desc: "Восстанавливает +2 ХП при закрытии красного слота угрозы!"
  },
  // Арканная ветка
  quartz: {
    name: "Кварц", branch: "arcane", tier: 1, forgeLvl: 1,
    swatch: "#9ecae8", ink: "#ffffff", inkStroke: "#0c1d30", sparkColor: 0x7dd3fc,
    next: ["aether"],
    tag: "Магнит",
    desc: "В полёте тянется в Круг Силы и даёт +2 Фокуса вместо +1."
  },
  aether: {
    name: "Эфир", branch: "arcane", tier: 2, forgeLvl: 2,
    swatch: "#58d5ff", ink: "#ffffff", inkStroke: "#09182e", sparkColor: 0x7ce8ff,
    next: ["astral"],
    tag: "Призрак",
    desc: "Воздушная, всегда даёт +1 Фокус и игнорирует требования Чёт/Нечёт."
  },
  astral: {
    name: "Астрал", branch: "arcane", tier: 3, forgeLvl: 3,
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

// --- НАВЫКИ МАНИПУЛЯЦИИ ГРАНЯМИ (СЕРДЦЕ SANCTUM) ---
export const SKILLS = {
  nudge_up:   { id: "nudge_up",   label: "+1",        name: "Докрутка +1",  cost: 1, color: "#fde047", desc: "Увеличивает выбранную грань на +1." },
  nudge_down: { id: "nudge_down", label: "−1",        name: "Сдвиг −1",     cost: 1, color: "#93c5fd", desc: "Уменьшает выбранную грань на −1 (мин. 1)." },
  flip:       { id: "flip",       label: "⇄ Перев.",  name: "Переворот",    cost: 1, color: "#c4b5fd", desc: "Переворачивает кость на противоположную грань (на d6: 1↔6, 2↔5, 3↔4)." },
  reroll:     { id: "reroll",     label: "🎲 Перебр.", name: "Переброс",     cost: 1, color: "#6ee7b7", desc: "Перебрасывает одну выбранную кость прямо в руке." },
  boost2:     { id: "boost2",     label: "+2",        name: "Удар Молота",  cost: 1, color: "#fb923c", desc: "Поднимает выбранную грань сразу на +2." },
  split:      { id: "split",      label: "✂ Раскол",  name: "Раскол Грани", cost: 2, color: "#f472b6", desc: "Делит грань (≥2) на ДВЕ кости на этот ход (например 6 → 3 и 3)!" },
  clone:      { id: "clone",      label: "◈ Копия",   name: "Отражение",    cost: 2, color: "#38bdf8", desc: "Создаёт временную копию выбранной кости на этот ход!" }
};

// --- 4 ИГРОВЫХ КЛАССА (ОТКРЫВАЮТСЯ В ГИЛЬДИИ ЗАСТАВЫ) ---
export const CLASSES = [
  {
    id: "wanderer",
    name: "Путник",
    guildLvl: 0,
    hpBonus: 0,
    focusBonus: 0,
    accent: "#e2b258",
    desc: "Сбалансированный старт: три дубовых d6 и классический набор манипуляций.",
    dice: [
      { type: "d6", material: "wood" },
      { type: "d6", material: "wood" },
      { type: "d6", material: "wood" }
    ],
    skills: ["nudge_up", "nudge_down", "flip", "reroll"]
  },
  {
    id: "smith",
    name: "Кузнец",
    guildLvl: 1,
    hpBonus: 4,
    focusBonus: 0,
    accent: "#fb923c",
    desc: "Начинает с тяжёлым железом и «Ударом Молота +2». Легко крушит броню.",
    dice: [
      { type: "d6", material: "iron" },
      { type: "d6", material: "iron" },
      { type: "d6", material: "wood" }
    ],
    skills: ["boost2", "nudge_down", "flip", "reroll"]
  },
  {
    id: "rogue",
    name: "Шулер",
    guildLvl: 2,
    hpBonus: -1,
    focusBonus: 1,
    accent: "#facc15",
    desc: "Янтарные кости + навык «Раскол» (6 → две 3) и +1 Фокус каждый ход.",
    dice: [
      { type: "d6", material: "amber" },
      { type: "d6", material: "amber" },
      { type: "d6", material: "wood" }
    ],
    skills: ["nudge_up", "flip", "split", "reroll"]
  },
  {
    id: "arcanist",
    name: "Арканист",
    guildLvl: 3,
    hpBonus: 0,
    focusBonus: 1,
    accent: "#38bdf8",
    desc: "Кварцевые кости тянутся в Круг Силы, а «Отражение» клонирует лучшие грани.",
    dice: [
      { type: "d6", material: "quartz" },
      { type: "d6", material: "quartz" },
      { type: "d6", material: "wood" }
    ],
    skills: ["nudge_up", "flip", "clone", "reroll"]
  }
];

// --- 14 РОГАЛИК-РЕЛИКВИЙ ВНУТРИ ЗАБЕГА ---
export const RELICS = [
  { id: "lucky_one",   name: "Медальон Единицы",  color: "#fca5a5", desc: "Каждая выпавшая «1» сразу даёт +2 Фокуса." },
  { id: "free_flip",   name: "Монета Шулера",     color: "#c4b5fd", desc: "Первый «Переворот» в каждом ходу бесплатен (0 Фокуса)." },
  { id: "iron_buckler",name: "Башенный Щит",      color: "#93c5fd", desc: "Вложение кости в Щит даёт дополнительно +2 к защите." },
  { id: "vamp_fang",   name: "Клык Охотника",     color: "#fb7185", desc: "Победа в бою восстанавливает +2 ХП." },
  { id: "focus_lens",  name: "Линза Круга",       color: "#38bdf8", desc: "Круг Силы расширяется на +25% и даёт +1 стартовый Фокус." },
  { id: "gold_tooth",  name: "Золотой Зуб",       color: "#facc15", desc: "+40% золота с каждого боя и сундука." },
  { id: "heavy_gloves",name: "Перчатки Титана",   color: "#fb923c", desc: "Любая грань 6+ автоматически пробивает Броню слота." },
  { id: "echo_spark",  name: "Искра Эха",         color: "#a78bfa", desc: "Закрытие красного слота угрозы даёт +1 Фокус." },
  { id: "six_fury",    name: "Печать Шестёрки",   color: "#fde047", desc: "Когда ты вкладываешь грань 6+, слот «Сумма» теряет дополнительно 2 очка." },
  { id: "stone_bag",   name: "Кирка Старателя",   color: "#cbd5e1", desc: "+2 Камня Руин после каждого пройденного боя." },
  { id: "shard_eye",   name: "Око Осколков",      color: "#e879f9", desc: "+2 Осколка Грани с каждой Элиты и Босса." },
  { id: "calm_mind",   name: "Хладнокровие",      color: "#6ee7b7", desc: "Непотраченный Фокус переносится на следующий ход (до +3)." },
  { id: "thorns",      name: "Шипастая Броня",    color: "#f87171", desc: "Если монстр ударил тебя, его слот «Сумма» теряет 4 очка." },
  { id: "twin_dice",   name: "Зеркало Пар",       color: "#67e8f9", desc: "Если на столе выпала пара одинаковых граней — сразу +2 Фокуса." }
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// --- 5 СТРОЕНИЙ ЗАСТАВЫ «ПОСЛЕДНЯЯ ГРАНЬ» (МЕТАПРОГРЕССИЯ КАК В HADES / DARKEST DUNGEON) ---
// Две мета-валюты: Камень Руин (stone 🪨) и Осколки Грани (shards ✦)
export const BUILDINGS = [
  {
    id: "tavern",
    name: "Таверна «Последняя Грань»",
    icon: "🍺",
    accent: "#f59e0b",
    maxLvl: 4,
    costs: [
      { stone: 5,  shards: 0 },
      { stone: 12, shards: 3 },
      { stone: 24, shards: 8 },
      { stone: 42, shards: 18 }
    ],
    tierDescs: [
      "Починить крышу: +3 Макс. ХП (15) и +2 лечения у костра.",
      "Зажечь очаг: +3 Макс. ХП (18) и +20 стартового золота в забег.",
      "Золотая вывеска: +4 Макс. ХП (22) и 1 бесплатное воскрешение в главе с 5 ХП!",
      "Легендарный зал: +4 Макс. ХП (26) и +50 стартового золота."
    ],
    dmBuild: [
      "Крыша больше не течёт! Ну, почти. Зато в погребе теперь суше и ХП побольше.",
      "Очаг разгорелся — пахнет жареным мясом, а не сырыми крысами. Уже похоже на базу!",
      "Золотая вывеска над входом! Теперь даже если упадёшь в подземелье, трактирщик вытащит разок.",
      "Настоящий зал героев! Даже я бы тут пропустил кружечку после сессии."
    ]
  },
  {
    id: "forge",
    name: "Кузница Мастера",
    icon: "⚒",
    accent: "#fb923c",
    maxLvl: 4,
    costs: [
      { stone: 6,  shards: 1 },
      { stone: 15, shards: 5 },
      { stone: 28, shards: 12 },
      { stone: 46, shards: 24 }
    ],
    tierDescs: [
      "Разжечь горн: в забегах открывается перековка в Железо, Янтарь и Кварц.",
      "Тяжёлая наковальня: начинаешь КАЖДЫЙ забег с +1 дополнительной костью (4 кости)!",
      "Древние тигли: открывается 2-й тир материалов (Обсидиан, Рубин, Эфир).",
      "Мастерская Богов: открывается 3-й тир (Метеорит, Гелиотроп, Астрал) + скидка 20% в Кузнице."
    ],
    dmBuild: [
      "Кузница ожила! Теперь в забеге можно ковать Железо, Янтарь и Кварц.",
      "Четвёртая кость со старта — серьёзная заявка. Монстры уже нервно переглядываются.",
      "Обсидиан, Рубин и Эфир разблокированы! Вот теперь начнутся грязные комбинации.",
      "Вершина кузнечного дела. Метеорит, Гелиотроп и Астрал в деле — бедные мои боссы."
    ]
  },
  {
    id: "shrine",
    name: "Святилище Фокуса",
    icon: "✦",
    accent: "#38bdf8",
    maxLvl: 4,
    costs: [
      { stone: 4,  shards: 2 },
      { stone: 10, shards: 6 },
      { stone: 20, shards: 14 },
      { stone: 36, shards: 26 }
    ],
    tierDescs: [
      "Поднять обелиск: +1 базовый Фокус каждый ход (итого 2).",
      "Рунный алтарь: Круг Силы на арене расширяется на +18%!",
      "Поток граней: +1 базовый Фокус каждый ход (итого 3) и кап Фокуса до 8.",
      "Око Концентрации: первый навык за 1 Фокус в КАЖДОМ бою бесплатен!"
    ],
    dmBuild: [
      "Обелиск загудел. Плюс один Фокус каждый ход — теперь единицы не так страшны.",
      "Круг Силы стал шире! Попадать в него будет ощутимо проще.",
      "Три базовых Фокуса каждый ход... Ты там вообще собираешься оставлять хоть что-то на волю случая?",
      "Святилище сияет во всю мощь! Первый трюк в каждом бою — за счёт заведения."
    ]
  },
  {
    id: "guild",
    name: "Гильдия Авантюристов",
    icon: "⚔",
    accent: "#facc15",
    maxLvl: 3,
    costs: [
      { stone: 6,  shards: 2 },
      { stone: 16, shards: 7 },
      { stone: 30, shards: 16 }
    ],
    tierDescs: [
      "Повесить стяг: открывает класс «Кузнец» и 1 бесплатный реролл наград за забег.",
      "Доска контрактов: открывает класс «Шулер» и +25% Камня Руин с комнат.",
      "Зал Легенд: открывает класс «Арканист» и стартовую случайную реликвию в забеге!"
    ],
    dmBuild: [
      "Гильдия открыта! Кузнец готов к выходу — любишь тяжёлый металл, тебе сюда.",
      "Шулер в деле! Теперь можно колоть шестёрки надвое и грести золото лопатой.",
      "Арканист присоединился к отряду, да ещё и реликвия со старта. Настоящий отряд мечты."
    ]
  },
  {
    id: "tower",
    name: "Сторожевая Башня",
    icon: "🗼",
    accent: "#c084fc",
    maxLvl: 3,
    costs: [
      { stone: 8,  shards: 3 },
      { stone: 18, shards: 9 },
      { stone: 34, shards: 22 }
    ],
    tierDescs: [
      "Фундамент башни: в забегах начинают попадаться кости d4 (снайпер) и d8!",
      "Каменный шпиль: в забегах открываются d10 и d12 + на развилках виден 3-й путь.",
      "Маяк За Гранью: в забегах открываются d20 и запретный 4D Тессеракт!"
    ],
    dmBuild: [
      "Башня растёт! В подземельях теперь можно найти шустрые d4 и мощные d8.",
      "Шпиль пробил облака. d10 и d12 в пуле, а с высоты видны тайные тропы на развилках.",
      "Маяк зажжён... Стой, что это там мерцает в небе? d20 и четырёхмерный Тессеракт?!"
    ]
  }
];

export const BUILDING_BY_ID = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));

// --- 4 СВЯЗНЫХ АКТА КАМПАНИИ (5 КОМНАТ + БОСС В КАЖДОМ АКТЕ) ---
export const ACTS = [
  {
    id: 1,
    num: "Акт I",
    name: "Осаждённые Погреба",
    accent: "#e2b258",
    bgHex: 0x110c09,
    gravity: -40,
    lightKey: 0xffe0b2,
    lightTorch: 0xff8a2b,
    lightRim: 0x6b88cc,
    intro: [
      { mood: "narrative", text: "Так, садись поближе к огню. Застава полуразрушена, из старых погребов лезет нечисть, а у тебя — мешочек d6 и пара трюков в рукаве." },
      { mood: "mock", text: "Правила простые: свайпаешь кости прямо под ноги врагу, потом закрываешь его слоты. Красные слоты — это удар по тебе, не зевай." }
    ]
  },
  {
    id: 2,
    num: "Акт II",
    name: "Забытые Катакомбы",
    accent: "#67c7e8",
    bgHex: 0x070c12,
    gravity: -40,
    lightKey: 0xcfe8f7,
    lightTorch: 0x38bdf8,
    lightRim: 0x7b88d8,
    intro: [
      { mood: "narrative", text: "За логовом Короля Крыс открылся спуск в старые катакомбы. Тут холоднее, у врагов появляется Броня, а значит — пора думать на шаг вперёд." }
    ]
  },
  {
    id: 3,
    num: "Акт III",
    name: "Пылающая Кузня Глубин",
    accent: "#f08538",
    bgHex: 0x140805,
    gravity: -42,
    lightKey: 0xffcba0,
    lightTorch: 0xff5214,
    lightRim: 0xf59e42,
    intro: [
      { mood: "narrative", text: "Жар бьёт в лицо — ты дошёл до древних гномьих горнов. Железо тут плавится само, а враги бьют больно. Не забывай про Щит!" }
    ]
  },
  {
    id: 4,
    num: "Акт IV",
    name: "За Ширмой Мастера",
    accent: "#df6cf5",
    bgHex: 0x070412,
    gravity: -32,
    lightKey: 0xf2e4ff,
    lightTorch: 0xd946ef,
    lightRim: 0x22d3ee,
    intro: [
      { mood: "awe", text: "Стоп... Хруст картона?! Ты серьёзно проломил мою ширму Мастера?!" },
      { mood: "boss", text: "Ладно, декорации кончились. Ты видишь мои черновики и остывший чай. Финальный акт играем без скидок — посмотрим, чего стоит твой билд." }
    ]
  }
];

export function getActMeta(actId) {
  return ACTS[Math.min(ACTS.length - 1, Math.max(0, actId - 1))];
}

// --- СЛОТЫ УЯЗВИМОСТЕЙ ВРАГОВ ПО ЛОГИКЕ SANCTUM ---
// kind: "exact" (ровно v), "min" (v+), "max" (v-), "even" (Чёт), "odd" (Нечёт), "sum" (Сумма v)
// threat: урон по игроку, если слот открыт в конце хода
// armor: true -> требует 2 попадания (или 1 тяжёлую кость / 4D)
export const ENEMIES = {
  1: {
    mobs: [
      {
        key: "rat", name: "Погребная крыса", color: "#c29b70",
        slots: [
          { kind: "min", v: 3, threat: 0 },
          { kind: "even", v: 0, threat: 2 },
          { kind: "sum", v: 5, threat: 0 }
        ]
      },
      {
        key: "slime", name: "Винный слизень", color: "#4ade80",
        slots: [
          { kind: "odd", v: 0, threat: 2 },
          { kind: "max", v: 3, threat: 0 },
          { kind: "sum", v: 7, threat: 0 }
        ]
      },
      {
        key: "goblin", name: "Гоблин-налётчик", color: "#84cc16",
        slots: [
          { kind: "exact", v: 4, threat: 2 },
          { kind: "min", v: 4, threat: 2 },
          { kind: "sum", v: 6, threat: 0 }
        ]
      }
    ],
    elites: [
      {
        key: "mimic", name: "Бочка-мимик", color: "#f59e0b", isElite: true,
        slots: [
          { kind: "exact", v: 5, threat: 3 },
          { kind: "even", v: 0, threat: 2, armor: true },
          { kind: "max", v: 3, threat: 0 },
          { kind: "sum", v: 8, threat: 0 }
        ]
      }
    ],
    boss: {
      key: "boss_rat", name: "Король Крыс", color: "#fbbf24", isBoss: true,
      trait: "Раз в 2 хода восстанавливает 1 красный слот",
      slots: [
        { kind: "exact", v: 6, threat: 3 },
        { kind: "min", v: 5, threat: 3, armor: true },
        { kind: "even", v: 0, threat: 2 },
        { kind: "max", v: 3, threat: 0 },
        { kind: "sum", v: 11, threat: 0 }
      ]
    }
  },
  2: {
    mobs: [
      {
        key: "skeleton", name: "Скелет-страж", color: "#cbd5e1",
        slots: [
          { kind: "min", v: 5, threat: 3, armor: true },
          { kind: "odd", v: 0, threat: 2 },
          { kind: "sum", v: 8, threat: 0 }
        ]
      },
      {
        key: "spider", name: "Склеповый паук", color: "#818cf8",
        slots: [
          { kind: "exact", v: 3, threat: 3 },
          { kind: "exact", v: 6, threat: 3 },
          { kind: "even", v: 0, threat: 0 },
          { kind: "sum", v: 7, threat: 0 }
        ]
      },
      {
        key: "ghoul", name: "Упырь катакомб", color: "#38bdf8",
        slots: [
          { kind: "min", v: 4, threat: 3 },
          { kind: "max", v: 2, threat: 2 },
          { kind: "odd", v: 0, threat: 2 },
          { kind: "sum", v: 9, threat: 0 }
        ]
      }
    ],
    elites: [
      {
        key: "necro", name: "Тёмный некромант", color: "#a78bfa", isElite: true,
        slots: [
          { kind: "exact", v: 6, threat: 4 },
          { kind: "min", v: 5, threat: 3, armor: true },
          { kind: "even", v: 0, threat: 2 },
          { kind: "sum", v: 12, threat: 0 }
        ]
      }
    ],
    boss: {
      key: "boss_knight", name: "Костяной Рыцарь", color: "#38bdf8", isBoss: true,
      trait: "Тяжёлая броня • В конце хода вешает Броню на 1 открытый слот",
      slots: [
        { kind: "exact", v: 6, threat: 4, armor: true },
        { kind: "min", v: 5, threat: 3, armor: true },
        { kind: "exact", v: 4, threat: 3 },
        { kind: "odd", v: 0, threat: 2 },
        { kind: "sum", v: 14, threat: 0 }
      ]
    }
  },
  3: {
    mobs: [
      {
        key: "orc", name: "Орк-рудокоп", color: "#fb923c",
        slots: [
          { kind: "min", v: 5, threat: 4, armor: true },
          { kind: "min", v: 4, threat: 3 },
          { kind: "even", v: 0, threat: 2 },
          { kind: "sum", v: 11, threat: 0 }
        ]
      },
      {
        key: "armor", name: "Живые латы", color: "#f59e0b",
        slots: [
          { kind: "exact", v: 5, threat: 3, armor: true },
          { kind: "exact", v: 6, threat: 4, armor: true },
          { kind: "max", v: 3, threat: 0 },
          { kind: "sum", v: 10, threat: 0 }
        ]
      },
      {
        key: "golem", name: "Рунный голем", color: "#ef4444",
        slots: [
          { kind: "min", v: 6, threat: 4, armor: true },
          { kind: "odd", v: 0, threat: 3 },
          { kind: "even", v: 0, threat: 2 },
          { kind: "sum", v: 14, threat: 0 }
        ]
      }
    ],
    elites: [
      {
        key: "wyvern", name: "Пепельный виверн", color: "#ef4444", isElite: true,
        slots: [
          { kind: "exact", v: 6, threat: 4 },
          { kind: "min", v: 5, threat: 4, armor: true },
          { kind: "exact", v: 2, threat: 3 },
          { kind: "odd", v: 0, threat: 2 },
          { kind: "sum", v: 14, threat: 0 }
        ]
      }
    ],
    boss: {
      key: "boss_dragon", name: "Алый Дракон", color: "#ef4444", isBoss: true,
      trait: "Жар: в конце хода сжигает 1 непотраченный Фокус и восстанавливает 1 угрозу раз в 2 хода",
      slots: [
        { kind: "exact", v: 6, threat: 5, armor: true },
        { kind: "min", v: 6, threat: 4, armor: true },
        { kind: "exact", v: 4, threat: 3 },
        { kind: "even", v: 0, threat: 3 },
        { kind: "max", v: 2, threat: 2 },
        { kind: "sum", v: 18, threat: 0 }
      ]
    }
  },
  4: {
    mobs: [
      {
        key: "eye", name: "Карандашный Набросок", color: "#e879f9",
        slots: [
          { kind: "exact", v: 6, threat: 4 },
          { kind: "exact", v: 1, threat: 3 },
          { kind: "min", v: 5, threat: 3, armor: true },
          { kind: "sum", v: 15, threat: 0 }
        ]
      },
      {
        key: "wraith", name: "Смятый Черновик", color: "#38bdf8",
        slots: [
          { kind: "even", v: 0, threat: 4, armor: true },
          { kind: "odd", v: 0, threat: 4, armor: true },
          { kind: "min", v: 5, threat: 3 },
          { kind: "sum", v: 16, threat: 0 }
        ]
      }
    ],
    elites: [
      {
        key: "boss_mage", name: "Хранитель Правил", color: "#c084fc", isElite: true,
        slots: [
          { kind: "exact", v: 6, threat: 5, armor: true },
          { kind: "exact", v: 5, threat: 4, armor: true },
          { kind: "max", v: 2, threat: 3 },
          { kind: "odd", v: 0, threat: 3 },
          { kind: "sum", v: 18, threat: 0 }
        ]
      }
    ],
    boss: {
      key: "boss_architect", name: "Рука Мастера", color: "#e879f9", isBoss: true,
      trait: "Право Вето: раз в 2 хода закрывает твой случайный слот заново и меняет гравитацию!",
      slots: [
        { kind: "exact", v: 6, threat: 5, armor: true },
        { kind: "exact", v: 5, threat: 5, armor: true },
        { kind: "min", v: 6, threat: 4 },
        { kind: "exact", v: 2, threat: 3 },
        { kind: "even", v: 0, threat: 3 },
        { kind: "sum", v: 22, threat: 0 }
      ]
    }
  }
};

// --- СОБЫТИЯ МАСТЕРА НА РАЗВИЛКАХ ---
export const RUN_EVENTS = [
  {
    id: "goblin_dice",
    title: "Подпольный стол гоблинов",
    dm: "В углу коридора трое гоблинов катают крапленые кости на перевёрнутом щите. Увидели тебя, зашушукались: «Сыграешь на удачу?»",
    choices: [
      { label: "Поставить 20 золота", desc: "65% — выиграть +55 золота и +3 Камня • 35% — уйти ни с чем", kind: "gamble" },
      { label: "Забрать брошенный камень и уйти", desc: "Надёжно получить +4 Камня Руин для Заставы", kind: "safe_stone" }
    ]
  },
  {
    id: "forgotten_shrine",
    title: "Трещина в Алтаре",
    dm: "В нише светится старый камень Заставы. Можно выломать кусок для стройки дома, а можно подлечиться его теплом.",
    choices: [
      { label: "Погреть руки (лечение)", desc: "Восстановить +6 ХП и получить +2 Фокуса на следующий бой", kind: "heal_focus" },
      { label: "Выломать Осколки и Камень", desc: "Потерять 2 ХП, но забрать +5 Камня 🪨 и +3 Осколка ✦ в Заставу!", kind: "blood_meta" }
    ]
  },
  {
    id: "stray_smith",
    title: "Забытая Наковальня",
    dm: "Посреди зала стоит тёплая наковальня и молот. Гномы ушли давно, а жар ещё держится.",
    choices: [
      { label: "Перековать случайную дубовую кость", desc: "Бесплатно улучшить материал одной кости!", kind: "free_reforge" },
      { label: "Собрать добротный камень", desc: "Получить +5 Камня Руин 🪨 и +20 золота", kind: "stone_gold" }
    ]
  },
  {
    id: "dm_notebook",
    title: "Листок из-за ширмы",
    dm: "Эй, не подглядывай! Я уронил заметки к следующей комнате... Ладно, раз уж поднял — бери что-то одно и забудь, что видел.",
    choices: [
      { label: "Выучить тайную реликвию", desc: "Получить случайную реликвию на этот забег", kind: "free_relic" },
      { label: "Стащить закладку из Осколков", desc: "Получить +4 Осколка Грани ✦ в Заставу", kind: "free_shards" }
    ]
  }
];

// --- ЖИВОЙ, ЧЕЛОВЕЧНЫЙ МАСТЕР ПОДЗЕМЕЛИЙ ---
export const DM_LINES = {
  hubWelcomeFirst: [
    { mood: "narrative", text: "Ну здравствуй. Вот она — наша Застава «Последняя Грань». Крыша в дырах, кузница холодная, зато стол целый." },
    { mood: "mock", text: "Хватай три дубовых d6 и ныряй в спуск. Даже если ляжешь — Камень и Осколки принесёшь домой, отстроимся потихоньку." }
  ],
  hubReturnDeath: [
    "Живой? Ну и славно, трактирщик тебя еле дотащил. Вытряхивай Камень и Осколки из сапог — пора что-нибудь отстроить.",
    "Ладно, бывает. В первом забеге даже мои любимые герои редко выходят сухими. Зато ресурсы при тебе — вложи их в Заставу.",
    "Ну вот, отлежался. Потрать добытый Камень на крышу или кузницу, и можно снова лезть вниз."
  ],
  hubReturnVictory: [
    "Ты реально вернулся с победой?! Ну всё, наливаю за счёт заведения. Строй Заставу и пробуй новый класс!",
    "С возвращением, чемпион! Застава гудит, народ спорит, какой босс был злее."
  ],
  flipOneToSix: [
    "Единицу переворотом в шестёрку? Слушай, а ты точно не читал мои заметки?",
    "Раз — и из позорной единицы получилась шестёрка. Красиво выкрутился, не спорю.",
    "Вот за такие перевороты я и люблю кубики. Монстр явно в шоке."
  ],
  splitSix: [
    "Расколол шестёрку надвое! Люблю, когда игроки реально думают, а не просто тыкают в экран.",
    "Из одной кости две — ловкий трюк. У меня так однажды игрок всю ловушку сломал."
  ],
  oneTurnKill: [
    "За один ход?! Я вообще-то этому монстру имя придумывал!",
    "Чистая зачистка без единой царапины. Ладно, записываю в блокнот: надо брать ребят покрепче.",
    "Раз-два-три и готово. Ты вообще дал ему хотя бы замахнуться?"
  ],
  closeCall: [
    "На паре ХП вытащил бой! Вот ради таких нервов мы и собираемся за столом.",
    "Фух... У меня даже ладони вспотели, а я вообще-то на стороне монстров."
  ],
  shieldSave: [
    "Щит вовремя поднял — молодец. Живой авантюрист бьёт сильнее мёртвого.",
    "Грамотная защита! Не все помнят, что лишнюю кость можно кинуть в Щит."
  ],
  tookDamage: [
    "Ай, больно прилетело! Красные слоты не для красоты висят, прикрывайся в следующий раз.",
    "Пропустил удар. Ничего, пара синяков только украшает лист персонажа.",
    "Монстр честно воспользовался тем, что ты оставил красный слот открытым."
  ],
  rolledOnesNoFocus: [
    "Единицы, да ещё и Фокуса нет... Ну, сочувствую. Пора прикинуть, что прикрыть Щитом.",
    "Эх, кубы сегодня вредничают. Держись, следующий ход точно ляжет лучше."
  ],
  rolledPair: [
    "О, пара легла! Хороший знак.",
    "Ровный бросок — с этим уже можно работать."
  ],
  bossEnter: {
    1: [{ mood: "boss", text: "Король Крыс выползает из темноты. Смотри на красные слоты — бьёт больно, а раз в пару ходов ещё и зовёт подмогу!" }],
    2: [{ mood: "boss", text: "Костяной Рыцарь опускает забрало. Его броня толстая — без Железа, шестёрок или двойных ударов придётся попотеть." }],
    3: [{ mood: "boss", text: "Алый Дракон! Если не закрывать красные слоты — спалит за пару ходов. Используй Щит и навыки с умом!" }],
    4: [
      { mood: "boss", text: "Ну что, дошёл прямо до моей Руки Мастера. Шесть слотов, броня и моё Право Вето." },
      { mood: "mock", text: "Разберёшь этот пазл — официально признаю, что ты переиграл своего ГМ-а!" }
    ]
  },
  bossRegen: [
    "Босс не сдаётся — один из слотов снова запылал угрозой!",
    "А вот и фаза босса: прикрывайся, слот восстановился!"
  ],
  bossWin: {
    1: [{ mood: "hype", text: "Король Крыс бит! Собирай Камень и Осколки — впереди спуск в Забытые Катакомбы." }],
    2: [{ mood: "hype", text: "Рыцарь развалился на запчасти! Из-под плит тянет жаром — добро пожаловать в Кузню Глубин." }],
    3: [{ mood: "awe", text: "Ты завалил Алого Дракона?! Погоди... за его телом треснул воздух. Там вообще-то моя ширма!" }],
    4: [
      { mood: "awe", text: "Всё. Сдаюсь. Снимаю шляпу и закрываю блокнот." },
      { mood: "hype", text: "Кампания пройдена! Забирай кучу Осколков и Камня домой — Застава тебя заждалась!" }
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
