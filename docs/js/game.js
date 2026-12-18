import { AudioEngine } from "./audio.js?v=4";
import { StorageManager } from "./storage.js?v=4";
import { TrayEngine } from "./trayEngine.js?v=4";
import { DICE_TYPES, MATERIALS } from "./diceFactory.js?v=4";

const MAX_DICE = 8;
const MATERIAL_ORDER = ["wood", "bronze", "ruby", "obsidian"];
const MATERIAL_BONUS_DESC = {
  bronze: "+3 к базе и +0.2 к множ.",
  ruby: "+0.6 к множителю броска",
  obsidian: "×1.35 к общему множителю"
};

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
  return num.toExponential(2);
}

function getRoundTarget(round) {
  const table = [0, 35, 60, 100, 160, 250, 380, 570, 850, 1280, 1920];
  if (round < table.length) return table[round];
  return Math.round(1920 * Math.pow(1.52, round - 10));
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
    flatBaseBonus: 0,
    flatMultBonus: 0,
    nextDieId: 4,
    phase: "PLAY",
    dice: [
      { id: 1, type: "d4", material: "wood" },
      { id: 2, type: "d4", material: "wood" },
      { id: 3, type: "d4", material: "wood" }
    ]
  };
}

function evaluateRoll(results, run) {
  let base = run.flatBaseBonus || 0;
  let addMult = 1.0 + (run.flatMultBonus || 0);
  let xMult = 1.0;

  let critCount = 0;
  let runeCount = 0;
  let bronzeCount = 0;
  let rubyCount = 0;
  let obsidianCount = 0;

  const valueFreq = new Map();
  const uniqueVals = new Set();

  results.forEach((r) => {
    let val = r.value;
    if (r.inRune) {
      val = Math.ceil(val * 1.5);
      runeCount++;
    }
    base += val;

    if (r.isCrit) critCount++;
    if (r.material === "bronze") {
      base += 3;
      addMult += 0.2;
      bronzeCount++;
    } else if (r.material === "ruby") {
      addMult += 0.6;
      rubyCount++;
    } else if (r.material === "obsidian") {
      xMult *= 1.35;
      obsidianCount++;
    }

    valueFreq.set(r.value, (valueFreq.get(r.value) || 0) + 1);
    uniqueVals.add(r.value);
  });

  const tags = [];

  if (runeCount > 0) {
    tags.push({ text: runeCount > 1 ? `✦ РУНА ×${runeCount}` : "✦ РУНА +50%", cls: "tag-rune" });
  }
  if (critCount > 0) {
    const bonus = critCount * 0.5;
    addMult += bonus;
    tags.push({ text: `★ КРИТ +${bonus.toFixed(1)}`, cls: "tag-crit" });
  }

  const counts = [...valueFreq.values()].sort((a, b) => b - a);
  const top = counts[0] || 0;
  const second = counts[1] || 0;
  if (top >= 4) {
    addMult += 3.5;
    tags.push({ text: `КАРЕ (${top}) +3.5`, cls: "tag-combo" });
  } else if (top === 3 && second >= 2) {
    addMult += 2.5;
    tags.push({ text: "ФУЛЛ-ХАУС +2.5", cls: "tag-combo" });
  } else if (top === 3) {
    addMult += 1.5;
    tags.push({ text: "ТРОЙКА +1.5", cls: "tag-combo" });
  } else if (top === 2 && second === 2) {
    addMult += 1.2;
    tags.push({ text: "ДВЕ ПАРЫ +1.2", cls: "tag-combo" });
  } else if (top === 2) {
    addMult += 0.5;
    tags.push({ text: "ПАРА +0.5", cls: "tag-combo" });
  }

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
    addMult += 3.5;
    tags.push({ text: `СТРИТ ${longestSeq} +3.5`, cls: "tag-combo" });
  } else if (longestSeq === 4) {
    addMult += 2.2;
    tags.push({ text: "СТРИТ 4 +2.2", cls: "tag-combo" });
  } else if (longestSeq === 3) {
    addMult += 1.0;
    tags.push({ text: "ЛЕСЕНКА +1.0", cls: "tag-combo" });
  }

  if (obsidianCount > 0) {
    tags.push({ text: `ОБСИДИАН ×${xMult.toFixed(2).replace(/\.?0+$/, "")}`, cls: "tag-mat" });
  } else if (rubyCount > 0 || bronzeCount > 0) {
    const matAdd = bronzeCount * 0.2 + rubyCount * 0.6;
    tags.push({ text: `МАТЕРИАЛ +${matAdd.toFixed(1)}`, cls: "tag-mat" });
  }

  const totalMult = Math.round(addMult * xMult * 100) / 100;
  const total = Math.round(base * totalMult);

  return {
    base,
    mult: totalMult,
    total,
    tags,
    hasCrit: critCount > 0,
    runeCount,
    comboCount: tags.length
  };
}

function generateForgeOptions(run) {
  const candidates = [];

  if (run.dice.length < MAX_DICE) {
    const newType = run.round >= 6 ? "d6" : "d4";
    const newMat = run.round >= 8 ? "bronze" : "wood";
    candidates.push({
      id: "add_die",
      badge: "ПОПОЛНЕНИЕ",
      title: `Новая кость ${newType}`,
      desc: `Добавить ${newType} (${MATERIALS[newMat].name}) в мешочек. Больше костей — чаще комбо.`,
      accent: "#6ee7b7",
      icon: "plus",
      apply: (r) => {
        r.dice.push({ id: r.nextDieId++, type: newType, material: newMat });
      }
    });
  }

  const evolvable = run.dice
    .filter((d) => DICE_TYPES.indexOf(d.type) < DICE_TYPES.length - 1)
    .sort((a, b) => DICE_TYPES.indexOf(a.type) - DICE_TYPES.indexOf(b.type));

  if (evolvable.length > 0) {
    const targetDie = evolvable[0];
    const nextType = DICE_TYPES[DICE_TYPES.indexOf(targetDie.type) + 1];
    candidates.push({
      id: "evolve_face",
      badge: "ОГРАНКА",
      title: `${targetDie.type} → ${nextType}`,
      desc: `Переточить кость (${MATERIALS[targetDie.material].name}): выше максимум и мощнее криты.`,
      accent: "#f3d27a",
      icon: "poly",
      apply: (r) => {
        const d = r.dice.find((x) => x.id === targetDie.id);
        if (d) d.type = nextType;
      }
    });
  }

  const reforgeable = run.dice
    .filter((d) => MATERIAL_ORDER.indexOf(d.material) < MATERIAL_ORDER.length - 1)
    .sort((a, b) => MATERIAL_ORDER.indexOf(a.material) - MATERIAL_ORDER.indexOf(b.material));

  if (reforgeable.length > 0) {
    const targetDie = reforgeable[0];
    const nextMat = MATERIAL_ORDER[MATERIAL_ORDER.indexOf(targetDie.material) + 1];
    candidates.push({
      id: "reforge_mat",
      badge: "ПЕРЕКОВКА",
      title: `${targetDie.type} в ${MATERIALS[nextMat].name}`,
      desc: MATERIAL_BONUS_DESC[nextMat],
      accent: MATERIALS[nextMat].swatch,
      icon: "anvil",
      apply: (r) => {
        const d = r.dice.find((x) => x.id === targetDie.id);
        if (d) d.material = nextMat;
      }
    });
  }

  const baseGain = 2 + Math.floor(run.round / 3);
  candidates.push({
    id: "table_base",
    badge: "РЕЗОНАНС",
    title: `+${baseGain} к базе броска`,
    desc: "Постоянная прибавка к базовым очкам каждого броска до конца забега.",
    accent: "#7dd3fc",
    icon: "spark",
    apply: (r) => {
      r.flatBaseBonus = (r.flatBaseBonus || 0) + baseGain;
    }
  });

  candidates.push({
    id: "table_mult",
    badge: "АЛХИМИЯ",
    title: "+0.3 к множителю",
    desc: "Каждый бросок в этом забеге получает постоянный бонус к множителю.",
    accent: "#c4b5fd",
    icon: "rune",
    apply: (r) => {
      r.flatMultBonus = Math.round(((r.flatMultBonus || 0) + 0.3) * 100) / 100;
    }
  });

  if (run.maxRolls < 6 && run.round >= 2) {
    candidates.push({
      id: "extra_roll",
      badge: "ФАКЕЛ",
      title: "+1 бросок на раунд",
      desc: `Увеличивает запас бросков в каждом раунде до ${run.maxRolls + 1}.`,
      accent: "#fb923c",
      icon: "flame",
      apply: (r) => {
        r.maxRolls = Math.min(6, r.maxRolls + 1);
      }
    });
  }

  const primary = candidates.slice(0, 3);
  const secondary = candidates.slice(3);
  if (primary.length === 3 && secondary.length > 0 && Math.random() < 0.45) {
    const swapIdx = Math.floor(Math.random() * 3);
    const pickSec = secondary[Math.floor(Math.random() * secondary.length)];
    primary[swapIdx] = pickSec;
  }
  return primary.slice(0, 3);
}

function getCardSvg(icon, color) {
  const icons = {
    plus: `<path d="M12 5v14M5 12h14" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>`,
    poly: `<polygon points="12,3 20,8 20,16 12,21 4,16 4,8" fill="none" stroke="${color}" stroke-width="2"/><path d="M12 3v18M4 8l8 4 8-4" stroke="${color}" stroke-width="1.4" opacity="0.7"/>`,
    anvil: `<path d="M4 10h16l-2 5H6l-2-5zM8 15l-1 4h10l-1-4M12 4v4M9 6l3 2 3-2" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    spark: `<path d="M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`,
    rune: `<circle cx="12" cy="12" r="8" fill="none" stroke="${color}" stroke-width="1.8"/><polygon points="12,5 18,16 6,16" fill="none" stroke="${color}" stroke-width="1.8"/>`,
    flame: `<path d="M12 3c3 3.5 5 6.3 5 9.5a5 5 0 0 1-10 0c0-2.2 1.2-4.4 2.5-6 .3 1.4 1.2 2.2 2.2 2.2-.3-2.2.3-4.1.3-5.7z" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`
  };
  return `<svg viewBox="0 0 24 24" width="24" height="24">${icons[icon] || icons.spark}</svg>`;
}

const audio = new AudioEngine();
const storage = new StorageManager();

let profile = storage.loadLocalProfile();
audio.setMuted(profile.muted);

let run = storage.loadLocalRun();
if (!run || !Array.isArray(run.dice) || run.dice.length === 0) {
  run = createFreshRun();
}

let state = run.phase === "FORGE" ? "FORGE" : "IDLE";
let sessionToken = 0;
let bannerTimer = null;
let displayedRoundScore = run.roundScore || 0;

const ui = {
  roundNum: document.getElementById("round-num"),
  bestScore: document.getElementById("best-score"),
  muteBtn: document.getElementById("mute-btn"),
  restartBtn: document.getElementById("restart-btn"),
  progressFill: document.getElementById("progress-fill"),
  scoreNow: document.getElementById("score-now"),
  scoreTarget: document.getElementById("score-target"),
  runScoreVal: document.getElementById("run-score-val"),
  rollBanner: document.getElementById("roll-banner"),
  swipeHint: document.getElementById("swipe-hint"),
  pouchRow: document.getElementById("pouch-row"),
  rollsPips: document.getElementById("rolls-pips"),
  rollBtn: document.getElementById("roll-btn"),
  forgeModal: document.getElementById("forge-modal"),
  forgeSubtitle: document.getElementById("forge-subtitle"),
  forgeCards: document.getElementById("forge-cards"),
  gameoverModal: document.getElementById("gameover-modal"),
  goRound: document.getElementById("go-round"),
  goScore: document.getElementById("go-score"),
  goBestRoll: document.getElementById("go-best-roll"),
  goRecordBadge: document.getElementById("go-record-badge"),
  newRunBtn: document.getElementById("new-run-btn")
};

function renderHUD() {
  ui.roundNum.textContent = String(run.round);
  ui.bestScore.textContent = formatNum(profile.bestScore);
  ui.scoreNow.textContent = formatNum(displayedRoundScore);
  ui.scoreTarget.textContent = formatNum(run.target);
  ui.runScoreVal.textContent = formatNum(run.runScore);
  ui.muteBtn.textContent = audio.muted ? "🔇" : "🔊";

  const pct = Math.min(100, (displayedRoundScore / Math.max(1, run.target)) * 100);
  ui.progressFill.style.width = `${pct}%`;
  ui.progressFill.classList.toggle("cleared", displayedRoundScore >= run.target);

  let pipsHtml = "";
  for (let i = 0; i < run.maxRolls; i++) {
    pipsHtml += `<span class="pip${i < run.rollsLeft ? " lit" : ""}"></span>`;
  }
  ui.rollsPips.innerHTML = pipsHtml;

  ui.pouchRow.innerHTML = run.dice
    .map((d) => {
      const m = MATERIALS[d.material] || MATERIALS.wood;
      return `<div class="pouch-chip"><span class="dot" style="background:${m.swatch}"></span>${d.type}</div>`;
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
    .slice(0, 4)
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
  }, 2400);
}

function hideRollBanner() {
  clearTimeout(bannerTimer);
  ui.rollBanner.classList.remove("show");
}

function openForgeModal(unusedBonus = 0) {
  state = "FORGE";
  run.phase = "FORGE";
  storage.saveActiveRun(run);
  renderHUD();

  const bonusNote = unusedBonus > 0 ? ` • Бонус за запас: +${formatNum(unusedBonus)}` : "";
  ui.forgeSubtitle.textContent = `Раунд ${run.round} пройден! Выбери усиление${bonusNote}`;

  const options = generateForgeOptions(run);
  ui.forgeCards.innerHTML = "";
  options.forEach((opt) => {
    const card = document.createElement("button");
    card.className = "forge-card";
    card.innerHTML = `
      <div class="fc-icon" style="border-color:${opt.accent}55;background:${opt.accent}18">
        ${getCardSvg(opt.icon, opt.accent)}
      </div>
      <div class="fc-body">
        <div class="fc-badge" style="color:${opt.accent}">${opt.badge}</div>
        <div class="fc-title">${opt.title}</div>
        <div class="fc-desc">${opt.desc}</div>
      </div>
    `;
    card.addEventListener("click", () => {
      audio.unlock();
      audio.playUpgrade();
      opt.apply(run);

      run.round += 1;
      run.target = getRoundTarget(run.round);
      run.roundScore = 0;
      displayedRoundScore = 0;
      run.rollsLeft = run.maxRolls;
      run.phase = "PLAY";

      ui.forgeModal.classList.remove("open");
      state = "IDLE";
      storage.saveActiveRun(run);
      tray.setDicePool(run.dice);
      renderHUD();
    });
    ui.forgeCards.appendChild(card);
  });

  ui.forgeModal.classList.add("open");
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

function startNewRun() {
  sessionToken += 1;
  audio.unlock();
  audio.haptic("medium");
  hideRollBanner();
  ui.forgeModal.classList.remove("open");
  ui.gameoverModal.classList.remove("open");

  run = createFreshRun();
  displayedRoundScore = 0;
  state = "IDLE";
  storage.saveActiveRun(run);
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

function handleRollComplete(results) {
  const token = sessionToken;
  state = "RESOLVING";
  const evalRes = evaluateRoll(results, run);

  tray.showBadges(results);
  audio.playSettle(evalRes.hasCrit, evalRes.comboCount);

  if (evalRes.hasCrit || evalRes.runeCount > 0) {
    tray.pulseRune(evalRes.hasCrit ? 1.45 : 1.0);
  }
  if (evalRes.hasCrit || evalRes.total >= run.target * 0.55) {
    tray.addShake(evalRes.hasCrit ? 0.16 : 0.1);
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
      ? `Цель пробита! Запас бросков: +${formatNum(unusedBonus)}`
      : "Цель пробита!"
    : "";
  showRollBanner(evalRes, extraText);
  animateScoreTo(run.roundScore);

  if (cleared) {
    if (profileChanged) storage.saveProfile(profile);
    setTimeout(() => {
      if (token !== sessionToken) return;
      audio.playRoundWin();
      tray.celebrateBurst();
    }, 240);
    setTimeout(() => {
      if (token !== sessionToken) return;
      openForgeModal(unusedBonus);
    }, 950);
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

const tray = new TrayEngine({
  container: document.getElementById("canvas-wrap"),
  labelsLayer: document.getElementById("labels-layer"),
  audio,
  canInteract: () => state === "IDLE" && run.rollsLeft > 0,
  onSwipeThrow: (nx, ny, spd) => triggerRoll(nx, ny, spd),
  onRollComplete: (results) => handleRollComplete(results)
});

ui.rollBtn.addEventListener("click", () => {
  const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.0;
  triggerRoll(Math.cos(a), Math.sin(a), 1.0);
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

ui.newRunBtn.addEventListener("click", startNewRun);

tray.setDicePool(run.dice);
renderHUD();
if (run.phase === "FORGE") {
  openForgeModal(0);
}

storage.syncFromCloud(profile).then((merged) => {
  profile = merged;
  renderHUD();
});
