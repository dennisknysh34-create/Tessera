import { AudioEngine } from "./audio.js?v=5";
import { StorageManager } from "./storage.js?v=5";
import { TrayEngine } from "./trayEngine.js?v=5";
import {
  MAX_DICE,
  MAX_RELICS,
  FINAL_BOSS_ROUND,
  DICE_TYPES,
  DICE_META,
  MATERIAL_ORDER,
  MATERIAL_META,
  RELICS,
  RELIC_BY_ID,
  getRealmForRound,
  getRoundTarget,
  isRelicEligible,
  renderIconSvg
} from "./content.js?v=5";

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
  if (num < 1e18) return (num / 1e15).toFixed(2).replace(/\.?0+$/, "") + "Qa";
  return num.toExponential(2);
}

function createFreshRun() {
  return {
    round: 1,
    target: getRoundTarget(1),
    roundScore: 0,
    runScore: 0,
    bestRollInRun: 0,
    maxRolls: 4,
    rollsLeft: 4,
    rollIndexInRound: 0,
    flatBaseBonus: 0,
    flatMultBonus: 0,
    upgradesTaken: 0,
    totalCrits: 0,
    savedRollsStacks: 0,
    max5D: 0,
    victoryClaimed: false,
    forgeRerollsLeft: 1,
    nextDieId: 4,
    phase: "PLAY", // "PLAY" | "BOSS_CHEST" | "FORGE" | "VICTORY"
    relics: [],
    dice: [
      { id: 1, type: "d4", material: "wood" },
      { id: 2, type: "d4", material: "wood" },
      { id: 3, type: "d6", material: "wood" }
    ]
  };
}

function normalizeRun(raw) {
  if (!raw || !Array.isArray(raw.dice) || raw.dice.length === 0) return createFreshRun();
  const base = createFreshRun();
  return {
    ...base,
    ...raw,
    relics: Array.isArray(raw.relics) ? raw.relics.filter((id) => !!RELIC_BY_ID[id]) : [],
    dice: raw.dice.filter((d) => d && DICE_META[d.type] && MATERIAL_META[d.material])
  };
}

// --- ПОДСЧЁТ БРОСКА (ИДЕНТИЧЕН ОТКАЛИБРОВАННОЙ МОДЕЛИ МОНТЕ-КАРЛО) ---
function evaluateRoll(payload, run, realm) {
  const results = payload.dice;
  const wallHits = payload.wallHits || 0;
  const diceHits = payload.diceHits || 0;
  const relics = new Set(run.relics);
  const biome = realm.id;

  let base = run.flatBaseBonus || 0;
  let addMult = 1.0 + (run.flatMultBonus || 0);
  let xMult = 1.0;

  const tags = [];

  if (relics.has("master_anvil") && run.upgradesTaken > 0) {
    base += run.upgradesTaken * 5;
  }
  if (relics.has("heavy_clash") && diceHits > 0) {
    const clashAdd = diceHits * 4;
    base += clashAdd;
    tags.push({ text: `УДАР КОСТЕЙ +${clashAdd}`, cls: "tag-relic" });
  }
  if (relics.has("greed_bank") && run.round > 1) {
    addMult += (run.round - 1) * 0.55;
  }
  if (relics.has("crit_eater") && run.totalCrits > 0) {
    addMult += run.totalCrits * 0.25;
  }
  if (relics.has("crowd_echo") && results.length > 3) {
    addMult += (results.length - 3) * 0.55;
  }
  if (relics.has("ricochet") && wallHits > 0) {
    const ric = Math.min(2.4, wallHits * 0.15);
    addMult += ric;
    tags.push({ text: `РИКОШЕТ +${ric.toFixed(2).replace(/\.?0+$/, "")}`, cls: "tag-relic" });
  }
  if (relics.has("time_shard") && run.savedRollsStacks > 0) {
    const tMul = Math.pow(1.18, Math.min(run.savedRollsStacks, 20));
    xMult *= tMul;
    tags.push({ text: `ВРЕМЯ ×${tMul.toFixed(2).replace(/\.?0+$/, "")}`, cls: "tag-relic" });
  }

  let runeMult = biome >= 3 || relics.has("rune_magnet") ? 2.0 : 1.5;
  if (biome >= 3 && relics.has("rune_magnet")) runeMult = 2.5;

  let critCount = 0;
  let runeCount = 0;
  let heatCount = 0;
  let oneCount = 0;
  let hyper4D = 0;
  let hyper5D = 0;
  let bronzeCount = 0;
  let rubyCount = 0;
  let obsidianCount = 0;
  let aetherCount = 0;

  const matSet = new Set();
  const valueFreq = new Map();
  const uniqueVals = new Set();
  const vals = [];

  results.forEach((r) => {
    let val = r.value;
    const nearCrit = relics.has("near_crit") && r.value === r.maxVal - 1 && r.maxVal >= 4;
    if (nearCrit) r.isCrit = true;

    if (r.type === "d64") {
      hyper5D++;
      if (val > run.max5D) run.max5D = val;
      val += Math.floor(run.max5D * 0.6);
      xMult *= 1.85;
    } else if (r.type === "d36") {
      hyper4D++;
      xMult *= r.inRune ? 1.75 : 1.45;
    }

    if (biome === 2 && r.wallHit) {
      val = Math.ceil(val * 1.3);
      r.wallHeated = true;
      heatCount++;
    }

    if (r.inRune) {
      val = Math.ceil(val * runeMult);
      runeCount++;
    }

    base += val;

    if (r.isCrit) critCount++;
    if (r.value === 1 && relics.has("bless_one")) {
      r.blessedOne = true;
      base += 12;
      addMult += 1.6;
      oneCount++;
    }

    const mat = r.material;
    matSet.add(mat);
    if (mat === "bronze") {
      bronzeCount++;
      base += relics.has("forge_hearth") ? 9 : 4;
      addMult += 0.3;
      if (relics.has("forge_hearth")) xMult *= 1.22;
    } else if (mat === "ruby") {
      rubyCount++;
      addMult += 0.9;
      if (r.isCrit) addMult += 0.6;
      if (relics.has("gem_heart")) xMult *= 1.3;
    } else if (mat === "obsidian") {
      obsidianCount++;
      xMult *= relics.has("kintsugi") ? 1.75 : 1.48;
    } else if (mat === "aether") {
      aetherCount++;
      xMult *= 2.0;
    }

    if (relics.has("dim_prism") && r.maxVal >= 12) {
      xMult *= 1.38;
    }

    valueFreq.set(r.value, (valueFreq.get(r.value) || 0) + 1);
    uniqueVals.add(r.value);
    vals.push(r.value);
  });

  run.totalCrits += critCount;

  if (hyper5D > 0) tags.push({ text: "5D СИНГУЛЯРНОСТЬ", cls: "tag-hyper" });
  else if (hyper4D > 0) tags.push({ text: "4D ЭХО", cls: "tag-hyper" });

  if (heatCount > 0) {
    tags.push({ text: heatCount > 1 ? `🔥 КУЗНЯ ×${heatCount}` : "🔥 ЖАР +30%", cls: "tag-mat" });
  }
  if (runeCount > 0) {
    const rLabel = runeMult >= 2 ? `×${runeMult}` : "+50%";
    tags.push({ text: runeCount > 1 ? `✦ РУНА ${rLabel} (${runeCount})` : `✦ РУНА ${rLabel}`, cls: "tag-rune" });
  }
  if (relics.has("rune_resonance") && runeCount > 0) {
    xMult *= Math.pow(1.3, runeCount);
  }
  if (oneCount > 0) {
    tags.push({ text: `БЛАГО ЕДИНИЦЫ ×${oneCount}`, cls: "tag-relic" });
  }
  if (critCount > 0) {
    if (relics.has("nat_luck")) {
      const cm = Math.pow(1.6, critCount);
      xMult *= cm;
      tags.push({ text: `★ КРИТ ×${cm.toFixed(2).replace(/\.?0+$/, "")}`, cls: "tag-crit" });
    } else {
      const cb = critCount * 0.65;
      addMult += cb;
      tags.push({ text: `★ КРИТ +${cb.toFixed(2).replace(/\.?0+$/, "")}`, cls: "tag-crit" });
    }
  }

  // Совпадения
  const counts = [...valueFreq.values()].sort((a, b) => b - a);
  const top = counts[0] || 0;
  const second = counts[1] || 0;
  if (top >= 4) {
    addMult += 4.0;
    if (relics.has("triple_seal")) xMult *= 2.0;
    tags.push({ text: `КАРЕ (${top})`, cls: "tag-combo" });
  } else if (top === 3 && second >= 2) {
    addMult += 3.0;
    if (relics.has("triple_seal")) xMult *= 2.0;
    tags.push({ text: "ФУЛЛ-ХАУС", cls: "tag-combo" });
  } else if (top === 3) {
    addMult += 1.8;
    if (relics.has("triple_seal")) xMult *= 2.0;
    tags.push({ text: "ТРОЙКА", cls: "tag-combo" });
  } else if (top === 2 && second === 2) {
    addMult += relics.has("mirror_pair") ? 3.8 : 1.4;
    tags.push({ text: "ДВЕ ПАРЫ", cls: "tag-combo" });
  } else if (top === 2) {
    addMult += relics.has("mirror_pair") ? 1.95 : 0.65;
    tags.push({ text: "ПАРА", cls: "tag-combo" });
  }

  // Лесенки / Стриты
  const sortedU = [...uniqueVals].sort((a, b) => a - b);
  let longestSeq = 1;
  let curSeq = 1;
  for (let i = 1; i < sortedU.length; i++) {
    if (sortedU[i] === sortedU[i - 1] + 1) {
      curSeq++;
      if (curSeq > longestSeq) longestSeq = curSeq;
    } else {
      curSeq = 1;
    }
  }
  if (longestSeq >= 5) {
    addMult += 4.0;
    if (relics.has("sky_ladder")) xMult *= 2.2;
    tags.push({ text: `СТРИТ ${longestSeq}`, cls: "tag-combo" });
  } else if (longestSeq === 4) {
    addMult += 2.5;
    if (relics.has("sky_ladder")) xMult *= 2.2;
    tags.push({ text: "СТРИТ 4", cls: "tag-combo" });
  } else if (longestSeq === 3) {
    addMult += 1.2;
    if (relics.has("sky_ladder")) xMult *= 2.2;
    tags.push({ text: "ЛЕСЕНКА", cls: "tag-combo" });
  }

  if (relics.has("alloy") && matSet.size >= 3) {
    xMult *= 1.9;
    tags.push({ text: "СПЛАВ ×1.9", cls: "tag-relic" });
  }
  if (relics.has("rogue_clover") && run.rollIndexInRound === 0) {
    xMult *= 1.75;
    tags.push({ text: "КЛЕВЕР ×1.75", cls: "tag-relic" });
  }
  if (relics.has("last_chance") && run.rollsLeft === 0) {
    xMult *= 2.6;
    tags.push({ text: "ПОСЛЕДНИЙ ×2.6", cls: "tag-crit" });
  }
  if (relics.has("parity_harmony") && vals.length >= 3) {
    const allEven = vals.every((v) => v % 2 === 0);
    const allOdd = vals.every((v) => v % 2 === 1);
    if (allEven || allOdd) {
      xMult *= 2.6;
      tags.push({ text: "ГАРМОНИЯ ×2.6", cls: "tag-relic" });
    }
  }

  if (aetherCount > 0) tags.push({ text: `ЭФИР ×${aetherCount}`, cls: "tag-hyper" });
  else if (obsidianCount > 0) tags.push({ text: `ОБСИДИАН ×${obsidianCount}`, cls: "tag-mat" });
  else if (rubyCount > 0 || bronzeCount > 0) {
    const matAdd = bronzeCount * 0.3 + rubyCount * 0.9;
    tags.push({ text: `КОВКА +${matAdd.toFixed(1)}`, cls: "tag-mat" });
  }

  let totalMult = addMult * xMult;
  if (relics.has("supernova") && totalMult >= 10.0) {
    totalMult *= 2.0;
    tags.push({ text: "СВЕРХНОВАЯ ×2", cls: "tag-hyper" });
  }

  totalMult = Math.round(totalMult * 100) / 100;
  const total = Math.round(base * totalMult);

  return {
    base,
    mult: totalMult,
    total,
    tags,
    hasCrit: critCount > 0,
    runeCount,
    comboCount: tags.length,
    bigMult: totalMult >= 8
  };
}

// --- ГЕНЕРАТОР КАРТ КУЗНИЦЫ И СУНДУКОВ БОССОВ ---
function pickRandomSubset(arr, n) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

function makeRelicCard(relic) {
  return {
    kind: "relic",
    badge: relic.rarity === "epic" ? "ЭПИЧ. РЕЛИКВИЯ" : relic.rarity === "rare" ? "РЕДКАЯ РЕЛИКВИЯ" : "РЕЛИКВИЯ",
    title: relic.name,
    desc: relic.desc,
    accent: relic.color,
    icon: relic.icon,
    apply: (r) => {
      if (!r.relics.includes(relic.id)) {
        r.relics.push(relic.id);
        if (relic.id === "time_shard") {
          r.maxRolls = Math.min(6, r.maxRolls + 1);
        }
      }
      registerDiscovery(null, null, relic.id);
    }
  };
}

function generateBossChestOptions(run) {
  const eligible = RELICS.filter((rel) => isRelicEligible(rel.id, run));
  if (eligible.length === 0) return generateForgeOptions(run);
  return pickRandomSubset(eligible, Math.min(3, eligible.length)).map(makeRelicCard);
}

function generateForgeOptions(run) {
  const opts = [];

  // Слот 1: Прорыв измерения (4D / 5D) или Реликвия
  const has4D = run.dice.some((d) => d.type === "d36");
  const has5D = run.dice.some((d) => d.type === "d64");

  if (run.round >= 7 && !has4D) {
    const bestDie = [...run.dice].sort((a, b) => DICE_TYPES.indexOf(b.type) - DICE_TYPES.indexOf(a.type))[0];
    opts.push({
      kind: "ascend",
      badge: "ПРОРЫВ ИЗМЕРЕНИЯ",
      title: `${DICE_META[bestDie.type].label} → 4D Тессеракт`,
      desc: DICE_META.d36.special,
      accent: "#67e8f9",
      icon: "prism",
      apply: (r) => {
        const d = r.dice.find((x) => x.id === bestDie.id);
        if (d) d.type = "d36";
        registerDiscovery("d36", null, null);
      }
    });
  } else if (run.round >= 10 && has4D && !has5D) {
    const die4D = run.dice.find((d) => d.type === "d36");
    opts.push({
      kind: "ascend",
      badge: "ЗА ПРЕДЕЛОМ",
      title: "4D → 5D Сингулярность",
      desc: DICE_META.d64.special,
      accent: "#e879f9",
      icon: "nova",
      apply: (r) => {
        const d = r.dice.find((x) => x.id === die4D.id);
        if (d) d.type = "d64";
        registerDiscovery("d64", null, null);
      }
    });
  } else if (run.relics.length < MAX_RELICS) {
    const eligible = RELICS.filter((rel) => isRelicEligible(rel.id, run));
    if (eligible.length > 0) {
      const picked = eligible[Math.floor(Math.random() * eligible.length)];
      opts.push(makeRelicCard(picked));
    }
  }

  // Слот 2: Новая кость или Огранка сразу до 2 костей
  const maxStdIdx = 5; // d20
  const evolvable = run.dice
    .filter((d) => DICE_TYPES.indexOf(d.type) < maxStdIdx)
    .sort((a, b) => DICE_TYPES.indexOf(a.type) - DICE_TYPES.indexOf(b.type));

  if (run.dice.length < MAX_DICE && (run.dice.length < 5 || Math.random() < 0.44 || evolvable.length === 0)) {
    const nt = run.round >= 8 ? "d10" : run.round >= 5 ? "d8" : "d6";
    const nm = run.round >= 7 ? "ruby" : run.round >= 4 ? "bronze" : "wood";
    opts.push({
      kind: "add_die",
      badge: "ПОПОЛНЕНИЕ",
      title: `Новая кость ${nt} (${MATERIAL_META[nm].name})`,
      desc: `Больше костей в мешочке — чаще пары, стриты и столкновения.`,
      accent: "#6ee7b7",
      icon: "plus",
      apply: (r) => {
        r.dice.push({ id: r.nextDieId++, type: nt, material: nm });
        registerDiscovery(nt, nm, null);
      }
    });
  } else if (evolvable.length > 0) {
    const targets = evolvable.slice(0, 2);
    const labelStr = targets
      .map((t) => `${t.type}→${DICE_TYPES[DICE_TYPES.indexOf(t.type) + 1]}`)
      .join(" и ");
    opts.push({
      kind: "evolve",
      badge: targets.length > 1 ? "ДВОЙНАЯ ОГРАНКА" : "ОГРАНКА",
      title: labelStr,
      desc: "Увеличивает число граней, максимум и силу натуральных критов.",
      accent: "#f3d27a",
      icon: "poly",
      apply: (r) => {
        targets.forEach((t) => {
          const d = r.dice.find((x) => x.id === t.id);
          if (d) {
            const idx = DICE_TYPES.indexOf(d.type);
            if (idx < maxStdIdx) {
              d.type = DICE_TYPES[idx + 1];
              registerDiscovery(d.type, null, null);
            }
          }
        });
      }
    });
  }

  // Слот 3: Перековка материала (до 2 костей или прорыв в Обсидиан/Эфир)
  const maxMatIdx = run.round < 6 ? 3 : 4;
  const reforgeable = run.dice.filter((d) => MATERIAL_ORDER.indexOf(d.material) < maxMatIdx);
  if (reforgeable.length > 0) {
    let targets;
    if (run.round >= 5 && Math.random() < 0.55) {
      targets = [...reforgeable]
        .sort((a, b) => MATERIAL_ORDER.indexOf(b.material) - MATERIAL_ORDER.indexOf(a.material))
        .slice(0, 1);
    } else {
      targets = [...reforgeable]
        .sort((a, b) => MATERIAL_ORDER.indexOf(a.material) - MATERIAL_ORDER.indexOf(b.material))
        .slice(0, 2);
    }
    const nextMatKey = MATERIAL_ORDER[MATERIAL_ORDER.indexOf(targets[0].material) + 1];
    const nextMat = MATERIAL_META[nextMatKey];
    const titleStr =
      targets.length > 1
        ? `Перековать 2 кости (в ${nextMat.name})`
        : `${DICE_META[targets[0].type].label} в ${nextMat.name}`;

    opts.push({
      kind: "reforge",
      badge: "ПЕРЕКОВКА",
      title: titleStr,
      desc: nextMat.bonusDesc,
      accent: nextMat.swatch === "#1c1c29" ? "#ffd86e" : nextMat.swatch,
      icon: "anvil",
      apply: (r) => {
        targets.forEach((t) => {
          const d = r.dice.find((x) => x.id === t.id);
          if (d) {
            const idx = MATERIAL_ORDER.indexOf(d.material);
            if (idx < maxMatIdx) {
              d.material = MATERIAL_ORDER[idx + 1];
              registerDiscovery(null, d.material, null);
            }
          }
        });
      }
    });
  }

  // Запасные карты, если все слоты полные
  while (opts.length < 3) {
    if (opts.every((o) => o.kind !== "mult_up")) {
      opts.push({
        kind: "mult_up",
        badge: "АЛХИМИЯ",
        title: "+0.75 к множителю",
        desc: "Постоянное усиление каждого броска до конца забега.",
        accent: "#c4b5fd",
        icon: "rune",
        apply: (r) => {
          r.flatMultBonus = Math.round(((r.flatMultBonus || 0) + 0.75) * 100) / 100;
        }
      });
    } else {
      const baseGain = 6 + run.round * 2;
      opts.push({
        kind: "base_up",
        badge: "РЕЗОНАНС",
        title: `+${baseGain} к базе броска`,
        desc: "Постоянная прибавка к базовым очкам каждого броска.",
        accent: "#7dd3fc",
        icon: "spark",
        apply: (r) => {
          r.flatBaseBonus = (r.flatBaseBonus || 0) + baseGain;
        }
      });
    }
  }

  return opts.slice(0, 3);
}

// --- СОСТОЯНИЕ И DOM ---
const audio = new AudioEngine();
const storage = new StorageManager();

let profile = storage.loadLocalProfile();
audio.setMuted(profile.muted);

let run = normalizeRun(storage.loadLocalRun());
let state = run.phase === "PLAY" ? "IDLE" : run.phase;
let sessionToken = 0;
let bannerTimer = null;
let toastTimer = null;
let displayedRoundScore = run.roundScore || 0;
let lastRenderedRealmId = -1;

function registerDiscovery(dieType, matKey, relicId) {
  let changed = false;
  if (dieType && !profile.discoveredDice.includes(dieType)) {
    profile.discoveredDice.push(dieType);
    changed = true;
  }
  if (matKey && !profile.discoveredMats.includes(matKey)) {
    profile.discoveredMats.push(matKey);
    changed = true;
  }
  if (relicId && !profile.discoveredRelics.includes(relicId)) {
    profile.discoveredRelics.push(relicId);
    changed = true;
  }
  if (changed) storage.saveProfile(profile);
}

const ui = {
  roundNum: document.getElementById("round-num"),
  realmBadge: document.getElementById("realm-badge"),
  bossPill: document.getElementById("boss-pill"),
  codexBtn: document.getElementById("codex-btn"),
  muteBtn: document.getElementById("mute-btn"),
  restartBtn: document.getElementById("restart-btn"),
  progressFill: document.getElementById("progress-fill"),
  scoreNow: document.getElementById("score-now"),
  scoreTarget: document.getElementById("score-target"),
  runScoreVal: document.getElementById("run-score-val"),
  relicStrip: document.getElementById("relic-strip"),
  rollBanner: document.getElementById("roll-banner"),
  infoToast: document.getElementById("info-toast"),
  swipeHint: document.getElementById("swipe-hint"),
  pouchRow: document.getElementById("pouch-row"),
  rollsPips: document.getElementById("rolls-pips"),
  rollBtn: document.getElementById("roll-btn"),
  forgeModal: document.getElementById("forge-modal"),
  forgeTitle: document.getElementById("forge-title"),
  forgeSubtitle: document.getElementById("forge-subtitle"),
  forgeCards: document.getElementById("forge-cards"),
  forgeRerollBtn: document.getElementById("forge-reroll-btn"),
  victoryModal: document.getElementById("victory-modal"),
  vicScore: document.getElementById("vic-score"),
  vicBestRoll: document.getElementById("vic-best-roll"),
  vicEndlessBtn: document.getElementById("vic-endless-btn"),
  vicNewRunBtn: document.getElementById("vic-new-run-btn"),
  gameoverModal: document.getElementById("gameover-modal"),
  goRound: document.getElementById("go-round"),
  goScore: document.getElementById("go-score"),
  goBestRoll: document.getElementById("go-best-roll"),
  goRecordBadge: document.getElementById("go-record-badge"),
  newRunBtn: document.getElementById("new-run-btn"),
  codexModal: document.getElementById("codex-modal"),
  codexBody: document.getElementById("codex-body"),
  codexCloseBtn: document.getElementById("codex-close-btn")
};

function showToast(title, sub = "", duration = 2600) {
  clearTimeout(toastTimer);
  ui.infoToast.innerHTML = `<div class="toast-t">${title}</div>${sub ? `<div class="toast-s">${sub}</div>` : ""}`;
  ui.infoToast.classList.add("show");
  toastTimer = setTimeout(() => ui.infoToast.classList.remove("show"), duration);
}

function syncRealmVisuals(announce = false) {
  const realm = getRealmForRound(run.round);
  if (realm.id !== lastRenderedRealmId) {
    lastRenderedRealmId = realm.id;
    tray.setRealm(realm);
    if (announce) {
      showToast(`${realm.act} • ${realm.name}`, realm.shortRule, 3200);
    }
  }
  tray.setRuneRadiusScale(run.relics.includes("rune_magnet") ? 1.25 : 1.0);
}

function renderHUD() {
  const realm = getRealmForRound(run.round);
  const isBoss = run.round === realm.bossRound && run.round <= FINAL_BOSS_ROUND;
  const isEndless = run.round > FINAL_BOSS_ROUND;

  ui.roundNum.textContent = isEndless ? `∞ ${run.round}` : String(run.round);
  ui.realmBadge.textContent = isEndless ? "За Гранью" : realm.act;
  ui.realmBadge.style.color = realm.accent;

  if (isBoss) {
    ui.bossPill.style.display = "inline-flex";
    ui.bossPill.textContent = `♛ ${realm.bossName}`;
  } else {
    ui.bossPill.style.display = "none";
  }

  ui.scoreNow.textContent = formatNum(displayedRoundScore);
  ui.scoreTarget.textContent = formatNum(run.target);
  ui.runScoreVal.textContent = formatNum(run.runScore);
  ui.muteBtn.textContent = audio.muted ? "🔇" : "🔊";

  const pct = Math.min(100, (displayedRoundScore / Math.max(1, run.target)) * 100);
  ui.progressFill.style.width = `${pct}%`;
  ui.progressFill.classList.toggle("cleared", displayedRoundScore >= run.target);

  // Полоска активных реликвий
  if (run.relics.length > 0) {
    ui.relicStrip.style.display = "flex";
    ui.relicStrip.innerHTML = run.relics
      .map((rid) => {
        const rel = RELIC_BY_ID[rid];
        if (!rel) return "";
        return `<button class="relic-chip" data-rid="${rid}" style="border-color:${rel.color}55">${renderIconSvg(rel.icon, rel.color, 16)}</button>`;
      })
      .join("");
  } else {
    ui.relicStrip.style.display = "none";
  }

  // Огоньки бросков
  let pipsHtml = "";
  for (let i = 0; i < run.maxRolls; i++) {
    pipsHtml += `<span class="pip${i < run.rollsLeft ? " lit" : ""}"></span>`;
  }
  ui.rollsPips.innerHTML = pipsHtml;

  // Мешочек костей
  ui.pouchRow.innerHTML = run.dice
    .map((d) => {
      const m = MATERIAL_META[d.material] || MATERIAL_META.wood;
      const dm = DICE_META[d.type] || DICE_META.d4;
      const hyperCls = dm.dim >= 4 ? " hyper-chip" : "";
      return `<button class="pouch-chip${hyperCls}" data-did="${d.id}"><span class="dot" style="background:${m.swatch}"></span>${dm.label}</button>`;
    })
    .join("");

  const canRoll = state === "IDLE" && run.rollsLeft > 0;
  ui.rollBtn.disabled = !canRoll;
  if (state === "ROLLING") ui.rollBtn.textContent = "БРОСОК...";
  else if (state === "RESOLVING") ui.rollBtn.textContent = "ПОДСЧЁТ...";
  else ui.rollBtn.textContent = `БРОСИТЬ (${run.rollsLeft})`;
}

function animateScoreTo(targetVal) {
  const token = sessionToken;
  const startVal = displayedRoundScore;
  const diff = targetVal - startVal;
  if (diff === 0) {
    renderHUD();
    return;
  }
  const startTime = performance.now();
  const duration = 380;
  const step = (now) => {
    if (token !== sessionToken) return;
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    displayedRoundScore = Math.round(startVal + diff * eased);
    renderHUD();
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function showRollBanner(evalRes, extraText = "") {
  clearTimeout(bannerTimer);
  const tagsHtml = evalRes.tags
    .slice(0, 5)
    .map((t) => `<span class="combo-pill ${t.cls}">${t.text}</span>`)
    .join("");

  const multStr = evalRes.mult.toFixed(2).replace(/\.?0+$/, "");
  ui.rollBanner.innerHTML = `
    <div class="banner-math">
      <span class="b-base">${formatNum(evalRes.base)}</span>
      <span class="b-x">×</span>
      <span class="b-mult">${multStr}</span>
      <span class="b-eq">=</span>
      <span class="b-total">+${formatNum(evalRes.total)}</span>
    </div>
    ${tagsHtml ? `<div class="banner-tags">${tagsHtml}</div>` : ""}
    ${extraText ? `<div class="banner-extra">${extraText}</div>` : ""}
  `;
  ui.rollBanner.classList.add("show");
  bannerTimer = setTimeout(() => {
    ui.rollBanner.classList.remove("show");
  }, 2500);
}

function hideRollBanner() {
  clearTimeout(bannerTimer);
  ui.rollBanner.classList.remove("show");
}

function advanceToNextRound() {
  const prevRealmId = getRealmForRound(run.round).id;
  run.round += 1;
  run.target = getRoundTarget(run.round);
  run.roundScore = 0;
  displayedRoundScore = 0;
  run.rollsLeft = run.maxRolls;
  run.rollIndexInRound = 0;
  run.forgeRerollsLeft = 1;
  run.phase = "PLAY";

  ui.forgeModal.classList.remove("open");
  ui.victoryModal.classList.remove("open");
  state = "IDLE";
  storage.saveActiveRun(run);

  const newRealm = getRealmForRound(run.round);
  syncRealmVisuals(newRealm.id !== prevRealmId);
  tray.setDicePool(run.dice);
  renderHUD();
}

function renderForgeCards(options, mode) {
  ui.forgeCards.innerHTML = "";
  options.forEach((opt) => {
    const card = document.createElement("button");
    card.className = "forge-card" + (opt.kind === "ascend" ? " ascend-card" : "");
    card.innerHTML = `
      <div class="fc-icon" style="border-color:${opt.accent}66;background:${opt.accent}1c">
        ${renderIconSvg(opt.icon, opt.accent, 24)}
      </div>
      <div class="fc-body">
        <div class="fc-badge" style="color:${opt.accent}">${opt.badge}</div>
        <div class="fc-title">${opt.title}</div>
        <div class="fc-desc">${opt.desc}</div>
      </div>
    `;
    card.addEventListener("click", () => {
      audio.unlock();
      if (opt.kind === "ascend") audio.playAscend();
      else audio.playUpgrade();

      opt.apply(run);
      run.upgradesTaken += 1;
      syncRealmVisuals(false);

      if (mode === "BOSS_CHEST") {
        // После сундука босса сразу открываем обычную Кузницу!
        openForgeModal(0, false);
      } else {
        advanceToNextRound();
      }
    });
    ui.forgeCards.appendChild(card);
  });
}

function openBossChestModal(unusedBonus = 0) {
  state = "BOSS_CHEST";
  run.phase = "BOSS_CHEST";
  storage.saveActiveRun(run);
  renderHUD();

  const realm = getRealmForRound(run.round);
  ui.forgeTitle.textContent = "СУНДУК БОССА";
  const bonusStr = unusedBonus > 0 ? ` • Запас: +${formatNum(unusedBonus)}` : "";
  ui.forgeSubtitle.textContent = `${realm.bossName} повержен! Выбери реликвию${bonusStr}`;
  ui.forgeRerollBtn.style.display = "none";

  renderForgeCards(generateBossChestOptions(run), "BOSS_CHEST");
  ui.forgeModal.classList.add("open");
}

function openForgeModal(unusedBonus = 0, resetReroll = true) {
  state = "FORGE";
  run.phase = "FORGE";
  if (resetReroll) run.forgeRerollsLeft = 1;
  storage.saveActiveRun(run);
  renderHUD();

  ui.forgeTitle.textContent = "КУЗНИЦА";
  const bonusStr = unusedBonus > 0 ? ` • Запас: +${formatNum(unusedBonus)}` : "";
  ui.forgeSubtitle.textContent = `Раунд ${run.round} пройден! Выбери усиление${bonusStr}`;

  ui.forgeRerollBtn.style.display = "inline-flex";
  ui.forgeRerollBtn.disabled = run.forgeRerollsLeft <= 0;
  ui.forgeRerollBtn.textContent =
    run.forgeRerollsLeft > 0 ? `🎲 Обновить витрину (${run.forgeRerollsLeft})` : "Обновление потрачено";

  renderForgeCards(generateForgeOptions(run), "FORGE");
  ui.forgeModal.classList.add("open");
}

function openVictoryModal() {
  state = "VICTORY";
  run.phase = "VICTORY";
  if (!run.victoryClaimed) {
    run.victoryClaimed = true;
    profile.victories = (profile.victories || 0) + 1;
    storage.saveProfile(profile);
  }
  storage.saveActiveRun(run);

  ui.vicScore.textContent = formatNum(run.runScore);
  ui.vicBestRoll.textContent = formatNum(run.bestRollInRun);
  ui.victoryModal.classList.add("open");
  renderHUD();
}

function openGameOverModal(isNewRecord) {
  state = "GAMEOVER";
  storage.clearActiveRun();
  ui.goRound.textContent = String(run.round);
  ui.goScore.textContent = formatNum(run.runScore);
  ui.goBestRoll.textContent = formatNum(run.bestRollInRun);
  ui.goRecordBadge.style.display = isNewRecord ? "inline-block" : "none";
  ui.gameoverModal.classList.add("open");
  renderHUD();
}

function openCodexModal() {
  audio.unlock();
  audio.haptic("light");

  const diceTiles = DICE_TYPES.map((t) => {
    const known = profile.discoveredDice.includes(t);
    const m = DICE_META[t];
    return `<div class="cx-tile${known ? " known" : ""}"><b>${known ? m.label : "???"}</b><span>${known ? m.name : "Не открыто"}</span></div>`;
  }).join("");

  const matTiles = MATERIAL_ORDER.map((k) => {
    const known = profile.discoveredMats.includes(k);
    const m = MATERIAL_META[k];
    return `<div class="cx-tile${known ? " known" : ""}">
      <span class="cx-dot" style="background:${known ? m.swatch : "#333"}"></span>
      <b>${known ? m.name : "???"}</b>
      <span>${known ? m.weightLabel : "Не открыто"}</span>
    </div>`;
  }).join("");

  const relTiles = RELICS.map((rel) => {
    const known = profile.discoveredRelics.includes(rel.id);
    return `<div class="cx-rel${known ? " known" : ""}" title="${known ? rel.name : "???"}">
      ${known ? renderIconSvg(rel.icon, rel.color, 18) : `<span class="cx-q">?</span>`}
    </div>`;
  }).join("");

  ui.codexBody.innerHTML = `
    <div class="cx-stats">
      <div class="go-stat"><div class="go-stat-lbl">Рекорд</div><div class="go-stat-val">${formatNum(profile.bestScore)}</div></div>
      <div class="go-stat"><div class="go-stat-lbl">Топ бросок</div><div class="go-stat-val">${formatNum(profile.bestRoll)}</div></div>
      <div class="go-stat"><div class="go-stat-lbl">Побед</div><div class="go-stat-val">${profile.victories || 0}</div></div>
    </div>
    <div class="cx-sec">Формы костей (${profile.discoveredDice.length}/${DICE_TYPES.length})</div>
    <div class="cx-grid-4">${diceTiles}</div>
    <div class="cx-sec">Материалы (${profile.discoveredMats.length}/${MATERIAL_ORDER.length})</div>
    <div class="cx-grid-5">${matTiles}</div>
    <div class="cx-sec">Реликвии (${profile.discoveredRelics.length}/${RELICS.length})</div>
    <div class="cx-grid-rel">${relTiles}</div>
  `;
  ui.codexModal.classList.add("open");
}

function startNewRun() {
  sessionToken += 1;
  audio.unlock();
  audio.haptic("medium");
  hideRollBanner();
  ui.forgeModal.classList.remove("open");
  ui.victoryModal.classList.remove("open");
  ui.gameoverModal.classList.remove("open");

  run = createFreshRun();
  displayedRoundScore = 0;
  state = "IDLE";
  lastRenderedRealmId = -1;
  storage.saveActiveRun(run);
  syncRealmVisuals(false);
  tray.setDicePool(run.dice);
  renderHUD();
}

function triggerRoll(dirX, dirZ, power) {
  if (state !== "IDLE" || run.rollsLeft <= 0) return;
  audio.unlock();
  if (ui.swipeHint) ui.swipeHint.style.opacity = "0";
  hideRollBanner();

  state = "ROLLING";
  run.rollsLeft -= 1;
  renderHUD();
  tray.throwDice(dirX, dirZ, power);
}

function handleRollComplete(payload) {
  const token = sessionToken;
  state = "RESOLVING";
  const realm = getRealmForRound(run.round);
  const evalRes = evaluateRoll(payload, run, realm);
  run.rollIndexInRound += 1;

  tray.showBadges(payload.dice);
  audio.playSettle(evalRes.hasCrit, evalRes.comboCount, evalRes.bigMult);

  if (evalRes.bigMult || evalRes.hasCrit || evalRes.runeCount > 0) {
    tray.pulseRune(evalRes.bigMult ? 1.65 : evalRes.hasCrit ? 1.4 : 1.0);
  }
  if (evalRes.bigMult || evalRes.hasCrit || evalRes.total >= run.target * 0.55) {
    tray.addShake(evalRes.bigMult ? 0.20 : evalRes.hasCrit ? 0.15 : 0.10);
  }

  run.roundScore += evalRes.total;
  run.runScore += evalRes.total;
  if (evalRes.total > run.bestRollInRun) run.bestRollInRun = evalRes.total;

  let profileChanged = false;
  if (evalRes.total > profile.bestRoll) {
    profile.bestRoll = evalRes.total;
    profileChanged = true;
  }

  const cleared = run.roundScore >= run.target;
  let unusedBonus = 0;
  if (cleared && run.rollsLeft > 0) {
    unusedBonus = Math.round(run.target * 0.15 * run.rollsLeft);
    run.runScore += unusedBonus;
    if (run.relics.includes("time_shard")) {
      run.savedRollsStacks += run.rollsLeft;
    }
  }

  let isNewBestScore = false;
  if (run.runScore > profile.bestScore) {
    profile.bestScore = run.runScore;
    isNewBestScore = true;
    profileChanged = true;
  }
  if (cleared && run.round > profile.bestRound) {
    profile.bestRound = run.round;
    profileChanged = true;
  }

  const extraText = cleared
    ? unusedBonus > 0
      ? `Цель пробита! Бонус за запас: +${formatNum(unusedBonus)}`
      : "Цель пробита!"
    : "";
  showRollBanner(evalRes, extraText);
  animateScoreTo(run.roundScore);

  if (cleared) {
    if (profileChanged) storage.saveProfile(profile);
    const isFinalBoss = run.round === FINAL_BOSS_ROUND && !run.victoryClaimed;
    const isMidBoss = (run.round === 3 || run.round === 6 || run.round === 9) && run.relics.length < MAX_RELICS;

    setTimeout(() => {
      if (token !== sessionToken) return;
      if (isFinalBoss) audio.playVictory();
      else audio.playRoundWin();
      tray.celebrateBurst();
    }, 240);

    setTimeout(() => {
      if (token !== sessionToken) return;
      if (isFinalBoss) {
        openVictoryModal();
      } else if (isMidBoss) {
        openBossChestModal(unusedBonus);
      } else {
        openForgeModal(unusedBonus, true);
      }
    }, 980);
  } else if (run.rollsLeft <= 0) {
    profile.totalRuns = (profile.totalRuns || 0) + 1;
    storage.saveProfile(profile);
    setTimeout(() => {
      if (token !== sessionToken) return;
      audio.playGameOver();
      openGameOverModal(isNewBestScore);
    }, 850);
  } else {
    if (profileChanged) storage.saveProfile(profile);
    state = "IDLE";
    storage.saveActiveRun(run);
    renderHUD();
  }
}

// --- ИНИЦИАЛИЗАЦИЯ 3D-ДВИЖКА ---
const tray = new TrayEngine({
  container: document.getElementById("canvas-wrap"),
  labelsLayer: document.getElementById("labels-layer"),
  audio,
  canInteract: () => state === "IDLE" && run.rollsLeft > 0,
  onSwipeThrow: (nx, ny, spd) => triggerRoll(nx, ny, spd),
  onRollComplete: (payload) => handleRollComplete(payload)
});

// --- ОБРАБОТЧИКИ UI ---
ui.rollBtn.addEventListener("click", () => {
  const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.0;
  triggerRoll(Math.cos(a), Math.sin(a), 1.0);
});

ui.forgeRerollBtn.addEventListener("click", () => {
  if (state !== "FORGE" || run.forgeRerollsLeft <= 0) return;
  audio.unlock();
  audio.haptic("medium");
  run.forgeRerollsLeft -= 1;
  storage.saveActiveRun(run);
  openForgeModal(0, false);
});

ui.vicEndlessBtn.addEventListener("click", () => {
  audio.unlock();
  audio.playAscend();
  ui.victoryModal.classList.remove("open");
  openForgeModal(0, true);
});

ui.vicNewRunBtn.addEventListener("click", startNewRun);
ui.newRunBtn.addEventListener("click", startNewRun);

ui.codexBtn.addEventListener("click", openCodexModal);
ui.codexCloseBtn.addEventListener("click", () => ui.codexModal.classList.remove("open"));
ui.codexModal.addEventListener("click", (e) => {
  if (e.target === ui.codexModal) ui.codexModal.classList.remove("open");
});

// Подсказки при тапе по реликвии или кости в мешочке
ui.relicStrip.addEventListener("click", (e) => {
  const btn = e.target.closest(".relic-chip");
  if (!btn) return;
  const rel = RELIC_BY_ID[btn.dataset.rid];
  if (rel) {
    audio.haptic("light");
    showToast(rel.name, rel.desc, 3200);
  }
});

ui.pouchRow.addEventListener("click", (e) => {
  const btn = e.target.closest(".pouch-chip");
  if (!btn) return;
  const die = run.dice.find((d) => String(d.id) === btn.dataset.did);
  if (!die) return;
  const dm = DICE_META[die.type];
  const mm = MATERIAL_META[die.material];
  audio.haptic("light");
  const title = `${dm.name} (${dm.label}) • ${mm.name} [${mm.weightLabel}]`;
  const sub = dm.special ? `${dm.special}. ${mm.bonusDesc}` : mm.bonusDesc;
  showToast(title, sub, 3200);
});

ui.muteBtn.addEventListener("click", () => {
  audio.unlock();
  profile.muted = audio.toggleMute();
  storage.saveProfile(profile);
  renderHUD();
});

let restartArmed = false;
let restartTimer = null;
ui.restartBtn.addEventListener("click", () => {
  audio.unlock();
  if (!restartArmed) {
    restartArmed = true;
    ui.restartBtn.classList.add("armed");
    ui.restartBtn.textContent = "↻?";
    audio.haptic("light");
    clearTimeout(restartTimer);
    restartTimer = setTimeout(() => {
      restartArmed = false;
      ui.restartBtn.classList.remove("armed");
      ui.restartBtn.textContent = "↻";
    }, 2500);
    return;
  }
  restartArmed = false;
  clearTimeout(restartTimer);
  ui.restartBtn.classList.remove("armed");
  ui.restartBtn.textContent = "↻";
  startNewRun();
});

// --- ЗАПУСК ---
syncRealmVisuals(false);
tray.setDicePool(run.dice);
renderHUD();

if (run.phase === "BOSS_CHEST") openBossChestModal(0);
else if (run.phase === "FORGE") openForgeModal(0, false);
else if (run.phase === "VICTORY") openVictoryModal();

storage.syncFromCloud(profile).then((merged) => {
  profile = merged;
  renderHUD();
});
