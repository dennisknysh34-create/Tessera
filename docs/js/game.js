import { AudioEngine } from "./audio.js?v=6";
import { StorageManager } from "./storage.js?v=6";
import { TrayEngine } from "./trayEngine.js?v=6";
import {
  MAX_DICE,
  DICE_TYPES,
  DICE_META,
  MATERIAL_ORDER,
  MATERIAL_META,
  SLOT_COSTS,
  ALTAR_UPGRADES,
  ASCEND_UPGRADES,
  getAltarCost,
  getAscendCost,
  getRealmForFloor,
  getMonsterForFloor,
  getMonsterSvg
} from "./content.js?v=6";

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
  if (tg.setHeaderColor) tg.setHeaderColor("#09080c");
  if (tg.setBackgroundColor) tg.setBackgroundColor("#09080c");
}

function formatNum(n) {
  const num = Math.round(n);
  if (num < 10000) return num.toLocaleString("ru-RU");
  if (num < 1e6) return (num / 1e3).toFixed(num < 1e5 ? 1 : 0).replace(/\.0$/, "") + "K";
  if (num < 1e9) return (num / 1e6).toFixed(2).replace(/\.?0+$/, "") + "M";
  if (num < 1e12) return (num / 1e9).toFixed(2).replace(/\.?0+$/, "") + "B";
  if (num < 1e15) return (num / 1e12).toFixed(2).replace(/\.?0+$/, "") + "T";
  return num.toExponential(2);
}

function createInitialSave() {
  const firstMon = getMonsterForFloor(1);
  return {
    floor: 1,
    maxFloor: 1,
    gold: 0,
    totalGoldEarned: 0,
    shards: 0,
    totalAscensions: 0,
    killsOnFloor: 0,
    monsterHp: firstMon.hp,
    monsterMaxHp: firstMon.hp,
    autoEnabled: true,
    muted: false,
    nextDieId: 2,
    dice: [{ id: 1, type: "d4", material: "wood" }],
    altar: {
      auto_roll: 0,
      power: 0,
      rune_power: 0,
      crit_power: 0,
      gold_greed: 0,
      combo_amp: 0
    },
    ascend: {
      shard_dmg: 0,
      shard_gold: 0,
      unlock_hyper: 0
    }
  };
}

function normalizeSave(raw) {
  const base = createInitialSave();
  if (!raw || !Array.isArray(raw.dice) || raw.dice.length === 0) return base;
  const merged = {
    ...base,
    ...raw,
    altar: { ...base.altar, ...(raw.altar || {}) },
    ascend: { ...base.ascend, ...(raw.ascend || {}) },
    dice: raw.dice.filter((d) => d && DICE_META[d.type] && MATERIAL_META[d.material])
  };
  if (merged.dice.length === 0) merged.dice = base.dice;
  const mon = getMonsterForFloor(merged.floor);
  merged.monsterMaxHp = mon.hp;
  if (typeof merged.monsterHp !== "number" || merged.monsterHp <= 0 || merged.monsterHp > mon.hp) {
    merged.monsterHp = mon.hp;
  }
  return merged;
}

// --- РАСЧЁТ ЦЕН НА ПРОКАЧКУ КОСТЕЙ ---
function getEvolveCost(die) {
  const idx = DICE_TYPES.indexOf(die.type);
  if (idx < 0 || idx >= DICE_TYPES.length - 1) return Infinity;
  const nextKey = DICE_TYPES[idx + 1];
  const nextMeta = DICE_META[nextKey];
  if (nextMeta.needAscend && (save.ascend.unlock_hyper || 0) <= 0) return null; // Заблокировано до Вознесения
  const matScale = 1 + MATERIAL_ORDER.indexOf(die.material) * 0.45;
  return Math.round(nextMeta.costBase * matScale);
}

function getReforgeCost(die) {
  const idx = MATERIAL_ORDER.indexOf(die.material);
  if (idx < 0 || idx >= MATERIAL_ORDER.length - 1) return Infinity;
  const nextKey = MATERIAL_ORDER[idx + 1];
  const nextMeta = MATERIAL_META[nextKey];
  const faceScale = 1 + DICE_TYPES.indexOf(die.type) * 0.35;
  return Math.round(nextMeta.costBase * faceScale);
}

function getNextSlotCost() {
  if (save.dice.length >= MAX_DICE) return Infinity;
  return SLOT_COSTS[save.dice.length] || 999999;
}

function getPendingShards() {
  if (save.maxFloor < 10) return 0;
  return Math.max(1, Math.floor(Math.pow(save.maxFloor - 8, 1.35)));
}

// --- ПОДСЧЁТ УРОНА ЗА БРОСОК ---
function evaluateDamage(payload) {
  const results = payload.dice;
  const runeMult = 1.5 + (save.altar.rune_power || 0) * 0.25;
  const critMult = 2.0 + (save.altar.crit_power || 0) * 0.5;
  const powerMul = 1 + (save.altar.power || 0) * 0.25;
  const shardDmgMul = Math.pow(2, save.ascend.shard_dmg || 0);
  const comboAmp = 1 + (save.altar.combo_amp || 0) * 0.4;

  let rawDmg = 0;
  let critCount = 0;
  let runeCount = 0;
  const valueFreq = new Map();
  const uniqueVals = new Set();

  results.forEach((r) => {
    const dm = DICE_META[r.type] || DICE_META.d4;
    const mm = MATERIAL_META[r.material] || MATERIAL_META.wood;

    let d = r.value * dm.mult * mm.dmgMul;
    if (r.inRune) {
      d *= runeMult;
      runeCount++;
    }
    if (r.isCrit) {
      critCount++;
      d *= r.material === "ruby" ? critMult * 1.5 : critMult;
    }
    rawDmg += d;

    valueFreq.set(r.value, (valueFreq.get(r.value) || 0) + 1);
    uniqueVals.add(r.value);
  });

  // Простые и понятные комбо
  let comboMult = 1.0;
  const tags = [];

  const counts = [...valueFreq.values()].sort((a, b) => b - a);
  const top = counts[0] || 0;
  const sec = counts[1] || 0;
  if (top >= 4) {
    comboMult += 2.0 * comboAmp;
    tags.push("КАРЕ");
  } else if (top === 3 && sec >= 2) {
    comboMult += 1.5 * comboAmp;
    tags.push("ФУЛЛ-ХАУС");
  } else if (top === 3) {
    comboMult += 0.9 * comboAmp;
    tags.push("ТРОЙКА");
  } else if (top === 2 && sec === 2) {
    comboMult += 0.7 * comboAmp;
    tags.push("2 ПАРЫ");
  } else if (top === 2) {
    comboMult += 0.35 * comboAmp;
    tags.push("ПАРА");
  }

  const sortedU = [...uniqueVals].sort((a, b) => a - b);
  let bestSeq = 1;
  let curSeq = 1;
  for (let i = 1; i < sortedU.length; i++) {
    if (sortedU[i] === sortedU[i - 1] + 1) {
      curSeq++;
      if (curSeq > bestSeq) bestSeq = curSeq;
    } else {
      curSeq = 1;
    }
  }
  if (bestSeq >= 4) {
    comboMult += 1.4 * comboAmp;
    tags.push(`СТРИТ ${bestSeq}`);
  } else if (bestSeq === 3) {
    comboMult += 0.6 * comboAmp;
    tags.push("ЛЕСЕНКА");
  }

  if (critCount > 0) tags.push(critCount > 1 ? `КРИТ ×${critCount}` : "КРИТ!");
  if (runeCount > 0) tags.push(`КРУГ ×${runeMult.toFixed(2).replace(/\.?0+$/, "")}`);

  const totalDamage = Math.max(1, Math.round(rawDmg * comboMult * powerMul * shardDmgMul));
  return {
    damage: totalDamage,
    hasCrit: critCount > 0,
    runeCount,
    tags
  };
}

function getGoldReward(floor) {
  const mon = getMonsterForFloor(floor);
  const greedMul = 1 + (save.altar.gold_greed || 0) * 0.3;
  const shardGoldMul = 1 + (save.ascend.shard_gold || 0) * 0.75;
  return Math.max(1, Math.round(mon.gold * greedMul * shardGoldMul));
}

// --- СОСТОЯНИЕ И DOM ---
const audio = new AudioEngine();
const storage = new StorageManager();

let save = normalizeSave(storage.loadLocal());
audio.setMuted(save.muted);

let isRolling = false;
let autoTimer = null;
let activeDrawer = null; // null | "forge" | "altar" | "ascend"
let lastRealmId = -1;
let toastTimer = null;

const ui = {
  floorBadge: document.getElementById("floor-badge"),
  goldVal: document.getElementById("gold-val"),
  shardsPill: document.getElementById("shards-pill"),
  shardsVal: document.getElementById("shards-val"),
  helpBtn: document.getElementById("help-btn"),
  muteBtn: document.getElementById("mute-btn"),

  // Арена монстра
  monsterCard: document.getElementById("monster-card"),
  monsterAvatar: document.getElementById("monster-avatar"),
  monsterName: document.getElementById("monster-name"),
  monsterTag: document.getElementById("monster-tag"),
  monsterHpFill: document.getElementById("monster-hp-fill"),
  monsterHpText: document.getElementById("monster-hp-text"),
  monsterReward: document.getElementById("monster-reward"),
  floorPrevBtn: document.getElementById("floor-prev-btn"),
  floorNextBtn: document.getElementById("floor-next-btn"),
  dmgPopLayer: document.getElementById("dmg-pop-layer"),

  // Подсказки
  swipeHint: document.getElementById("swipe-hint"),
  infoToast: document.getElementById("info-toast"),

  // Нижняя панель
  rollBtn: document.getElementById("roll-btn"),
  autoBtn: document.getElementById("auto-btn"),
  tabForge: document.getElementById("tab-forge"),
  tabAltar: document.getElementById("tab-altar"),
  tabAscend: document.getElementById("tab-ascend"),
  dotForge: document.getElementById("dot-forge"),
  dotAltar: document.getElementById("dot-altar"),
  dotAscend: document.getElementById("dot-ascend"),

  // Выдвижная панель улучшений
  drawer: document.getElementById("drawer"),
  drawerTitle: document.getElementById("drawer-title"),
  drawerBody: document.getElementById("drawer-body"),
  drawerClose: document.getElementById("drawer-close"),

  // Модалка справки
  helpModal: document.getElementById("help-modal"),
  helpClose: document.getElementById("help-close")
};

function showToast(text, duration = 2200) {
  clearTimeout(toastTimer);
  ui.infoToast.textContent = text;
  ui.infoToast.classList.add("show");
  toastTimer = setTimeout(() => ui.infoToast.classList.remove("show"), duration);
}

function spawnFloatingDamage(text, isCrit = false, isGold = false) {
  const el = document.createElement("div");
  el.className = "dmg-pop" + (isCrit ? " crit" : isGold ? " gold" : "");
  el.textContent = text;
  const rx = 38 + Math.random() * 24;
  const ry = 22 + Math.random() * 26;
  el.style.left = `${rx}%`;
  el.style.top = `${ry}%`;
  ui.dmgPopLayer.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function canAffordForge() {
  if (save.dice.length < MAX_DICE && save.gold >= getNextSlotCost()) return true;
  for (const d of save.dice) {
    const ec = getEvolveCost(d);
    if (ec !== null && save.gold >= ec) return true;
    if (save.gold >= getReforgeCost(d)) return true;
  }
  return false;
}

function canAffordAltar() {
  for (const u of ALTAR_UPGRADES) {
    const lvl = save.altar[u.id] || 0;
    if (lvl < u.maxLvl && save.gold >= getAltarCost(u, lvl)) return true;
  }
  return false;
}

function syncRealm() {
  const realm = getRealmForFloor(save.floor);
  if (realm.id !== lastRealmId) {
    lastRealmId = realm.id;
    tray.setRealm(realm);
  }
}

function renderMonster() {
  const mon = getMonsterForFloor(save.floor);
  const realm = getRealmForFloor(save.floor);

  ui.floorBadge.textContent = `Этаж ${save.floor} • ${realm.name}`;
  ui.floorBadge.style.color = realm.accent;

  ui.monsterAvatar.innerHTML = getMonsterSvg(mon.key, mon.color);
  ui.monsterName.textContent = mon.name;
  ui.monsterTag.textContent = mon.isBoss ? "БОСС" : `${save.killsOnFloor}/3`;
  ui.monsterTag.className = "m-tag" + (mon.isBoss ? " boss" : "");

  const pct = Math.max(0, Math.min(100, (save.monsterHp / Math.max(1, save.monsterMaxHp)) * 100));
  ui.monsterHpFill.style.width = `${pct}%`;
  ui.monsterHpFill.classList.toggle("boss", mon.isBoss);
  ui.monsterHpText.textContent = `${formatNum(save.monsterHp)} / ${formatNum(save.monsterMaxHp)}`;
  ui.monsterReward.textContent = `+${formatNum(getGoldReward(save.floor))} 🪙`;

  ui.floorPrevBtn.disabled = save.floor <= 1;
  ui.floorNextBtn.disabled = save.floor >= save.maxFloor;
}

function renderHUD() {
  ui.goldVal.textContent = formatNum(save.gold);
  ui.muteBtn.textContent = audio.muted ? "🔇" : "🔊";

  const showShards = save.shards > 0 || save.totalAscensions > 0 || save.maxFloor >= 10;
  ui.shardsPill.style.display = showShards ? "flex" : "none";
  ui.shardsVal.textContent = formatNum(save.shards);

  // Постепенное раскрытие вкладок (инкрементальное «что же дальше?»)
  ui.tabAltar.style.display = save.maxFloor >= 2 || save.totalGoldEarned >= 12 ? "flex" : "none";
  ui.tabAscend.style.display = save.maxFloor >= 10 || save.totalAscensions > 0 ? "flex" : "none";

  // Индикаторы доступных покупок
  ui.dotForge.style.display = canAffordForge() ? "block" : "none";
  ui.dotAltar.style.display = canAffordAltar() ? "block" : "none";
  ui.dotAscend.style.display = getPendingShards() > 0 ? "block" : "none";

  // Кнопка автоброска
  const hasAuto = (save.altar.auto_roll || 0) > 0;
  ui.autoBtn.style.display = hasAuto ? "flex" : "none";
  ui.autoBtn.classList.toggle("on", hasAuto && save.autoEnabled);
  ui.autoBtn.textContent = save.autoEnabled ? "АВТО: ВКЛ" : "АВТО: ВЫКЛ";

  ui.rollBtn.disabled = isRolling;
  ui.rollBtn.textContent = isRolling ? "БРОСОК..." : "БРОСИТЬ";

  renderMonster();
  if (activeDrawer) renderDrawerContent();
}

// --- ВЫДВИЖНАЯ ПАНЕЛЬ (КУЗНИЦА / АЛТАРЬ / РАЗЛОМ) ---
function openDrawer(tab) {
  audio.unlock();
  audio.haptic("light");
  if (activeDrawer === tab) {
    closeDrawer();
    return;
  }
  activeDrawer = tab;
  ui.tabForge.classList.toggle("active", tab === "forge");
  ui.tabAltar.classList.toggle("active", tab === "altar");
  ui.tabAscend.classList.toggle("active", tab === "ascend");
  renderDrawerContent();
  ui.drawer.classList.add("open");
}

function closeDrawer() {
  activeDrawer = null;
  ui.tabForge.classList.remove("active");
  ui.tabAltar.classList.remove("active");
  ui.tabAscend.classList.remove("active");
  ui.drawer.classList.remove("open");
}

function renderDrawerContent() {
  if (activeDrawer === "forge") {
    ui.drawerTitle.textContent = `КУЗНИЦА КОСТЕЙ (${save.dice.length}/${MAX_DICE})`;
    let html = "";

    // Купить новый слот кости
    if (save.dice.length < MAX_DICE) {
      const slotCost = getNextSlotCost();
      const canBuy = save.gold >= slotCost;
      html += `
        <div class="upg-row highlight">
          <div class="upg-info">
            <div class="upg-title">+ Новая кость (d4 • Дуб)</div>
            <div class="upg-desc">Больше костей на столе — больше урона и комбо!</div>
          </div>
          <button class="buy-btn" data-act="buy_slot" ${canBuy ? "" : "disabled"}>${formatNum(slotCost)} 🪙</button>
        </div>
      `;
    }

    // Список костей игрока с прямыми кнопками Огранки (грани) и Перековки (материал)
    save.dice.forEach((d, idx) => {
      const dm = DICE_META[d.type];
      const mm = MATERIAL_META[d.material];

      const fIdx = DICE_TYPES.indexOf(d.type);
      const nextFaceKey = fIdx < DICE_TYPES.length - 1 ? DICE_TYPES[fIdx + 1] : null;
      const evCost = getEvolveCost(d);

      const mIdx = MATERIAL_ORDER.indexOf(d.material);
      const nextMatKey = mIdx < MATERIAL_ORDER.length - 1 ? MATERIAL_ORDER[mIdx + 1] : null;
      const rfCost = getReforgeCost(d);

      let evBtnHtml = `<button class="mini-buy" disabled>МАКС</button>`;
      if (nextFaceKey) {
        if (evCost === null) {
          evBtnHtml = `<button class="mini-buy" disabled>Нужен Разлом</button>`;
        } else {
          evBtnHtml = `<button class="mini-buy" data-act="evolve" data-id="${d.id}" ${save.gold >= evCost ? "" : "disabled"}>
            → ${DICE_META[nextFaceKey].label} <span>${formatNum(evCost)} 🪙</span>
          </button>`;
        }
      }

      let rfBtnHtml = `<button class="mini-buy" disabled>МАКС</button>`;
      if (nextMatKey) {
        rfBtnHtml = `<button class="mini-buy" data-act="reforge" data-id="${d.id}" ${save.gold >= rfCost ? "" : "disabled"}>
          → ${MATERIAL_META[nextMatKey].name} <span>${formatNum(rfCost)} 🪙</span>
        </button>`;
      }

      html += `
        <div class="die-card">
          <div class="die-card-head">
            <span class="die-dot" style="background:${mm.swatch}"></span>
            <b>#${idx + 1} ${dm.label} • ${mm.name}</b>
            <span class="die-sub">${mm.bonusShort}</span>
          </div>
          <div class="die-card-btns">
            ${evBtnHtml}
            ${rfBtnHtml}
          </div>
        </div>
      `;
    });

    ui.drawerBody.innerHTML = html;
  } else if (activeDrawer === "altar") {
    ui.drawerTitle.textContent = "АЛТАРЬ УСИЛЕНИЙ";
    ui.drawerBody.innerHTML = ALTAR_UPGRADES.map((u) => {
      const lvl = save.altar[u.id] || 0;
      const maxed = lvl >= u.maxLvl;
      const cost = getAltarCost(u, lvl);
      const canBuy = !maxed && save.gold >= cost;
      return `
        <div class="upg-row">
          <div class="upg-info">
            <div class="upg-title" style="color:${u.accent}">${u.name} <span class="lvl-tag">ур. ${lvl}/${u.maxLvl}</span></div>
            <div class="upg-desc">${u.desc(lvl)}</div>
          </div>
          <button class="buy-btn" data-act="altar" data-id="${u.id}" ${canBuy ? "" : "disabled"}>
            ${maxed ? "МАКС" : formatNum(cost) + " 🪙"}
          </button>
        </div>
      `;
    }).join("");
  } else if (activeDrawer === "ascend") {
    ui.drawerTitle.textContent = "АСТРАЛЬНЫЙ РАЗЛОМ";
    const pending = getPendingShards();
    let html = `
      <div class="ascend-box">
        <div class="ascend-info">
          Сбросить этаж, золото и кости, чтобы получить <b>+${formatNum(pending)} ✦ Осколков Грани</b>.
          Осколки навсегда умножают силу всех будущих забегов.
        </div>
        <button class="ascend-btn" data-act="do_ascend" ${pending > 0 ? "" : "disabled"}>
          ${pending > 0 ? `ВОЗНЕСТИСЬ (+${formatNum(pending)} ✦)` : "Дойди до 10 этажа"}
        </button>
      </div>
    `;

    html += ASCEND_UPGRADES.map((u) => {
      const lvl = save.ascend[u.id] || 0;
      const maxed = lvl >= u.maxLvl;
      const cost = getAscendCost(u, lvl);
      const canBuy = !maxed && save.shards >= cost;
      return `
        <div class="upg-row">
          <div class="upg-info">
            <div class="upg-title" style="color:#d8b4fe">${u.name} <span class="lvl-tag">${lvl}/${u.maxLvl}</span></div>
            <div class="upg-desc">${u.desc(lvl)}</div>
          </div>
          <button class="buy-btn shard-btn" data-act="asc_upg" data-id="${u.id}" ${canBuy ? "" : "disabled"}>
            ${maxed ? "МАКС" : formatNum(cost) + " ✦"}
          </button>
        </div>
      `;
    }).join("");

    ui.drawerBody.innerHTML = html;
  }
}

ui.drawerBody.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-act]");
  if (!btn || btn.disabled) return;
  audio.unlock();
  const act = btn.dataset.act;

  if (act === "buy_slot") {
    const cost = getNextSlotCost();
    if (save.gold < cost || save.dice.length >= MAX_DICE) return;
    save.gold -= cost;
    save.dice.push({ id: save.nextDieId++, type: "d4", material: "wood" });
    audio.playUpgrade();
    tray.setDicePool(save.dice);
    storage.save(save);
    renderHUD();
  } else if (act === "evolve") {
    const die = save.dice.find((d) => String(d.id) === btn.dataset.id);
    if (!die) return;
    const cost = getEvolveCost(die);
    if (cost === null || save.gold < cost) return;
    save.gold -= cost;
    const nextType = DICE_TYPES[DICE_TYPES.indexOf(die.type) + 1];
    die.type = nextType;
    if (nextType === "d36" || nextType === "d64") audio.playAscend();
    else audio.playUpgrade();
    tray.setDicePool(save.dice);
    storage.save(save);
    renderHUD();
  } else if (act === "reforge") {
    const die = save.dice.find((d) => String(d.id) === btn.dataset.id);
    if (!die) return;
    const cost = getReforgeCost(die);
    if (save.gold < cost) return;
    save.gold -= cost;
    die.material = MATERIAL_ORDER[MATERIAL_ORDER.indexOf(die.material) + 1];
    audio.playUpgrade();
    tray.setDicePool(save.dice);
    storage.save(save);
    renderHUD();
  } else if (act === "altar") {
    const upg = ALTAR_UPGRADES.find((u) => u.id === btn.dataset.id);
    if (!upg) return;
    const lvl = save.altar[upg.id] || 0;
    const cost = getAltarCost(upg, lvl);
    if (lvl >= upg.maxLvl || save.gold < cost) return;
    save.gold -= cost;
    save.altar[upg.id] = lvl + 1;
    audio.playUpgrade();
    storage.save(save);
    renderHUD();
    scheduleAutoRoll();
  } else if (act === "asc_upg") {
    const upg = ASCEND_UPGRADES.find((u) => u.id === btn.dataset.id);
    if (!upg) return;
    const lvl = save.ascend[upg.id] || 0;
    const cost = getAscendCost(upg, lvl);
    if (lvl >= upg.maxLvl || save.shards < cost) return;
    save.shards -= cost;
    save.ascend[upg.id] = lvl + 1;
    audio.playAscend();
    storage.save(save);
    renderHUD();
  } else if (act === "do_ascend") {
    const gain = getPendingShards();
    if (gain <= 0) return;
    audio.playAscend();
    const keepShards = save.shards + gain;
    const keepAscend = { ...save.ascend };
    const keepTotalAsc = (save.totalAscensions || 0) + 1;
    const keepMuted = save.muted;

    save = createInitialSave();
    save.shards = keepShards;
    save.ascend = keepAscend;
    save.totalAscensions = keepTotalAsc;
    save.muted = keepMuted;

    lastRealmId = -1;
    syncRealm();
    tray.setDicePool(save.dice);
    tray.celebrateBurst();
    storage.save(save);
    renderHUD();
    showToast(`Вознесение! Получено +${formatNum(gain)} ✦ Осколков`, 3000);
  }
});

// --- БОЕВОЙ ЦИКЛ И АВТОБРОСОК ---
function triggerRoll(dirX, dirZ, power, isAuto = false) {
  if (isRolling) return;
  clearTimeout(autoTimer);
  if (!isAuto && ui.swipeHint) ui.swipeHint.style.opacity = "0";
  isRolling = true;
  renderHUD();
  tray.throwDice(dirX, dirZ, power, isAuto);
}

function scheduleAutoRoll() {
  clearTimeout(autoTimer);
  const lvl = save.altar.auto_roll || 0;
  if (lvl <= 0 || !save.autoEnabled || isRolling) return;
  const delayMs = Math.max(700, Math.round((2.8 - (lvl - 1) * 0.32) * 1000));
  autoTimer = setTimeout(() => {
    if (!isRolling && save.autoEnabled && (save.altar.auto_roll || 0) > 0) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      triggerRoll(Math.cos(a), Math.sin(a), 0.95, true);
    }
  }, delayMs);
}

function handleRollComplete(payload) {
  isRolling = false;
  const res = evaluateDamage(payload);

  tray.showBadges(payload.dice);
  if (res.hasCrit || res.runeCount > 0) {
    tray.pulseRune(res.hasCrit ? 1.45 : 0.95);
  }

  // Удар по монстру
  save.monsterHp = Math.max(0, save.monsterHp - res.damage);
  audio.playHit(res.hasCrit);

  ui.monsterCard.classList.remove("hit");
  void ui.monsterCard.offsetWidth;
  ui.monsterCard.classList.add("hit");

  const tagHint = res.tags.length > 0 ? ` (${res.tags[0]})` : "";
  spawnFloatingDamage(`-${formatNum(res.damage)}${tagHint}`, res.hasCrit, false);

  if (save.monsterHp <= 0) {
    const mon = getMonsterForFloor(save.floor);
    const goldGain = getGoldReward(save.floor);
    save.gold += goldGain;
    save.totalGoldEarned += goldGain;
    audio.playKill(mon.isBoss);
    if (mon.isBoss) tray.celebrateBurst();

    setTimeout(() => {
      spawnFloatingDamage(`+${formatNum(goldGain)} 🪙`, false, true);
    }, 140);

    // Продвижение по этажам (3 обычных монстра или 1 Босс -> следующий этаж)
    if (mon.isBoss) {
      save.floor += 1;
      save.killsOnFloor = 0;
      if (save.floor > save.maxFloor) save.maxFloor = save.floor;
      showToast(`Босс повержен! Открыт Этаж ${save.floor}`, 2400);
    } else {
      save.killsOnFloor += 1;
      if (save.killsOnFloor >= 3) {
        save.floor += 1;
        save.killsOnFloor = 0;
        if (save.floor > save.maxFloor) save.maxFloor = save.floor;
      }
    }

    const nextMon = getMonsterForFloor(save.floor);
    save.monsterHp = nextMon.hp;
    save.monsterMaxHp = nextMon.hp;
    syncRealm();
  }

  storage.save(save);
  renderHUD();
  scheduleAutoRoll();
}

// --- ИНИЦИАЛИЗАЦИЯ 3D-ДВИЖКА ---
const tray = new TrayEngine({
  container: document.getElementById("canvas-wrap"),
  labelsLayer: document.getElementById("labels-layer"),
  audio,
  canInteract: () => !isRolling,
  onSwipeThrow: (nx, ny, spd) => triggerRoll(nx, ny, spd, false),
  onRollComplete: (payload) => handleRollComplete(payload)
});

// --- КНОПКИ ---
ui.rollBtn.addEventListener("click", () => {
  audio.unlock();
  const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
  triggerRoll(Math.cos(a), Math.sin(a), 1.0, false);
});

ui.autoBtn.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  save.autoEnabled = !save.autoEnabled;
  storage.save(save);
  renderHUD();
  if (save.autoEnabled) scheduleAutoRoll();
  else clearTimeout(autoTimer);
});

ui.floorPrevBtn.addEventListener("click", () => {
  if (save.floor <= 1) return;
  audio.unlock();
  audio.haptic("light");
  save.floor -= 1;
  save.killsOnFloor = 0;
  const mon = getMonsterForFloor(save.floor);
  save.monsterHp = mon.hp;
  save.monsterMaxHp = mon.hp;
  syncRealm();
  storage.save(save);
  renderHUD();
});

ui.floorNextBtn.addEventListener("click", () => {
  if (save.floor >= save.maxFloor) return;
  audio.unlock();
  audio.haptic("light");
  save.floor += 1;
  save.killsOnFloor = 0;
  const mon = getMonsterForFloor(save.floor);
  save.monsterHp = mon.hp;
  save.monsterMaxHp = mon.hp;
  syncRealm();
  storage.save(save);
  renderHUD();
});

ui.tabForge.addEventListener("click", () => openDrawer("forge"));
ui.tabAltar.addEventListener("click", () => openDrawer("altar"));
ui.tabAscend.addEventListener("click", () => openDrawer("ascend"));
ui.drawerClose.addEventListener("click", closeDrawer);

ui.muteBtn.addEventListener("click", () => {
  audio.unlock();
  save.muted = audio.toggleMute();
  storage.save(save);
  renderHUD();
});

ui.helpBtn.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  ui.helpModal.classList.add("open");
});
ui.helpClose.addEventListener("click", () => ui.helpModal.classList.remove("open"));
ui.helpModal.addEventListener("click", (e) => {
  if (e.target === ui.helpModal) ui.helpModal.classList.remove("open");
});

// --- СТАРТ И ОФЛАЙН-НАГРАДА ---
syncRealm();
tray.setDicePool(save.dice);
renderHUD();
scheduleAutoRoll();

if (save.savedAt && (save.altar.auto_roll || 0) > 0) {
  const awaySec = Math.min(3600 * 4, Math.floor((Date.now() - save.savedAt) / 1000));
  if (awaySec >= 60) {
    const offlineGold = Math.round((awaySec / 12) * getGoldReward(save.floor) * 0.35);
    if (offlineGold > 0) {
      save.gold += offlineGold;
      save.totalGoldEarned += offlineGold;
      storage.save(save);
      renderHUD();
      showToast(`Голем добыл пока вас не было: +${formatNum(offlineGold)} 🪙`, 3200);
    }
  }
}

storage.loadCloud().then((cloud) => {
  if (cloud && cloud.totalGoldEarned > save.totalGoldEarned) {
    save = normalizeSave(cloud);
    syncRealm();
    tray.setDicePool(save.dice);
    renderHUD();
    scheduleAutoRoll();
  }
});
