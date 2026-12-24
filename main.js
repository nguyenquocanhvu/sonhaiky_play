// Sơn Hải Ký — điểm vào ứng dụng: màn hình, HUD, thẻ nâng cấp, lưu trữ và vòng lặp trò chơi.
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/lora/500.css';
import '@fontsource/lora/600.css';
import '@fontsource/lora/700.css';
import '@fontsource/lora/700-italic.css';
import './style.css';

import { AudioEngine } from './audio.js';
import { Game } from './game.js';
import {
  CHARACTERS, CHARACTER_BY_ID, ELEMENTS, DIFFICULTIES, DIFFICULTY_BY_ID, SPELLS, FUSIONS, MEMORIES, MEMORY_BY_ID,
  REALMS, REGIONS, formatTime,
} from './data.js';
import { drawCardIcon, drawPortrait, drawHudAvatar } from './art/uiArt.js';
import { phaseNameAt } from './art/scene.js';
import { PIXEL_FX_INFO } from './pixelFx.js';

const $ = (id) => document.getElementById(id);
const SAVE_KEY = 'sonhai_ky_v1';
const DEFAULT_SAVE = { bestScore: 0, bestTime: 0, runs: 0, wins: 0, winsByChar: {}, memories: [], muted: false, char: 'linhNguyet', diff: 'thuong' };

function loadSave() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_SAVE, winsByChar: {}, memories: [] };
    return {
      ...DEFAULT_SAVE, ...raw,
      winsByChar: { ...(raw.winsByChar || {}) },
      memories: Array.isArray(raw.memories) ? raw.memories.filter((id) => MEMORY_BY_ID[id]) : [],
    };
  } catch (err) {
    return { ...DEFAULT_SAVE, winsByChar: {}, memories: [] };
  }
}
let save = loadSave();
let persistTimer = 0;
function persist() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(writeSave, 120);
}
function writeSave() {
  clearTimeout(persistTimer);
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (err) { /* trình duyệt chặn lưu trữ */ }
}

// ——— Phần tử giao diện ————————————————————————————————————————————————————————
const canvas = $('gameCanvas');
const hud = $('hud');
const titleScreen = $('titleScreen'), selectScreen = $('selectScreen');
const upgradeOverlay = $('upgradeOverlay'), pauseOverlay = $('pauseOverlay'), resultOverlay = $('resultOverlay'), codexModal = $('codexModal');
const bannerLayer = $('bannerLayer'), memoryToast = $('memoryToast');
const cardRow = $('cardRow'), charCards = $('charCards'), diffRow = $('diffRow'), diffDesc = $('diffDesc');
const spellBar = $('spellBar'), fusionBar = $('fusionBar'), bossBar = $('bossBar');

const fmtNum = (n) => Math.max(0, Math.round(n || 0)).toLocaleString('vi-VN');
const fmtMul = (n) => String(n).replace('.', ',');

// ——— Âm thanh + trò chơi ————————————————————————————————————————————————————————
const audio = new AudioEngine(!!save.muted);
let selectedChar = CHARACTER_BY_ID[save.char] ? save.char : CHARACTERS[0].id;
let selectedDiff = DIFFICULTY_BY_ID[save.diff] ? save.diff : 'thuong';

let upgradePayload = null;
let runMemories = [];
let bannerQueue = [], bannerShowing = false, bannerTimer = 0, toastTimer = 0;

const game = new Game(canvas, audio, {
  onAnnounce: (a) => { bannerQueue.push(a); pumpBanner(); },
  onUpgrade: (payload) => showUpgrade(payload),
  onUpgradeClosed: () => { upgradePayload = null; upgradeOverlay.classList.add('hidden'); },
  onFinish: (result) => handleFinish(result),
  onUnlockMemory: (id) => unlockMemory(id),
});

// ——— Thông báo lớn ————————————————————————————————————————————————————————————
function pumpBanner() {
  if (bannerShowing) return;
  const a = bannerQueue.shift();
  if (!a) return;
  bannerShowing = true;
  clearTimeout(bannerTimer);
  const el = document.createElement('div');
  el.className = `banner tone-${a.tone || 'region'}`;
  const kicker = document.createElement('span'); kicker.className = 'banner-kicker'; kicker.textContent = a.kicker || '';
  const h3 = document.createElement('h3'); h3.textContent = a.title || '';
  const p = document.createElement('p'); p.textContent = a.subtitle || '';
  el.append(kicker, h3, p);
  bannerLayer.replaceChildren(el);
  requestAnimationFrame(() => el.classList.add('in'));
  const dur = Math.max(1300, (a.duration || 2.4) * 1000);
  bannerTimer = setTimeout(dismissBanner, dur);
}
function dismissBanner() {
  if (!bannerShowing) return;
  clearTimeout(bannerTimer);
  bannerShowing = false;
  const el = bannerLayer.firstElementChild;
  if (el) {
    el.classList.remove('in'); el.classList.add('out');
    setTimeout(() => { if (el.parentNode === bannerLayer) el.remove(); }, 380);
  }
  bannerTimer = setTimeout(pumpBanner, 430);
}
function clearBanners() {
  clearTimeout(bannerTimer);
  bannerQueue = []; bannerShowing = false;
  bannerLayer.replaceChildren();
}

function unlockMemory(id) {
  const m = MEMORY_BY_ID[id];
  if (!m) return;
  const isNew = !save.memories.includes(id);
  if (isNew) { save.memories.push(id); writeSave(); }
  if (!runMemories.includes(id)) runMemories.push(id);
  if (isNew || game.mode === 'run') showMemoryToast(m.title);
}
function showMemoryToast(title) {
  clearTimeout(toastTimer);
  memoryToast.replaceChildren();
  const b = document.createElement('b'); b.textContent = 'MẢNH KÝ ỨC MỚI';
  const s = document.createElement('span'); s.textContent = title;
  memoryToast.append(b, s);
  memoryToast.classList.remove('hidden');
  toastTimer = setTimeout(() => memoryToast.classList.add('hidden'), 3200);
}

// ——— Màn hình tiêu đề / chọn đạo nhân ————————————————————————————————————————
function showTitle() {
  selectScreen.classList.add('hidden'); titleScreen.classList.remove('hidden');
  upgradeOverlay.classList.add('hidden'); pauseOverlay.classList.add('hidden'); resultOverlay.classList.add('hidden'); codexModal.classList.add('hidden');
  memoryToast.classList.add('hidden'); hud.classList.add('hidden');
  refreshTitleBest();
}
function refreshTitleBest() {
  const el = $('titleBest');
  const memCount = MEMORIES.filter((m) => save.memories.includes(m.id)).length;
  if (save.runs > 0 || save.bestScore > 0) {
    el.innerHTML = `Kỷ lục: <b>${fmtNum(save.bestScore)}</b> điểm · <b>${save.runs || 0}</b> kiếp · Phá kiếp: <b>${save.wins || 0}</b> lần · Ký ức: <b>${memCount}/${MEMORIES.length}</b>`;
  } else {
    el.textContent = 'Chưa có kỷ lục. Hãy mở kiếp đầu tiên.';
  }
}
function showSelect() {
  titleScreen.classList.add('hidden'); selectScreen.classList.remove('hidden');
  refreshSelect();
}
function buildSelect() {
  charCards.replaceChildren();
  for (const c of CHARACTERS) {
    const E = ELEMENTS[c.element];
    const sig = SPELLS[c.signature];
    const card = document.createElement('button');
    card.type = 'button'; card.className = 'char-card'; card.dataset.char = c.id; card.style.setProperty('--elem', E.color);
    card.setAttribute('aria-label', `${c.name} — ${c.epithet}`);
    const cv = document.createElement('canvas');
    cv.className = 'portrait';
    drawPortrait(cv, c.id, c, E);
    const info = document.createElement('div'); info.className = 'char-info';
    const head = document.createElement('div'); head.className = 'char-head';
    const h3 = document.createElement('h3'); h3.textContent = c.name;
    const chip = document.createElement('span'); chip.className = 'elem-chip'; chip.textContent = `${E.glyph} ${E.name}`;
    head.append(h3, chip);
    const epi = document.createElement('p'); epi.className = 'char-epithet'; epi.textContent = c.epithet;
    const style = document.createElement('p'); style.className = 'char-style'; style.textContent = c.style;
    const rating = document.createElement('div'); rating.className = 'rating';
    const labels = { damage: 'Công', defense: 'Thủ', mobility: 'Cơ động' };
    for (const k of ['damage', 'defense', 'mobility']) {
      const r = document.createElement('span'); r.className = 'rate';
      const b = document.createElement('b'); b.textContent = labels[k];
      const stars = document.createElement('span'); stars.textContent = '★'.repeat(c.ratings[k]) + '☆'.repeat(5 - c.ratings[k]);
      r.append(b, stars); rating.appendChild(r);
    }
    const sp = document.createElement('p'); sp.className = 'char-spells';
    sp.innerHTML = `Bản mệnh: <b>${sig.name}</b> · Đại chiêu: <b>${c.ult.name}</b>`;
    const wins = save.winsByChar[c.id] || 0;
    const win = document.createElement('p'); win.className = 'char-win';
    win.textContent = wins > 0 ? `Đã phá kiếp: ${wins} lần` : 'Chưa phá kiếp nào · mở khóa ký ức Tam Đạo Quy Nhất';
    info.append(head, epi, style, rating, sp, win);
    card.append(cv, info);
    card.addEventListener('click', () => {
      selectedChar = c.id; save.char = c.id; persist();
      audio.unlock(); audio.sfx('select', { vol: 0.5 });
      refreshSelect();
    });
    charCards.appendChild(card);
  }
  diffRow.replaceChildren();
  for (const d of DIFFICULTIES) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'diff-pill'; b.dataset.diff = d.id;
    const bt = document.createElement('b'); bt.textContent = `${d.tier} · ${d.name}`;
    const sp = document.createElement('span'); sp.textContent = `Điểm ×${fmtMul(d.scoreMul)}`;
    b.append(bt, sp);
    b.addEventListener('click', () => {
      selectedDiff = d.id; save.diff = d.id; persist();
      audio.unlock(); audio.sfx('ui', { vol: 0.35 });
      refreshSelect();
    });
    diffRow.appendChild(b);
  }
  refreshSelect();
}
function refreshSelect() {
  for (const el of charCards.querySelectorAll('.char-card')) el.classList.toggle('selected', el.dataset.char === selectedChar);
  for (const el of diffRow.querySelectorAll('.diff-pill')) el.classList.toggle('selected', el.dataset.diff === selectedDiff);
  const d = DIFFICULTY_BY_ID[selectedDiff] || DIFFICULTIES[1];
  diffDesc.textContent = `${d.desc}. Hệ số điểm ×${fmtMul(d.scoreMul)}.`;
}

// ——— Bắt đầu / rời trận ————————————————————————————————————————————————————————
function hideAllScreens() {
  titleScreen.classList.add('hidden'); selectScreen.classList.add('hidden');
  upgradeOverlay.classList.add('hidden'); pauseOverlay.classList.add('hidden'); resultOverlay.classList.add('hidden');
  codexModal.classList.add('hidden');
}
function startRun() {
  hideAllScreens();
  clearBanners();
  clearTimeout(toastTimer); memoryToast.classList.add('hidden');
  upgradePayload = null; runMemories = [];
  save.char = selectedChar; save.diff = selectedDiff;
  try { audio.unlock(); } catch (err) { /* bỏ qua */ }
  game.start(selectedChar, selectedDiff);
  persist();
  const c = CHARACTER_BY_ID[selectedChar], E = ELEMENTS[c.element];
  drawHudAvatar($('hudAvatar'), c.id, c, E);
  $('hudCharName').textContent = c.name;
  hud.classList.remove('hidden'); hud.setAttribute('aria-hidden', 'false');
  hpGhost = null; bossGhost = 1; spellKey = ''; fusionKey = '';
  updateHud(performance.now(), true);
}
function toTitle() {
  clearBanners();
  clearTimeout(toastTimer); memoryToast.classList.add('hidden');
  audio.sfx('ui', { vol: 0.35 });
  game.leaveRun();
  hud.classList.add('hidden'); hud.setAttribute('aria-hidden', 'true');
  showTitle();
}

// ——— Tạm dừng ————————————————————————————————————————————————————————————————
function openPause() {
  if (game.mode !== 'run' || game.runState !== 'playing') return;
  game.pause(true);
  const p = game.player;
  $('pauseStats').textContent = `${p.char.name} · ${REALMS[p.realmIdx].name} · Cấp ${p.level} · ${formatTime(game.elapsed)} · ${game.kills} yêu thú đã diệt`;
  $('btnPauseMute').textContent = `Âm thanh: ${save.muted ? 'Tắt' : 'Bật'}`;
  pauseOverlay.classList.remove('hidden');
  audio.sfx('ui', { vol: 0.35 });
}
function closePause(resumeGame = true) {
  pauseOverlay.classList.add('hidden');
  if (resumeGame && game.runState === 'paused') { game.pause(false); game.last = 0; }
}

// ——— Thẻ nâng cấp ————————————————————————————————————————————————————————————
function showUpgrade(payload) {
  upgradePayload = payload;
  $('upKicker').textContent = payload.ultReady ? 'ĐẠI CHIÊU ĐÃ GIÁC TỈNH' : 'CƠ DUYÊN ĐỘT PHÁ';
  $('upTitle').textContent = `${payload.realm} · Cấp ${payload.level}`;
  const realm = REALMS.find((r) => r.name === payload.realm);
  $('upSub').textContent = `${payload.charName}${realm ? ' · ' + realm.desc : ''} · Linh khí ${Math.round(payload.xpFrac * 100)}%`;
  cardRow.replaceChildren();
  payload.cards.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `card-btn rarity-${c.rarity || 'gold'}`;
    b.dataset.index = String(i);
    const iconWrap = document.createElement('div'); iconWrap.className = 'card-icon';
    const cv = document.createElement('canvas');
    iconWrap.appendChild(cv);
    drawCardIcon(cv, c.type === 'heal' ? 'leaf' : (c.icon || 'leaf'));
    const body = document.createElement('div'); body.className = 'card-body';
    const cat = document.createElement('p'); cat.className = 'card-cat'; cat.textContent = `${i + 1} · ${c.catLabel || ''}`;
    const name = document.createElement('h3'); name.className = 'card-name'; name.textContent = c.name;
    const E = ELEMENTS[c.element];
    if (E) {
      const chip = document.createElement('span'); chip.className = 'mini-elem'; chip.style.setProperty('--elem', E.color);
      chip.textContent = `${E.glyph} ${E.name}`; name.appendChild(chip);
    }
    const tier = document.createElement('p'); tier.className = 'card-tier'; tier.textContent = c.tier || '';
    const desc = document.createElement('p'); desc.className = 'card-desc'; desc.textContent = c.desc || '';
    body.append(cat, name, tier, desc);
    if ((c.type === 'new' || c.type === 'upgrade') && c.maxLv) {
      const pips = document.createElement('div'); pips.className = 'card-pips';
      for (let j = 1; j <= c.maxLv; j++) {
        const pi = document.createElement('i'); if (j <= (c.lvAfter || 1)) pi.className = 'on'; pips.appendChild(pi);
      }
      body.appendChild(pips);
    }
    b.append(iconWrap, body);
    b.addEventListener('click', () => pickCard(i));
    cardRow.appendChild(b);
  });
  upgradeOverlay.classList.remove('hidden');
  audio.sfx('ui', { vol: 0.35 });
}
function pickCard(index) {
  if (!upgradePayload || upgradeOverlay.classList.contains('hidden')) return;
  if (!upgradePayload.cards[index]) return;
  upgradeOverlay.classList.add('hidden');
  upgradePayload = null;
  game.selectUpgrade(index);
}

// ——— Kết thúc kiếp ————————————————————————————————————————————————————————————
function handleFinish(result) {
  hud.classList.add('hidden'); hud.setAttribute('aria-hidden', 'true');
  clearBanners();
  const score = Math.max(0, Math.floor(result.baseScore * result.scoreMul));
  const prevBest = save.bestScore || 0;
  const newRecord = score > prevBest;
  save.bestScore = Math.max(prevBest, score);
  save.runs = (save.runs || 0) + 1;
  save.bestTime = Math.max(save.bestTime || 0, result.time);
  if (result.victory) {
    save.wins = (save.wins || 0) + 1;
    save.winsByChar = save.winsByChar || {};
    save.winsByChar[result.charId] = (save.winsByChar[result.charId] || 0) + 1;
  }
  writeSave();
  // Mở khóa ký ức cuối (m7, m8) sau khi đã cộng thắng lợi.
  if (result.victory) {
    unlockMemory('m7');
    if (CHARACTERS.every((c) => (save.winsByChar[c.id] || 0) > 0)) unlockMemory('m8');
    writeSave();
  }

  $('resKicker').textContent = result.victory ? 'KIẾP TRỌN VẸN' : 'ĐẠO TÂM CHƯA VẸN';
  $('resTitle').textContent = result.victory ? 'Thiên Kiếp Đã Tan' : 'Ngã Xuống Giữa Sơn Hải';
  $('resSub').textContent = `${result.charName} — ${result.charEpithet} · ${result.diffName} (${result.diffTier}) · ${result.timeName} · ${result.regionName}`;
  $('resScore').textContent = fmtNum(score);
  const note = $('resScoreNote');
  note.textContent = `Điểm gốc ${fmtNum(result.baseScore)} × ${fmtMul(result.scoreMul)} hệ số kiếp nạn`;
  if (newRecord) { const s = document.createElement('span'); s.className = 'new-record'; s.textContent = 'KỶ LỤC MỚI'; note.append(' ', s); }

  const stats = [
    ['Thời gian sống sót', formatTime(Math.min(900, result.time))],
    ['Cảnh giới', `${result.realm} · Cấp ${result.level}`],
    ['Yêu thú đã diệt', fmtNum(result.kills)],
    ['Yêu vương đã thắng', `${result.bossKills}/3`],
    ['Sát thương gây ra', fmtNum(result.damage)],
    ['Nâng cấp đã nhận', fmtNum(result.upgrades)],
    ['Kiếp đã đi qua', fmtNum(save.runs)],
    ['Ký ức đã mở', `${MEMORIES.filter((m) => save.memories.includes(m.id)).length}/${MEMORIES.length}`],
  ];
  const statsEl = $('resStats'); statsEl.replaceChildren();
  for (const [k, v] of stats) {
    const row = document.createElement('div'); row.className = 'res-stat';
    const a = document.createElement('span'); a.textContent = k;
    const b = document.createElement('b'); b.textContent = v;
    row.append(a, b); statsEl.appendChild(row);
  }
  const memEl = $('resMemories'); memEl.replaceChildren();
  for (const id of runMemories) {
    const m = MEMORY_BY_ID[id]; if (!m) continue;
    const line = document.createElement('div'); line.className = 'mem-line';
    const b = document.createElement('b'); b.textContent = `Ký ức: ${m.title}`;
    line.append(b, document.createTextNode(` — ${m.place}. ${m.text}`));
    memEl.appendChild(line);
  }
  resultOverlay.classList.remove('hidden');
  refreshTitleBest();
}

// ——— HUD trong trận ————————————————————————————————————————————————————————————
let spellKey = '', fusionKey = '';
let hpGhost = null, bossGhost = 1, hudPrev = 0;
let slotRefs = new Map();

function rebuildSpellBar(p) {
  spellBar.replaceChildren();
  slotRefs = new Map();
  for (const id of p.spellOrder) {
    const sp = p.spells[id]; if (!sp) continue;
    const S = SPELLS[id]; const E = ELEMENTS[S.element];
    const slot = document.createElement('div');
    slot.className = `spell-slot${S.sig ? ' sig' : ''}${S.sig && sp.lv >= 5 ? ' awakened' : ''}`;
    slot.style.setProperty('--elem', E.color);
    slot.title = `${S.name} · Cấp ${sp.lv}/${S.maxLv}: ${S.levels[sp.lv - 1] || ''}`;
    const cv = document.createElement('canvas');
    drawCardIcon(cv, S.icon);
    const lv = document.createElement('span'); lv.className = 'lv'; lv.textContent = String(sp.lv);
    const cd = document.createElement('div'); cd.className = 'cd';
    const nm = document.createElement('span'); nm.className = 'slot-name'; nm.textContent = S.name;
    slot.append(cv, cd, lv, nm);
    spellBar.appendChild(slot);
    slotRefs.set(id, { cd, lv, slot, sig: !!S.sig });
  }
}
function rebuildFusionBar(p) {
  fusionBar.replaceChildren();
  for (const f of FUSIONS) {
    if (!p.fusions[f.key]) continue;
    const chip = document.createElement('div'); chip.className = 'fusion-chip';
    chip.title = `${f.name}: ${f.desc}`;
    const cv = document.createElement('canvas');
    drawCardIcon(cv, f.icon);
    const sp = document.createElement('span'); sp.textContent = f.name;
    chip.append(cv, sp);
    fusionBar.appendChild(chip);
  }
}

function updateHud(now, force = false) {
  const p = game.player;
  if (!p || game.mode !== 'run') return;
  if (hud.classList.contains('hidden') && !force) return;
  const dt = hudPrev ? Math.min(0.06, Math.max(0.001, (now - hudPrev) / 1000)) : 0.016;
  hudPrev = now;

  // Thanh máu mềm: bóng tụt chậm phía sau.
  const hp = Math.max(0, p.hp), maxHp = Math.max(1, p.maxHp);
  if (hpGhost == null || hp > hpGhost) hpGhost = hp;
  hpGhost += (hp - hpGhost) * Math.min(1, dt * 3.4);
  $('hpFill').style.width = `${Math.max(0, Math.min(100, (hp / maxHp) * 100))}%`;
  $('hpGhost').style.width = `${Math.max(0, Math.min(100, (hpGhost / maxHp) * 100))}%`;
  $('hpText').textContent = `${Math.ceil(hp)} / ${maxHp}`;
  $('xpFill').style.width = `${Math.max(0, Math.min(100, (p.xp / Math.max(1, p.xpNext)) * 100))}%`;
  $('xpText').textContent = `Cấp ${p.level} · ${p.xp}/${p.xpNext} linh khí`;
  $('hudRealm').textContent = REALMS[p.realmIdx].name;
  const reg = REGIONS[game.regionIdx] || REGIONS[0];
  $('hudRegion').textContent = reg.name;
  $('hudPhase').textContent = phaseNameAt(game.elapsed);
  $('hudTime').textContent = formatTime(Math.min(900, game.elapsed));

  // Thanh boss.
  const b = game.boss;
  if (b && !b.dead) {
    bossBar.classList.remove('hidden');
    $('bossName').textContent = b.name;
    $('bossTitle').textContent = b.title || '';
    const E = ELEMENTS[b.element];
    $('bossElem').textContent = E ? `${E.glyph} ${E.name}` : '';
    const frac = Math.max(0, Math.min(1, b.hp / Math.max(1, b.maxHp)));
    if (frac > bossGhost) bossGhost = frac;
    bossGhost += (frac - bossGhost) * Math.min(1, dt * 2.6);
    $('bossFill').style.width = `${frac * 100}%`;
    $('bossGhost').style.width = `${bossGhost * 100}%`;
  } else {
    bossBar.classList.add('hidden');
    bossGhost = 1;
  }

  // Thanh công pháp + hợp kích: dựng lại khi có thay đổi.
  const key = p.spellOrder.map((id) => `${id}:${p.spells[id]?.lv || 0}`).join(',') + `|${p.ultimate ? 1 : 0}`;
  if (key !== spellKey) { spellKey = key; rebuildSpellBar(p); }
  const fkey = Object.keys(p.fusions).sort().join(',');
  if (fkey !== fusionKey) { fusionKey = fkey; rebuildFusionBar(p); }
  for (const id of p.spellOrder) {
    const ref = slotRefs.get(id), sp = p.spells[id];
    if (!ref || !sp) continue;
    const S = SPELLS[id];
    const base = S.cd[sp.lv] || 0;
    const ratio = base > 0 ? Math.max(0, Math.min(1, sp.cd / base)) : 0;
    ref.cd.style.transform = `scaleY(${ratio.toFixed(2)})`;
  }
}

// ——— Ký ức Sơn Hải ————————————————————————————————————————————————————————————
function openCodex() {
  const list = $('codexList'); list.replaceChildren();
  const unlocked = MEMORIES.filter((m) => save.memories.includes(m.id)).length;
  $('codexCount').textContent = `Đã mở ${unlocked}/${MEMORIES.length} mảnh ký ức · Kỷ lục ${fmtNum(save.bestScore)} điểm · ${save.wins || 0} lần phá kiếp`;
  for (const m of MEMORIES) {
    const has = save.memories.includes(m.id);
    const item = document.createElement('div'); item.className = `codex-item${has ? '' : ' locked'}`;
    const h3 = document.createElement('h3');
    const name = document.createElement('span'); name.style.cssText = 'font-family:var(--body);font-size:0.58rem;color:var(--gold);font-weight:500';
    h3.textContent = has ? m.title : '???';
    name.textContent = has ? m.place : 'Chưa mở';
    h3.appendChild(name);
    const p = document.createElement('p');
    if (has) p.textContent = m.text; else { p.className = 'lock-hint'; p.textContent = `Gợi ý: ${m.hint}`; }
    item.append(h3, p); list.appendChild(item);
  }
  const fxList = $('fxList'); fxList.replaceChildren();
  const order = ['fireRing', 'meteor', 'frostNova', 'lightningStrike', 'vineWhip', 'earthSpike', 'healingBloom', 'nguHanhAn', 'huyenVuHaiTrieu', 'hoaVanPhung', 'thienKiepTram'];
  for (const key of order) {
    const info = PIXEL_FX_INFO[key]; if (!info) continue;
    const li = document.createElement('li');
    const b = document.createElement('b'); b.textContent = info.name;
    const badge = document.createElement('span'); badge.className = `badge${info.custom ? '' : ' stock'}`; badge.textContent = info.custom ? 'tự viết' : 'pixelfx gốc';
    li.append(b, badge, document.createTextNode(` — ${info.desc}`));
    fxList.appendChild(li);
  }
  codexModal.classList.remove('hidden');
  audio.unlock(); audio.sfx('ui', { vol: 0.35 });
}
function closeCodex() { codexModal.classList.add('hidden'); audio.sfx('ui', { vol: 0.25 }); }

// ——— Âm thanh ————————————————————————————————————————————————————————————————
function syncMuteUI() {
  audio.setMuted(!!save.muted);
  for (const id of ['btnMuteTitle', 'btnMuteHud']) {
    const b = $(id);
    if (!b) continue;
    b.classList.toggle('muted', !!save.muted);
    b.textContent = save.muted ? '♪' : '♪';
    b.setAttribute('aria-label', save.muted ? 'Bật âm thanh' : 'Tắt âm thanh');
    b.title = save.muted ? 'Bật âm thanh' : 'Tắt âm thanh';
  }
  $('titleMuteNote').textContent = save.muted ? 'Đang tắt âm thanh' : '';
  $('btnPauseMute').textContent = `Âm thanh: ${save.muted ? 'Tắt' : 'Bật'}`;
}
function toggleMute() {
  save.muted = !save.muted; persist(); syncMuteUI();
  try { audio.unlock(); } catch (err) { /* bỏ qua */ }
  if (!save.muted) audio.sfx('ui', { vol: 0.4 });
}

// ——— Gắn sự kiện ————————————————————————————————————————————————————————————————
$('btnToSelect').addEventListener('click', () => { audio.unlock(); audio.sfx('ui'); showSelect(); });
$('btnBackTitle').addEventListener('click', () => { audio.sfx('ui', { vol: 0.35 }); showTitle(); });
$('btnStartRun').addEventListener('click', () => { audio.sfx('select'); startRun(); });
$('btnCodex').addEventListener('click', openCodex);
$('btnCloseCodex').addEventListener('click', closeCodex);
codexModal.addEventListener('click', (e) => { if (e.target === codexModal) closeCodex(); });
$('btnMuteTitle').addEventListener('click', toggleMute);
$('btnMuteHud').addEventListener('click', toggleMute);
$('btnPause').addEventListener('click', openPause);
$('btnResume').addEventListener('click', () => { audio.sfx('ui', { vol: 0.35 }); closePause(true); });
$('btnPauseMute').addEventListener('click', () => { toggleMute(); });
$('btnRestartPause').addEventListener('click', () => { pauseOverlay.classList.add('hidden'); startRun(); });
$('btnQuitPause').addEventListener('click', () => { closePause(false); toTitle(); });
$('btnRetry').addEventListener('click', () => { audio.sfx('select', { vol: 0.5 }); startRun(); });
$('btnChangeChar').addEventListener('click', () => {
  audio.sfx('ui', { vol: 0.35 });
  resultOverlay.classList.add('hidden');
  game.leaveRun(); hud.classList.add('hidden'); hud.setAttribute('aria-hidden', 'true');
  clearBanners();
  showTitle(); selectScreen.classList.remove('hidden'); titleScreen.classList.add('hidden'); refreshSelect();
});
$('btnToTitle').addEventListener('click', () => { resultOverlay.classList.add('hidden'); toTitle(); });

window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (e.repeat) return;
  if (game.runState === 'upgrade' && upgradePayload) {
    if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3' || code === 'Numpad1' || code === 'Numpad2' || code === 'Numpad3') {
      e.preventDefault();
      pickCard(Number(code.slice(-1)) - 1);
    }
    return;
  }
  if (code === 'Escape' || code === 'KeyP') {
    if (game.mode === 'run' && game.runState === 'playing') { e.preventDefault(); openPause(); }
    else if (game.runState === 'paused') { e.preventDefault(); closePause(true); }
    else if (!codexModal.classList.contains('hidden')) closeCodex();
    return;
  }
  if (game.mode === 'run' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) e.preventDefault();
    game.setKey(code, true);
  }
});
window.addEventListener('keyup', (e) => { game.setKey(e.code, false); });
window.addEventListener('blur', () => { if (game.player) game.keys.clear(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.mode === 'run' && game.runState === 'playing') openPause();
});

// ——— Khởi động ————————————————————————————————————————————————————————————————
buildSelect();
refreshTitleBest();
syncMuteUI();
showTitle();

function loop(now) {
  try {
    game.frame(now);
    if (game.mode === 'run') updateHud(now);
  } catch (err) {
    // Không để một lỗi hiếm làm đứng vòng lặp hình ảnh; ghi lại để sửa.
    console.error(err);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Gỡ lỗi nhẹ khi phát triển: cho phép xem trạng thái trò chơi từ console.
if (import.meta.env && import.meta.env.DEV) window.__sonhai = { game, audio, save };
